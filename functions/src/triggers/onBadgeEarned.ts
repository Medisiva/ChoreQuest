// Cloud Function trigger — fires on any starTransaction write.
// 1. Updates /leaderboard/{familyId} for client-initiated bonusStar transactions.
// 2. Checks all 15 badge conditions (B-01..B-15) against childProfiles stats and
//    idempotently awards newly earned Achievement documents.

import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { logger } from "firebase-functions";
import * as admin from "firebase-admin";
import { incrementLeaderboardStars } from "../utils/leaderboard";

// ── Types ────────────────────────────────────────────────────────────────────

type BadgeId =
  | "B-01" | "B-02" | "B-03" | "B-04" | "B-05"
  | "B-06" | "B-07" | "B-08" | "B-09" | "B-10"
  | "B-11" | "B-12" | "B-13" | "B-14" | "B-15";

interface StarTransactionData {
  familyAccountId: string;
  childProfileId: string;
  deltaStars: number;
  transactionType: string;
  reason?: string;
  [key: string]: unknown;
}

interface BadgeContext {
  totalStarsEarned: number;
  starBalance: number;
  totalTasksCompleted: number;
  currentStreakWeeks: number;
  transactionType: string;
  categoryCounts: Record<string, number>;
  weeklyTaskCount: number;
  requestsCompleted: number;
}

interface BadgeDefinition {
  id: BadgeId;
  name: string;
  check: (context: BadgeContext) => boolean;
}

// ── Badge Definitions (aligned with app/src/constants/badges.ts) ────────────

const BADGE_DEFINITIONS: BadgeDefinition[] = [
  { id: "B-01", name: "First Quest", check: (ctx) => ctx.totalTasksCompleted >= 1 },
  { id: "B-02", name: "High Five", check: (ctx) => ctx.totalTasksCompleted >= 5 },
  { id: "B-03", name: "Task Master", check: (ctx) => ctx.totalTasksCompleted >= 10 },
  { id: "B-04", name: "Quarter Century", check: (ctx) => ctx.totalTasksCompleted >= 25 },
  { id: "B-05", name: "Half Century Hero", check: (ctx) => ctx.totalTasksCompleted >= 50 },
  { id: "B-06", name: "Centurion", check: (ctx) => ctx.totalTasksCompleted >= 100 },
  { id: "B-07", name: "On Fire", check: (ctx) => ctx.currentStreakWeeks >= 3 },
  { id: "B-08", name: "Streak Champion", check: (ctx) => ctx.currentStreakWeeks >= 6 },
  { id: "B-09", name: "Unstoppable", check: (ctx) => ctx.currentStreakWeeks >= 12 },
  { id: "B-10", name: "Legend", check: (ctx) => ctx.currentStreakWeeks >= 24 },
  { id: "B-11", name: "Star Collector", check: (ctx) => ctx.totalStarsEarned >= 50 },
  { id: "B-12", name: "Star Hoarder", check: (ctx) => ctx.totalStarsEarned >= 100 },
  { id: "B-13", name: "Constellation", check: (ctx) => ctx.totalStarsEarned >= 500 },
  { id: "B-14", name: "Weekly Champion", check: (ctx) => ctx.weeklyTaskCount >= 7 },
  {
    id: "B-15",
    name: "All-Rounder",
    check: (ctx) => {
      const categories = ["Household", "Learning", "LifeSkills", "Hobbies"];
      return categories.every((cat) => (ctx.categoryCounts[cat] ?? 0) > 0);
    },
  },
];

// ── Trigger ──────────────────────────────────────────────────────────────────

export const onBadgeEarned = onDocumentCreated(
  "families/{familyId}/starTransactions/{txnId}",
  async (event) => {
    const data = event.data?.data() as StarTransactionData | undefined;

    if (!data) {
      logger.warn("onBadgeEarned: missing transaction data");
      return;
    }

    const db = admin.firestore();
    const familyId = event.params.familyId;
    const { childProfileId, deltaStars, transactionType } = data;

    if (!childProfileId) {
      logger.info("[onBadgeEarned] No childProfileId on transaction, skipping");
      return;
    }

    // Client-created bonusStar transactions also update the denormalized leaderboard
    if (transactionType === "bonusStar" && deltaStars > 0) {
      await incrementLeaderboardStars(db, familyId, childProfileId, deltaStars);
    }

    logger.info(
      `[onBadgeEarned] Checking badge conditions for child ${childProfileId} in family ${familyId}`
    );

    const childRef = db.doc(
      `families/${familyId}/childProfiles/${childProfileId}`
    );
    const childSnap = await childRef.get();

    if (!childSnap.exists) {
      logger.error(
        `[onBadgeEarned] Child profile ${childProfileId} not found`
      );
      return;
    }

    const childData = childSnap.data() ?? {};

    const context: BadgeContext = {
      totalStarsEarned: (childData.totalStarsEarned as number) ?? 0,
      starBalance: (childData.starBalance as number) ?? 0,
      totalTasksCompleted: (childData.totalTasksCompleted as number) ?? 0,
      currentStreakWeeks: (childData.currentStreakWeeks as number) ?? 0,
      transactionType,
      categoryCounts:
        (childData.categoryCounts as Record<string, number> | undefined) ?? {},
      weeklyTaskCount: (childData.weeklyTaskCount as number) ?? 0,
      requestsCompleted: (childData.requestsCompleted as number) ?? 0,
    };

    const achievementsSnap = await db
      .collection(`families/${familyId}/achievements`)
      .where("childProfileId", "==", childProfileId)
      .get();

    const earnedBadgeIds = new Set(
      achievementsSnap.docs.map((doc) => doc.data().badgeId as string)
    );

    const batch = db.batch();
    let badgesAwarded = 0;

    for (const badge of BADGE_DEFINITIONS) {
      if (earnedBadgeIds.has(badge.id)) {
        continue;
      }

      if (badge.check(context)) {
        // Deterministic ID ensures idempotency under concurrent triggers
        const achievementRef = db.doc(
          `families/${familyId}/achievements/${childProfileId}_${badge.id}`
        );

        batch.set(achievementRef, {
          familyAccountId: familyId,
          childProfileId,
          badgeId: badge.id,
          earnedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        badgesAwarded++;
        logger.info(
          `[onBadgeEarned] Awarding badge "${badge.name}" (${badge.id}) to child ${childProfileId}`
        );
      }
    }

    if (badgesAwarded > 0) {
      await batch.commit();
      logger.info(
        `[onBadgeEarned] Awarded ${badgesAwarded} badge(s) to child ${childProfileId}`
      );
    }
  }
);
