// Co-parent invite Cloud Functions:
// - createFamilyInvite: existing parent creates a 48-hour 6-character join code
// - joinFamilyWithInvite: second parent redeems the code to join the same family atomically

import { onRequest } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import * as admin from "firebase-admin";
import * as crypto from "crypto";

// Unambiguous alphabet (omits 0, O, 1, I, L)
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const INVITE_TTL_HOURS = 48;

function generateInviteCode(): string {
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

export const createFamilyInvite = onRequest({ cors: true }, async (req, res) => {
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
    const decoded = await admin.auth().verifyIdToken(authHeader.split("Bearer ")[1]);
    const uid = decoded.uid;

    const { familyId } = req.body as { familyId?: string };
    if (!familyId) {
      res.status(400).json({ error: "familyId is required" });
      return;
    }

    const [familySnap, parentSnap] = await Promise.all([
      db.doc(`families/${familyId}`).get(),
      db.doc(`families/${familyId}/parentUsers/${uid}`).get(),
    ]);

    if (!familySnap.exists || familySnap.data()?.isDeleted === true) {
      res.status(404).json({ error: "Family not found" });
      return;
    }
    if (!parentSnap.exists) {
      res.status(403).json({ error: "Not authorized for this family" });
      return;
    }

    const familyName = (familySnap.data()?.familyName as string | undefined) ?? "Family";
    const code = generateInviteCode();
    const expiresAtDate = new Date(Date.now() + INVITE_TTL_HOURS * 60 * 60 * 1000);

    await db.doc(`familyInvites/${code}`).set({
      code,
      familyId,
      familyName,
      createdByUid: uid,
      used: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      expiresAt: admin.firestore.Timestamp.fromDate(expiresAtDate),
    });

    logger.info(`[createFamilyInvite] Created code for family ${familyId} by ${uid}`);

    res.status(200).json({
      code,
      familyName,
      expiresAt: expiresAtDate.toISOString(),
    });
  } catch (error) {
    logger.error("[createFamilyInvite] Error:", error);
    res.status(500).json({ error: "Could not create invite code" });
  }
});

export const joinFamilyWithInvite = onRequest({ cors: true }, async (req, res) => {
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
    const decoded = await admin.auth().verifyIdToken(authHeader.split("Bearer ")[1]);
    const uid = decoded.uid;

    const { code, displayName } = req.body as {
      code?: string;
      displayName?: string;
    };

    const normalizedCode = (code ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (normalizedCode.length !== 6) {
      res.status(400).json({ error: "Please enter a valid 6-character invite code" });
      return;
    }

    const inviteRef = db.doc(`familyInvites/${normalizedCode}`);
    const profileMapRef = db.doc(`parentProfiles/${uid}`);
    const resolvedName = (displayName ?? decoded.name ?? "Co-Parent").trim() || "Co-Parent";

    const result = await db.runTransaction(async (tx) => {
      const [inviteSnap, existingProfileSnap] = await Promise.all([
        tx.get(inviteRef),
        tx.get(profileMapRef),
      ]);

      if (!inviteSnap.exists) {
        throw { status: 404, message: "Invite code not found. Double-check and try again." };
      }

      const invite = inviteSnap.data() ?? {};
      if (invite.used === true) {
        throw { status: 409, message: "This invite code has already been used." };
      }

      const expiresAt = invite.expiresAt as admin.firestore.Timestamp | undefined;
      if (expiresAt && expiresAt.toMillis() < Date.now()) {
        throw { status: 410, message: "This invite code has expired. Ask your partner for a new one." };
      }

      const familyId = invite.familyId as string;
      const familyRef = db.doc(`families/${familyId}`);
      const familySnap = await tx.get(familyRef);

      if (!familySnap.exists || familySnap.data()?.isDeleted === true) {
        throw { status: 404, message: "Target family account no longer exists." };
      }

      if (existingProfileSnap.exists) {
        const existingFamilyId = existingProfileSnap.data()?.familyAccountId as string | undefined;
        if (existingFamilyId && existingFamilyId !== familyId) {
          throw { status: 409, message: "Your account already belongs to another family." };
        }
      }

      const nowTs = admin.firestore.Timestamp.now();
      const parentData = {
        familyAccountId: familyId,
        firebaseUid: uid,
        displayName: resolvedName,
        avatarId: "default-parent",
        starBalance: 0,
        totalStarsEarned: 0,
        totalStarsRedeemed: 0,
        createdAt: nowTs,
      };

      const parentUserRef = db.doc(`families/${familyId}/parentUsers/${uid}`);
      tx.update(familyRef, {
        memberIds: admin.firestore.FieldValue.arrayUnion(uid),
      });
      tx.set(parentUserRef, parentData, { merge: true });
      tx.set(profileMapRef, parentData, { merge: true });
      tx.update(inviteRef, {
        used: true,
        usedByUid: uid,
        usedAt: nowTs,
      });

      return {
        familyId,
        familyName: (familySnap.data()?.familyName as string | undefined) ?? "Family",
        parentProfile: {
          id: uid,
          ...parentData,
        },
      };
    });

    logger.info(`[joinFamilyWithInvite] User ${uid} joined family ${result.familyId}`);
    res.status(200).json(result);
  } catch (error: unknown) {
    const custom = error as { status?: number; message?: string };
    if (custom.status && custom.message) {
      res.status(custom.status).json({ error: custom.message });
      return;
    }
    logger.error("[joinFamilyWithInvite] Error:", error);
    res.status(500).json({ error: "Could not join family" });
  }
});
