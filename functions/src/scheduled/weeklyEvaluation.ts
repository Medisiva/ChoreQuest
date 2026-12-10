import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";
import * as admin from "firebase-admin";
import { incrementLeaderboardStars } from "../utils/leaderboard";

// ── Types (aligned with app/src/types/index.ts) ───────────────────────────────

type ConsequenceLevel = "Yellow" | "Orange" | "Red";

interface ChildProfile {
  nickname: string;
  weeklyTargetStars: number;
  currentStreakWeeks: number;
  consecutiveMissWeeks: number;
  streakThreshold?: number;
  streakBonusStars?: number;
  starBalance: number;
  totalStarsEarned: number;
  [key: string]: unknown;
}

interface ConsequenceDefinition {
  familyAccountId: string;
  childProfileId: string;
  level: ConsequenceLevel;
  name: string;
  description: string;
  [key: string]: unknown;
}

// ── Constants ──────────────────────────────────────────────────────────────────

const DEFAULT_STREAK_THRESHOLD = 4;
const DEFAULT_STREAK_BONUS_STARS = 10;
const FAMILY_BATCH_SIZE = 10;

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Returns Monday 00:00 UTC of the current week (ISO week: Mon-Sun).
 */
function getWeekStart(date: Date): Date {
  const d = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const dayOfWeek = d.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  return d;
}

/**
 * Returns Sunday 23:59:59.999 UTC of the current week.
 */
