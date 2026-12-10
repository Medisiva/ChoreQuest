import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";
import * as admin from "firebase-admin";
import { incrementLeaderboardStars } from "../utils/leaderboard";

// ── Types (aligned with app/src/types/index.ts) ───────────────────────────────

type ConsequenceLevel = "Yellow" | "Orange" | "Red";

interface ChildProfile {
  nickname: string;
  monthlyTargetStars: number;
  currentStreakWeeks: number;
  currentStreakMonths?: number;
  monthlyConsecutiveMisses: number;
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

const MONTHLY_STREAK_BONUS_THRESHOLD = 3;
const DEFAULT_MONTHLY_STREAK_BONUS_STARS = 10;
const FAMILY_BATCH_SIZE = 10;

// ── Helpers ────────────────────────────────────────────────────────────────────

function getMonthStart(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function getMonthEnd(date: Date): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

function getConsequenceLevel(consecutiveMisses: number): ConsequenceLevel {
  if (consecutiveMisses >= 3) return "Red";
  if (consecutiveMisses === 2) return "Orange";
  return "Yellow";
}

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

async function processChild(
  db: admin.firestore.Firestore,
  familyId: string,
  childDoc: admin.firestore.QueryDocumentSnapshot,
  monthStart: Date,
  monthEnd: Date,
  requireParentConfirm: boolean
): Promise<void> {
  const child = childDoc.data() as ChildProfile;
  const childProfileId = childDoc.id;
  const periodStartTs = admin.firestore.Timestamp.fromDate(monthStart);

  // Idempotency check
  const existingLog = await db
    .collection(`families/${familyId}/accountabilityLogs`)
    .where("childProfileId", "==", childProfileId)
    .where("periodType", "==", "monthly")
    .where("periodStart", "==", periodStartTs)
    .limit(1)
    .get();

  if (!existingLog.empty) {
    logger.info(
      `Monthly log already exists for child ${childProfileId} in family ${familyId}, skipping.`
    );
    return;
  }

  const starsEarned = await getEarnedStars(
    db,
    familyId,
    childProfileId,
    monthStart,
    monthEnd
  );
  const targetStars = child.monthlyTargetStars || 0;
  const met = starsEarned >= targetStars;

  let newStreakMonths = child.currentStreakMonths || 0;
  let newMonthlyMisses = child.monthlyConsecutiveMisses || 0;
  let missLevel: ConsequenceLevel | undefined;
  let consequenceActivated = false;

  const childRef = db.doc(`families/${familyId}/childProfiles/${childProfileId}`);

  if (met) {
    newStreakMonths += 1;
    newMonthlyMisses = 0;

    const bonusStars = child.streakBonusStars ?? DEFAULT_MONTHLY_STREAK_BONUS_STARS;
    if (newStreakMonths % MONTHLY_STREAK_BONUS_THRESHOLD === 0 && bonusStars > 0) {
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
          reason: `${MONTHLY_STREAK_BONUS_THRESHOLD}-month streak bonus`,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });

      await incrementLeaderboardStars(db, familyId, childProfileId, bonusStars);
    }
  } else {
    newMonthlyMisses += 1;
    newStreakMonths = 0;
    missLevel = getConsequenceLevel(newMonthlyMisses);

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
    }
  }

  const batch = db.batch();
  const logRef = db.collection(`families/${familyId}/accountabilityLogs`).doc();

  const logData: Record<string, unknown> = {
    familyAccountId: familyId,
    childProfileId,
    periodType: "monthly",
    periodStart: periodStartTs,
    periodEnd: admin.firestore.Timestamp.fromDate(monthEnd),
    starsEarned,
    targetStars,
    met,
    consequenceActivated,
    streakWeeksAtEval: child.currentStreakWeeks || 0,
    createdAt: admin.firestore.Timestamp.now(),
  };

  if (missLevel !== undefined) {
    logData.missLevel = missLevel;
  }

  batch.set(logRef, logData);
  batch.update(childRef, {
    currentStreakMonths: newStreakMonths,
    monthlyConsecutiveMisses: newMonthlyMisses,
  });

  await batch.commit();

  logger.info(
    `Monthly eval for child ${childProfileId}: earned=${starsEarned}, target=${targetStars}, met=${met}, streakMonths=${newStreakMonths}.`
  );
}

async function processFamily(
  db: admin.firestore.Firestore,
  familyDoc: admin.firestore.QueryDocumentSnapshot
): Promise<void> {
  const familyData = familyDoc.data();
  if (familyData.isDeleted === true) {
    return;
  }

  const pausedUntil = familyData.pausedUntil as admin.firestore.Timestamp | null | undefined;
  if (pausedUntil && pausedUntil.toMillis() > Date.now()) {
    logger.info(`Family ${familyDoc.id} is paused until ${pausedUntil.toDate().toISOString()}, skipping monthly eval.`);
    return;
  }

  const familyId = familyDoc.id;
  const now = new Date();
  const monthStart = getMonthStart(now);
  const monthEnd = getMonthEnd(now);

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
      processChild(db, familyId, childDoc, monthStart, monthEnd, requireParentConfirm)
    )
  );
}

// ── Cloud Function ────────────────────────────────────────────────────────────

export const monthlyEvaluation = onSchedule(
  {
    schedule: "59 23 28-31 * *",
    timeZone: "UTC",
    retryCount: 3,
    memory: "512MiB",
    timeoutSeconds: 300,
  },
  async () => {
    const now = new Date();
    const lastDayOfMonth = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)
    ).getUTCDate();

    if (now.getUTCDate() !== lastDayOfMonth) {
      logger.info(
        `Today is the ${now.getUTCDate()}th, not the last day (${lastDayOfMonth}). Skipping.`
      );
      return;
    }

    const db = admin.firestore();
    logger.info("Monthly evaluation started.");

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

    logger.info(`Monthly evaluation complete. Processed ${totalFamilies} families.`);
  }
);
