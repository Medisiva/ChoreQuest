// Cloud Function trigger — fires when a familyRequest status changes to 'confirmed'.
// Credits agreedStars to the parent's starBalance in parentUsers via runTransaction,
// writes a ParentStarTransaction record matching app schema, increments child's
// requestsCompleted counter, and updates /leaderboard/{familyId}.

import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { logger } from "firebase-functions";
import * as admin from "firebase-admin";
import { incrementLeaderboardStars } from "../utils/leaderboard";

// ── Types ────────────────────────────────────────────────────────────────────

interface FamilyRequestData {
  familyAccountId: string;
  acceptedByParentId?: string;
  requestedByChildId?: string;
  title: string;
  agreedStars?: number;
  suggestedStars?: number;
  status: string;
  [key: string]: unknown;
}

// ── Trigger ──────────────────────────────────────────────────────────────────

export const onRequestConfirmed = onDocumentUpdated(
  "families/{familyId}/familyRequests/{requestId}",
  async (event) => {
    const before = event.data?.before.data() as FamilyRequestData | undefined;
    const after = event.data?.after.data() as FamilyRequestData | undefined;

    if (!before || !after) {
      logger.warn("onRequestConfirmed: missing before/after data");
      return;
    }

    // Only fire when status transitions TO 'confirmed' or 'auto-confirmed'
    const confirmedStates = new Set(["confirmed", "auto-confirmed"]);
    if (confirmedStates.has(before.status) || !confirmedStates.has(after.status)) {
      return;
    }

    const db = admin.firestore();
    const familyId = event.params.familyId;
    const requestId = event.params.requestId;
    const parentUserId = after.acceptedByParentId;
    const agreedStars = after.agreedStars ?? after.suggestedStars ?? 0;

    if (!parentUserId || agreedStars <= 0) {
      logger.warn(
        `[onRequestConfirmed] Request ${requestId} missing acceptedByParentId or positive agreedStars`
      );
      return;
    }

    logger.info(
      `[onRequestConfirmed] Request ${requestId} confirmed in family ${familyId}, ` +
        `crediting ${agreedStars} stars to parent ${parentUserId}`
    );

    const parentRef = db.doc(`families/${familyId}/parentUsers/${parentUserId}`);
    const parentProfileMapRef = db.doc(`parentProfiles/${parentUserId}`);
    // Deterministic ID guarantees idempotency on retry
    const txnRef = db.doc(
      `families/${familyId}/parentStarTransactions/req_${requestId}`
    );

    let credited = false;

    await db.runTransaction(async (transaction) => {
      const [parentSnap, existingTxnSnap, mapSnap] = await Promise.all([
        transaction.get(parentRef),
        transaction.get(txnRef),
        transaction.get(parentProfileMapRef),
      ]);

      if (existingTxnSnap.exists) {
        logger.info(`[onRequestConfirmed] Request ${requestId} already credited, skipping`);
        return;
      }

      if (!parentSnap.exists) {
        throw new Error(
          `Parent user ${parentUserId} not found in family ${familyId}`
        );
      }

      const parentData = parentSnap.data() ?? {};
      const currentBalance = (parentData.starBalance as number) ?? 0;
      const totalEarned = (parentData.totalStarsEarned as number) ?? 0;

      transaction.update(parentRef, {
        starBalance: currentBalance + agreedStars,
        totalStarsEarned: totalEarned + agreedStars,
      });

      if (mapSnap.exists) {
        transaction.update(parentProfileMapRef, {
          starBalance: currentBalance + agreedStars,
          totalStarsEarned: totalEarned + agreedStars,
        });
      }

      transaction.set(txnRef, {
        parentUserId,
        deltaStars: agreedStars,
        source: "requestCompletion",
        familyRequestId: requestId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      if (after.requestedByChildId) {
        const childRef = db.doc(
          `families/${familyId}/childProfiles/${after.requestedByChildId}`
        );
        const childSnap = await transaction.get(childRef);
        if (childSnap.exists) {
          const prev = (childSnap.data()?.requestsCompleted as number) ?? 0;
          transaction.update(childRef, { requestsCompleted: prev + 1 });
        }
      }

      credited = true;
    });

    if (credited) {
      await incrementLeaderboardStars(db, familyId, parentUserId, agreedStars);
      logger.info(
        `[onRequestConfirmed] Credited ${agreedStars} stars to parent ${parentUserId}`
      );
    }
  }
);