function getWeekEnd(weekStart: Date): Date {
  const d = new Date(weekStart);
  d.setUTCDate(d.getUTCDate() + 6);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

function getConsequenceLevel(consecutiveMissWeeks: number): ConsequenceLevel {
  if (consecutiveMissWeeks >= 3) return "Red";
  if (consecutiveMissWeeks === 2) return "Orange";
  return "Yellow";
}

/**
 * Calculates total earned stars for a child within a date range
 * using the real StarTransaction schema (childProfileId, transactionType, deltaStars).
 */
async function getEarnedStars(
  db: admin.firestore.Firestore,
  familyId: string,
  childProfileId: string,
  periodStart: Date,
  periodEnd: Date
): Promise<number> {
  const snap = await db
    .collection(`families/${familyId}/starTransactions`)
    .where("childProfileId", "==", childProfileId)
    .where("createdAt", ">=", admin.firestore.Timestamp.fromDate(periodStart))
    .where("createdAt", "<=", admin.firestore.Timestamp.fromDate(periodEnd))
    .get();

  let total = 0;
  snap.forEach((doc) => {
    const data = doc.data();
    const txType = data.transactionType as string | undefined;
    const delta = (data.deltaStars as number) || 0;
    if (delta > 0 && (txType === "taskApproval" || txType === "bonusStar")) {
      total += delta;
    }
  });
  return total;
}

/**
 * Process a single child's weekly evaluation.
 */
async function processChild(
  db: admin.firestore.Firestore,
  familyId: string,
  childDoc: admin.firestore.QueryDocumentSnapshot,
  weekStart: Date,
  weekEnd: Date,
  requireParentConfirm: boolean
): Promise<void> {
  const child = childDoc.data() as ChildProfile;
  const childProfileId = childDoc.id;
  const periodStartTs = admin.firestore.Timestamp.fromDate(weekStart);

  // Idempotency check: skip if log already exists for this period + child
  const existingLog = await db
    .collection(`families/${familyId}/accountabilityLogs`)
    .where("childProfileId", "==", childProfileId)
    .where("periodType", "==", "weekly")
    .where("periodStart", "==", periodStartTs)
    .limit(1)
    .get();

  if (!existingLog.empty) {
    logger.info(
      `Weekly log already exists for child ${childProfileId} in family ${familyId}, skipping.`
    );
    return;
  }

  const starsEarned = await getEarnedStars(
    db,
    familyId,
    childProfileId,
    weekStart,
    weekEnd
  );
  const targetStars = child.weeklyTargetStars || 0;
  const met = starsEarned >= targetStars;

  let newStreakWeeks = child.currentStreakWeeks || 0;
  let newConsecutiveMissWeeks = child.consecutiveMissWeeks || 0;
  let missLevel: ConsequenceLevel | undefined;
  let consequenceActivated = false;
  let bonusAwarded = 0;

  const childRef = db.doc(`families/${familyId}/childProfiles/${childProfileId}`);

  if (met) {
    newStreakWeeks += 1;
    newConsecutiveMissWeeks = 0;

    const threshold = child.streakThreshold ?? DEFAULT_STREAK_THRESHOLD;
    const bonusStars = child.streakBonusStars ?? DEFAULT_STREAK_BONUS_STARS;

    if (threshold > 0 && newStreakWeeks % threshold === 0 && bonusStars > 0) {
      bonusAwarded = bonusStars;
      const bonusTxnRef = db
        .collection(`families/${familyId}/starTransactions`)
        .doc();

      await db.runTransaction(async (tx) => {
        const freshSnap = await tx.get(childRef);
        if (!freshSnap.exists) return;
        const freshData = freshSnap.data() as ChildProfile;
        const currentBalance = freshData.starBalance || 0;
        const totalEarned = freshData.totalStarsEarned || 0;

        tx.update(childRef, {
          starBalance: currentBalance + bonusStars,
          totalStarsEarned: totalEarned + bonusStars,
        });

        tx.set(bonusTxnRef, {
          familyAccountId: familyId,
          childProfileId,
          deltaStars: bonusStars,
          transactionType: "streakBonus",
          reason: `${threshold}-week streak bonus`,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });

      await incrementLeaderboardStars(db, familyId, childProfileId, bonusStars);
      logger.info(
        `Streak bonus of ${bonusStars} stars awarded to child ${childProfileId} (streak: ${newStreakWeeks}).`
      );
    }
  } else {
    newConsecutiveMissWeeks += 1;
    newStreakWeeks = 0;
    missLevel = getConsequenceLevel(newConsecutiveMissWeeks);

    const consequenceDefs = await db
      .collection(`families/${familyId}/consequenceDefinitions`)
      .where("childProfileId", "==", childProfileId)
      .where("level", "==", missLevel)
      .limit(1)
      .get();

    if (!consequenceDefs.empty) {
      const defDoc = consequenceDefs.docs[0];
      const consDef = defDoc.data() as ConsequenceDefinition;
      consequenceActivated = true;

      const activeConsRef = db
        .collection(`families/${familyId}/activeConsequences`)
        .doc();
      const consBatch = db.batch();
      consBatch.set(activeConsRef, {
        familyAccountId: familyId,
        childProfileId,
        consequenceDefinitionId: defDoc.id,
        level: missLevel,
        name: consDef.name,
        description: consDef.description,
        status: requireParentConfirm ? "pending_confirmation" : "active",
        activatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      await consBatch.commit();

      logger.info(
        `Consequence "${consDef.name}" (${missLevel}) ${requireParentConfirm ? "staged for parent confirmation" : "applied"} for child ${childProfileId}.`
      );
    }
  }

  // WriteBatch: accountability log + child profile counter updates
  const batch = db.batch();
  const logRef = db.collection(`families/${familyId}/accountabilityLogs`).doc();

  const logData: Record<string, unknown> = {
    familyAccountId: familyId,
    childProfileId,
    periodType: "weekly",
    periodStart: periodStartTs,
    periodEnd: admin.firestore.Timestamp.fromDate(weekEnd),
    starsEarned,
    targetStars,
    met,
    consequenceActivated,
    streakWeeksAtEval: newStreakWeeks,
    createdAt: admin.firestore.Timestamp.now(),
  };

  if (missLevel !== undefined) {
    logData.missLevel = missLevel;
  }

  batch.set(logRef, logData);
  batch.update(childRef, {
    currentStreakWeeks: newStreakWeeks,
    consecutiveMissWeeks: newConsecutiveMissWeeks,
    weeklyTaskCount: 0,
  });

  await batch.commit();

  logger.info(
    `Weekly eval for child ${childProfileId}: earned=${starsEarned}, target=${targetStars}, met=${met}, streak=${newStreakWeeks}, bonus=${bonusAwarded}.`
  );
}

/**
 * Process all children in a single active, unpaused family.
 */
async function processFamily(
  db: admin.firestore.Firestore,
  familyDoc: admin.firestore.QueryDocumentSnapshot
): Promise<void> {
  const familyData = familyDoc.data();
  if (familyData.isDeleted === true) {
    return;
  }

  // Vacation / Pause Mode: skip evaluation so streaks and consequences are frozen
  const pausedUntil = familyData.pausedUntil as admin.firestore.Timestamp | null | undefined;
  if (pausedUntil && pausedUntil.toMillis() > Date.now()) {
    logger.info(`Family ${familyDoc.id} is paused until ${pausedUntil.toDate().toISOString()}, skipping weekly eval.`);
    return;
  }

  const familyId = familyDoc.id;
  const weekStart = getWeekStart(new Date());
  const weekEnd = getWeekEnd(weekStart);

  const [settingsSnap, childrenSnap] = await Promise.all([
    db.doc(`families/${familyId}/settings/config`).get(),
    db.collection(`families/${familyId}/childProfiles`).get(),
  ]);

  if (childrenSnap.empty) {
    return;
  }

  const requireParentConfirm =
    (settingsSnap.data()?.requireParentConfirmForConsequences as boolean | undefined) ?? true;

  await Promise.all(
    childrenSnap.docs.map((childDoc) =>
      processChild(db, familyId, childDoc, weekStart, weekEnd, requireParentConfirm)
    )
  );
}

// ── Cloud Function ────────────────────────────────────────────────────────────

export const weeklyEvaluation = onSchedule(
  {
    schedule: "59 23 * * 0", // Sunday 23:59 UTC
    timeZone: "UTC",
    retryCount: 3,
    memory: "512MiB",
    timeoutSeconds: 300,
  },
  async () => {
    const db = admin.firestore();
    logger.info("Weekly evaluation started.");

    let lastDoc: admin.firestore.QueryDocumentSnapshot | undefined;
    let totalFamilies = 0;

    while (true) {
      let query = db
        .collection("families")
        .orderBy(admin.firestore.FieldPath.documentId())
        .limit(FAMILY_BATCH_SIZE);

      if (lastDoc) {
        query = query.startAfter(lastDoc);
      }

      const familySnap = await query.get();
      if (familySnap.empty) {
        break;
      }

      await Promise.all(
        familySnap.docs.map((doc) => processFamily(db, doc))
      );

      totalFamilies += familySnap.size;
      lastDoc = familySnap.docs[familySnap.docs.length - 1];

      if (familySnap.size < FAMILY_BATCH_SIZE) {
        break;
      }
    }

    logger.info(`Weekly evaluation complete. Processed ${totalFamilies} families.`);
  }
);
