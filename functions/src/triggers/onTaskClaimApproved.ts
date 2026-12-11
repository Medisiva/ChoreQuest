// S4-03: Cloud Function trigger — fires when a taskClaim status changes to 'approved'.
// Credits stars to the child's starBalance via runTransaction, increments badge counters,
// writes a StarTransaction record, and updates /leaderboard/{familyId}.

import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { logger } from "firebase-functions";
import * as admin from "firebase-admin";
import { incrementLeaderboardStars } from "../utils/leaderboard";

// ── Types ────────────────────────────────────────────────────────────────────

interface TaskClaimData {
  familyAccountId: string;
  taskId: string;
  childProfileId: string;
  status: string;
  currentMilestoneStep?: number;
  approvedAt?: admin.firestore.Timestamp;
  [key: string]: unknown;
}

interface TaskData {
  starValue: number;
  category: string;
  isMilestone: boolean;
  milestoneSteps?: number;
  starsPerStep?: number;
  milestoneBonus?: number;
  title: string;
  [key: string]: unknown;
}

// ── Trigger ──────────────────────────────────────────────────────────────────

export const onTaskClaimApproved = onDocumentUpdated(
  "families/{familyId}/taskClaims/{claimId}",
  async (event) => {
    const before = event.data?.before.data() as TaskClaimData | undefined;
    const after = event.data?.after.data() as TaskClaimData | undefined;

    if (!before || !after) {
      logger.warn("onTaskClaimApproved: missing before/after data");
      return;
    }

    // Only fire when status transitions TO 'approved'
    if (before.status === "approved" || after.status !== "approved") {
      return;
    }

    const db = admin.firestore();
    const familyId = event.params.familyId;
    const claimId = event.params.claimId;
    const { taskId, childProfileId } = after;

    logger.info(
      `[onTaskClaimApproved] Claim ${claimId} approved for child ${childProfileId}`
    );

    const taskSnap = await db
      .doc(`families/${familyId}/tasks/${taskId}`)
      .get();

    if (!taskSnap.exists) {
      logger.error(
        `[onTaskClaimApproved] Task ${taskId} not found in family ${familyId}`
      );
      return;
    }

    const task = taskSnap.data() as TaskData;

    let starsToCredit: number;
    if (task.isMilestone) {
      const totalSteps = task.milestoneSteps ?? 1;
      const currentStep = after.currentMilestoneStep ?? totalSteps;
      const starsPerStep = task.starsPerStep ?? 0;
      const milestoneBonus = task.milestoneBonus ?? 0;

      starsToCredit =
        currentStep >= totalSteps
          ? starsPerStep + milestoneBonus
          : starsPerStep;
    } else {
      starsToCredit = task.starValue;
    }

    const childRef = db.doc(
      `families/${familyId}/childProfiles/${childProfileId}`
    );
    // Deterministic txn ID guarantees idempotency if trigger retries
    const txnRef = db.doc(
      `families/${familyId}/starTransactions/claim_${claimId}`
    );

    let credited = false;

    await db.runTransaction(async (transaction) => {
      const [childSnap, existingTxnSnap] = await Promise.all([
        transaction.get(childRef),
        transaction.get(txnRef),
      ]);

      if (existingTxnSnap.exists) {
        logger.info(
          `[onTaskClaimApproved] Claim ${claimId} already credited, skipping`
        );
        return;
      }

      if (!childSnap.exists) {
        throw new Error(
          `Child profile ${childProfileId} not found in family ${familyId}`
        );
      }

      const childData = childSnap.data() ?? {};
      const currentBalance = (childData.starBalance as number) ?? 0;
      const totalEarned = (childData.totalStarsEarned as number) ?? 0;
      const totalTasksCompleted = (childData.totalTasksCompleted as number) ?? 0;
      const weeklyTaskCount = (childData.weeklyTaskCount as number) ?? 0;
      const categoryCounts = {
        ...((childData.categoryCounts as Record<string, number> | undefined) ?? {}),
      };
      if (task.category) {
        categoryCounts[task.category] = (categoryCounts[task.category] ?? 0) + 1;
      }

      transaction.update(childRef, {
        starBalance: currentBalance + starsToCredit,
        totalStarsEarned: totalEarned + starsToCredit,
        totalTasksCompleted: totalTasksCompleted + 1,
        weeklyTaskCount: weeklyTaskCount + 1,
        categoryCounts,
      });

      transaction.set(txnRef, {
        familyAccountId: familyId,
        childProfileId,
        deltaStars: starsToCredit,
        transactionType: "taskApproval",
        taskClaimId: claimId,
        reason: `Approved: ${task.title}`,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      credited = true;
    });

    if (credited) {
      await incrementLeaderboardStars(db, familyId, childProfileId, starsToCredit);
      logger.info(
        `[onTaskClaimApproved] Credited ${starsToCredit} stars to child ${childProfileId}`
      );
    }
  }
);
