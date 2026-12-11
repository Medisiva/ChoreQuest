import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";
import * as admin from "firebase-admin";

// ── Types (aligned with app/src/types/index.ts Task) ──────────────────────────

type RecurrenceType = "daily" | "weekly" | "monthly";

interface TaskData {
  familyAccountId?: string;
  title: string;
  description?: string;
  category: string;
  starValue: number;
  difficulty: string;
  ageGroupSuggestion: string;
  isActive: boolean;
  requiresPhoto?: boolean;
  isMilestone?: boolean;
  milestoneSteps?: number;
  starsPerStep?: number;
  milestoneBonus?: number;
  recurrenceType: RecurrenceType | "none";
  recurrenceDays?: number[];
  createdByParentId: string;
  isInstance?: boolean;
  [key: string]: unknown;
}

// ── Constants ──────────────────────────────────────────────────────────────────

const FAMILY_BATCH_SIZE = 10;
const WRITE_BATCH_LIMIT = 450;

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Returns the period key used for idempotency checks.
 * daily   -> "2026-03-27"
 * weekly  -> "2026-W13"
 * monthly -> "2026-03"
 */
function getPeriodKey(recurrenceType: RecurrenceType, date: Date): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");

  switch (recurrenceType) {
    case "daily":
      return `${yyyy}-${mm}-${dd}`;
    case "weekly": {
      const d = new Date(Date.UTC(yyyy, date.getUTCMonth(), date.getUTCDate()));
      const dayNum = d.getUTCDay() || 7;
      d.setUTCDate(d.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
      const weekNumber = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
      return `${d.getUTCFullYear()}-W${String(weekNumber).padStart(2, "0")}`;
    }
    case "monthly":
      return `${yyyy}-${mm}`;
  }
}

/**
 * Processes recurrence generation for a single family.
 * Generated instances have `recurrenceType: "none"` and `isInstance: true`
 * so they never match template queries and never self-replicate.
 */
async function processFamily(
  familyDoc: admin.firestore.QueryDocumentSnapshot,
  recurrenceType: RecurrenceType,
  periodKey: string
): Promise<number> {
  if (familyDoc.data().isDeleted === true) {
    return 0;
  }

  const familyId = familyDoc.id;
  const db = admin.firestore();
  const tasksRef = db.collection(`families/${familyId}/tasks`);

  const tasksSnap = await tasksRef
    .where("recurrenceType", "==", recurrenceType)
    .where("isActive", "==", true)
    .get();

  if (tasksSnap.empty) {
    return 0;
  }

  const toCreate: { ref: admin.firestore.DocumentReference; data: Record<string, unknown> }[] = [];

  for (const taskDoc of tasksSnap.docs) {
    const taskData = taskDoc.data() as TaskData;

    // Never clone already-generated instances
    if (taskData.isInstance === true) {
      continue;
    }

    // Deterministic doc ID per template + period guarantees idempotency without extra queries
    const instanceId = `${taskDoc.id}_${periodKey}`;
    const instanceRef = tasksRef.doc(instanceId);
    const existingSnap = await instanceRef.get();
    if (existingSnap.exists) {
      continue;
    }

    const instanceData: Record<string, unknown> = {
      familyAccountId: taskData.familyAccountId ?? familyId,
      title: taskData.title,
      category: taskData.category ?? "Household",
      starValue: taskData.starValue ?? 5,
      difficulty: taskData.difficulty ?? "Easy",
      ageGroupSuggestion: taskData.ageGroupSuggestion ?? "6-8",
      isActive: true,
      requiresPhoto: taskData.requiresPhoto ?? false,
      isMilestone: taskData.isMilestone ?? false,
      recurrenceType: "none",
      activeClaimId: null,
      isInstance: true,
      sourceTaskId: taskDoc.id,
      periodKey,
      createdByParentId: taskData.createdByParentId ?? "system",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    if (taskData.description !== undefined && taskData.description !== "") {
      instanceData.description = taskData.description;
    }
    if (taskData.isMilestone) {
      if (taskData.milestoneSteps !== undefined) instanceData.milestoneSteps = taskData.milestoneSteps;
      if (taskData.starsPerStep !== undefined) instanceData.starsPerStep = taskData.starsPerStep;
      if (taskData.milestoneBonus !== undefined) instanceData.milestoneBonus = taskData.milestoneBonus;
    }

    toCreate.push({ ref: instanceRef, data: instanceData });
  }

  for (let i = 0; i < toCreate.length; i += WRITE_BATCH_LIMIT) {
    const batch = db.batch();
    const chunk = toCreate.slice(i, i + WRITE_BATCH_LIMIT);
    for (const item of chunk) {
      batch.set(item.ref, item.data);
    }
    await batch.commit();
  }

  return toCreate.length;
}

/**
 * Core recurrence generation logic shared by all three scheduled functions.
 */
async function generateRecurrences(recurrenceType: RecurrenceType): Promise<void> {
  const startTime = Date.now();
  const now = new Date();
  const periodKey = getPeriodKey(recurrenceType, now);

  logger.info("recurrenceGenerate START", { recurrenceType, periodKey });

  const db = admin.firestore();
  const familiesSnap = await db.collection("families").get();

  if (familiesSnap.empty) {
    logger.info("recurrenceGenerate END - no families", { recurrenceType });
    return;
  }

  let totalCreated = 0;

  for (let i = 0; i < familiesSnap.docs.length; i += FAMILY_BATCH_SIZE) {
    const batchStart = Date.now();
    const batch = familiesSnap.docs.slice(i, i + FAMILY_BATCH_SIZE);

    const results = await Promise.all(
      batch.map((familyDoc) => processFamily(familyDoc, recurrenceType, periodKey))
    );

    const batchCreated = results.reduce((sum, count) => sum + count, 0);
    totalCreated += batchCreated;

    logger.info("recurrenceGenerate batch complete", {
      recurrenceType,
      batchIndex: Math.floor(i / FAMILY_BATCH_SIZE),
      familiesProcessed: batch.length,
      tasksCreated: batchCreated,
      batchDurationMs: Date.now() - batchStart,
    });
  }

  logger.info("recurrenceGenerate END", {
    recurrenceType,
    totalFamilies: familiesSnap.size,
    totalTasksCreated: totalCreated,
    totalDurationMs: Date.now() - startTime,
  });
}

// ── Scheduled Cloud Functions ──────────────────────────────────────────────────

export const dailyRecurrenceGenerate = onSchedule(
  "every day 00:01",
  async () => {
    await generateRecurrences("daily");
  }
);

export const weeklyRecurrenceGenerate = onSchedule(
  "every monday 00:01",
  async () => {
    await generateRecurrences("weekly");
  }
);

export const monthlyRecurrenceGenerate = onSchedule(
  "1 of month 00:01",
  async () => {
    await generateRecurrences("monthly");
  }
);
