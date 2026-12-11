// S11: GDPR Account Deletion — soft delete family, disable tasks in chunked batches,
// clean up parentProfiles lookup mapping, and delete caller Firebase Auth user.

import { onRequest } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import * as admin from "firebase-admin";

const BATCH_LIMIT = 450;

export const deleteFamilyAccount = onRequest({ cors: true }, async (req, res) => {
  const executionId = `delete-${Date.now()}`;
  logger.info(`[${executionId}] Delete family account started`);

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const db = admin.firestore();
    const token = authHeader.split("Bearer ")[1];
    const decoded = await admin.auth().verifyIdToken(token);
    const uid = decoded.uid;

    const { familyId, confirmText } = req.body as {
      familyId?: string;
      confirmText?: string;
    };
    if (!familyId || confirmText !== "DELETE") {
      res
        .status(400)
        .json({ error: "familyId required and confirmText must be 'DELETE'" });
      return;
    }

    // Verify caller is a member
    const familyRef = db.doc(`families/${familyId}`);
    const familyDoc = await familyRef.get();
    if (!familyDoc.exists) {
      res.status(404).json({ error: "Family not found" });
      return;
    }

    const familyData = familyDoc.data();
    const memberIds = (familyData?.memberIds as string[] | undefined) ?? [];
    if (!memberIds.includes(uid)) {
      res.status(403).json({ error: "Not authorized" });
      return;
    }

    // Soft delete family + remove top-level parentProfiles lookup doc
    const headerBatch = db.batch();
    headerBatch.update(familyRef, {
      isDeleted: true,
      deletedAt: admin.firestore.Timestamp.now(),
    });
    headerBatch.delete(db.doc(`parentProfiles/${uid}`));
    await headerBatch.commit();

    // Disable all tasks in chunked batches (safe above 500 tasks)
    const tasksSnap = await db.collection(`families/${familyId}/tasks`).get();
    for (let i = 0; i < tasksSnap.docs.length; i += BATCH_LIMIT) {
      const chunk = tasksSnap.docs.slice(i, i + BATCH_LIMIT);
      const batch = db.batch();
      for (const taskDoc of chunk) {
        batch.update(taskDoc.ref, { isActive: false });
      }
      await batch.commit();
    }

    // Delete Firebase Auth user
    try {
      await admin.auth().deleteUser(uid);
    } catch (authError) {
      logger.warn(`[${executionId}] Could not delete auth user:`, authError);
    }

    logger.info(`[${executionId}] Family ${familyId} soft-deleted by ${uid}`);

    res.status(200).json({
      success: true,
      message: "Account soft-deleted and all tasks disabled.",
      deletedAt: new Date().toISOString(),
    });
  } catch (error) {
    logger.error(`[${executionId}] Delete failed:`, error);
    res.status(500).json({ error: "Delete failed" });
  }
});
