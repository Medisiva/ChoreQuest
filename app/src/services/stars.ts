// S5: Star transaction, accountability, achievement, and leaderboard service layer.
// Uses runTransaction() for every balance change — never sequential read-then-write.
// Redemptions follow a two-phase flow: request (no deduction) → parent approval (deduction).

import {
  runTransaction,
  doc,
  collection,
  setDoc,
  updateDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  starTransactionsRef,
  accountabilityLogsRef,
  activeConsequencesRef,
  achievementsRef,
  leaderboardDocRef,
} from './firestore';
import type {
  StarTransaction,
  TransactionType,
  RedemptionStatus,
  AccountabilityLog,
  ActiveConsequence,
  Achievement,
  LeaderboardSummary,
} from '../types';

// ── Award Bonus Stars ───────────────────────────────────────────────────────

/**
 * Awards bonus stars to a child. Uses runTransaction to atomically
 * read the current balance, add the amount, and write both the updated
 * balance and a StarTransaction document.
 */
export async function awardBonusStars(
  familyId: string,
  childProfileId: string,
  amount: number,
  reason: string
): Promise<string> {
  const childRef = doc(db, 'families', familyId, 'childProfiles', childProfileId);
  const txnRef = doc(collection(db, 'families', familyId, 'starTransactions'));
  const txnId = txnRef.id;

  await runTransaction(db, async (transaction) => {
    const childSnap = await transaction.get(childRef);
    if (!childSnap.exists()) {
      throw new Error('Child profile not found');
    }

    const currentBalance = (childSnap.data().starBalance as number) || 0;
    const currentTotalEarned = (childSnap.data().totalStarsEarned as number) || 0;

    transaction.update(childRef, {
      starBalance: currentBalance + amount,
      totalStarsEarned: currentTotalEarned + amount,
    });

    const txnData: Omit<StarTransaction, 'id'> = {
      familyAccountId: familyId,
      childProfileId,
      deltaStars: amount,
      transactionType: 'bonusStar' as TransactionType,
      reason,
      createdAt: Timestamp.now(),
    };

    transaction.set(txnRef, txnData);
  });

  return txnId;
}

// ── Deduct Stars ────────────────────────────────────────────────────────────

/**
 * Deducts stars from a child. Floors the balance at 0 (never goes negative).
 * Creates a StarTransaction with a negative delta.
 */
export async function deductStars(
  familyId: string,
  childProfileId: string,
  amount: number,
  reason: string
): Promise<string> {
  const childRef = doc(db, 'families', familyId, 'childProfiles', childProfileId);
  const txnRef = doc(collection(db, 'families', familyId, 'starTransactions'));
  const txnId = txnRef.id;

  await runTransaction(db, async (transaction) => {
    const childSnap = await transaction.get(childRef);
    if (!childSnap.exists()) {
      throw new Error('Child profile not found');
    }

    const currentBalance = (childSnap.data().starBalance as number) || 0;
    // Cap deduction so balance never goes below 0
    const actualDeduction = Math.min(amount, currentBalance);

    transaction.update(childRef, {
      starBalance: currentBalance - actualDeduction,
    });

    const txnData: Omit<StarTransaction, 'id'> = {
      familyAccountId: familyId,
      childProfileId,
      deltaStars: -actualDeduction,
      transactionType: 'deduction' as TransactionType,
      reason,
      createdAt: Timestamp.now(),
    };

    transaction.set(txnRef, txnData);
  });

  return txnId;
}

// ── Redeem Reward (Request Phase) ───────────────────────────────────────────

/**
 * Creates a Redemption doc with status 'pending'.
 * Does NOT deduct stars — deduction only happens on parent approval.
 */
export async function redeemReward(
  familyId: string,
  childProfileId: string,
  rewardId: string,
  starCost: number
): Promise<string> {
  const redemptionRef = doc(collection(db, 'families', familyId, 'redemptions'));
  const redemptionId = redemptionRef.id;

  await setDoc(redemptionRef, {
    familyAccountId: familyId,
    rewardId,
    childProfileId,
    starCost,
    status: 'pending' as RedemptionStatus,
    requestedAt: Timestamp.now(),
  });

  return redemptionId;
}

// ── Approve Redemption (Deduction Phase) ────────────────────────────────────

/**
 * Parent approves a redemption: verifies the redemption is still pending and
 * the child can still afford it, deducts stars atomically, writes a StarTransaction,
 * and updates the redemption status to 'approved'.
 */
export async function approveRedemption(
  familyId: string,
  redemptionId: string,
  childProfileId: string,
  starCost: number
): Promise<void> {
  const childRef = doc(db, 'families', familyId, 'childProfiles', childProfileId);
  const redemptionRef = doc(db, 'families', familyId, 'redemptions', redemptionId);
  const txnRef = doc(collection(db, 'families', familyId, 'starTransactions'));

  await runTransaction(db, async (transaction) => {
    const [childSnap, redemptionSnap] = await Promise.all([
      transaction.get(childRef),
      transaction.get(redemptionRef),
    ]);

    if (!childSnap.exists()) {
      throw new Error('Child profile not found');
    }
    if (!redemptionSnap.exists()) {
      throw new Error('Redemption request not found');
    }
    if (redemptionSnap.data().status !== 'pending') {
      throw { code: 'ALREADY_PROCESSED', message: 'This redemption has already been processed' };
    }

    const currentBalance = (childSnap.data().starBalance as number) || 0;
    if (currentBalance < starCost) {
      throw { code: 'INSUFFICIENT_STARS', message: 'Child can no longer afford this reward' };
    }

    const currentTotalRedeemed = (childSnap.data().totalStarsRedeemed as number) || 0;

    // Deduct stars
    transaction.update(childRef, {
      starBalance: currentBalance - starCost,
      totalStarsRedeemed: currentTotalRedeemed + starCost,
    });

    // Write star transaction
    const txnData: Omit<StarTransaction, 'id'> = {
      familyAccountId: familyId,
      childProfileId,
      deltaStars: -starCost,
      transactionType: 'redemption' as TransactionType,
      rewardRedemptionId: redemptionId,
      reason: 'Reward redemption',
      createdAt: Timestamp.now(),
    };

    transaction.set(txnRef, txnData);

    // Update redemption status
    transaction.update(redemptionRef, {
      status: 'approved' as RedemptionStatus,
      approvedAt: Timestamp.now(),
    });
  });
}

// ── Decline Redemption ──────────────────────────────────────────────────────

/**
 * Parent declines a redemption. No star deduction occurs.
 */
export async function declineRedemption(
  familyId: string,
  redemptionId: string,
  reason?: string
): Promise<void> {
  const redemptionRef = doc(db, 'families', familyId, 'redemptions', redemptionId);

  await updateDoc(redemptionRef, {
    status: 'declined' as RedemptionStatus,
    declinedAt: Timestamp.now(),
    ...(reason ? { declineReason: reason } : {}),
  });
}

// ── Read Queries & Single-Doc Subscriptions ─────────────────────────────────

/**
 * Subscribes to the family's starTransactions ordered newest first (for Parent Wallet).
 */
export function subscribeToFamilyStarTransactions(
  familyId: string,
  onData: (txns: StarTransaction[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const txnQuery = query(
    starTransactionsRef(familyId),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    txnQuery,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data()));
    },
    (error) => {
      onError?.(error);
    }
  );
}

/**
 * Computes a child's earned stars in the current week (Mon 00:00) and current month.
 */
export async function getChildPeriodStars(
  familyId: string,
  childProfileId: string
): Promise<{ weeklyStars: number; monthlyStars: number }> {
  const now = new Date();
  const weekStart = new Date(now);
  const diffToMonday = (now.getDay() + 6) % 7;
  weekStart.setDate(now.getDate() - diffToMonday);
  weekStart.setHours(0, 0, 0, 0);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const earliest = weekStart < monthStart ? weekStart : monthStart;

  const q = query(
    starTransactionsRef(familyId),
    where('childProfileId', '==', childProfileId),
    where('createdAt', '>=', Timestamp.fromDate(earliest)),
    orderBy('createdAt', 'desc')
  );

  const snap = await getDocs(q);
  let weeklyStars = 0;
  let monthlyStars = 0;

  for (const d of snap.docs) {
    const txn = d.data();
    if (txn.deltaStars <= 0) continue;
    if (txn.transactionType !== 'taskApproval' && txn.transactionType !== 'bonusStar') continue;
    const ms = txn.createdAt.toMillis();
    if (ms >= weekStart.getTime()) weeklyStars += txn.deltaStars;
    if (ms >= monthStart.getTime()) monthlyStars += txn.deltaStars;
  }

  return { weeklyStars, monthlyStars };
}

/**
 * Fetches accountability logs (most recent 13 weekly logs) and consequences for a child.
 */
export async function getChildAccountabilityData(
  familyId: string,
  childProfileId: string
): Promise<{
  weeklyLogs: AccountabilityLog[];
  pendingConsequences: ActiveConsequence[];
  activeConsequences: ActiveConsequence[];
  consequenceHistory: ActiveConsequence[];
}> {
  const [logsSnap, consequencesSnap] = await Promise.all([
    getDocs(
      query(
        accountabilityLogsRef(familyId),
        where('childProfileId', '==', childProfileId),
        where('periodType', '==', 'weekly'),
        orderBy('periodStart', 'desc'),
        limit(13)
      )
    ),
    getDocs(
      query(
        activeConsequencesRef(familyId),
        where('childProfileId', '==', childProfileId)
      )
    ),
  ]);

  const weeklyLogs = logsSnap.docs.map((d) => d.data());
  const allConsequences = consequencesSnap.docs.map((d) => d.data());

  const pendingConsequences = allConsequences.filter(
    (c) => !c.clearedByParentAt && c.status === 'pending_confirmation'
  );
  const activeConsequences = allConsequences.filter(
    (c) => !c.clearedByParentAt && c.status !== 'pending_confirmation' && c.status !== 'cleared'
  );
  const consequenceHistory = allConsequences
    .filter((c) => Boolean(c.clearedByParentAt) || c.status === 'cleared')
    .sort((a, b) => b.activatedAt.toMillis() - a.activatedAt.toMillis());

  return { weeklyLogs, pendingConsequences, activeConsequences, consequenceHistory };
}

/**
 * Confirms a staged consequence so it becomes active for the child.
 */
export async function confirmPendingConsequence(
  familyId: string,
  consequenceId: string
): Promise<void> {
  const ref = doc(db, 'families', familyId, 'activeConsequences', consequenceId);
  await updateDoc(ref, {
    status: 'active',
  });
}

/**
 * Marks an active or pending consequence as cleared/excused by the parent.
 */
export async function clearActiveConsequence(
  familyId: string,
  consequenceId: string
): Promise<void> {
  const ref = doc(db, 'families', familyId, 'activeConsequences', consequenceId);
  await updateDoc(ref, {
    status: 'cleared',
    clearedByParentAt: Timestamp.now(),
  });
}

/**
 * Fetches all earned achievements (badges) for a child.
 */
export async function getChildAchievements(
  familyId: string,
  childProfileId: string
): Promise<Achievement[]> {
  const q = query(
    achievementsRef(familyId),
    where('childProfileId', '==', childProfileId)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => d.data())
    .sort((a, b) => b.earnedAt.toMillis() - a.earnedAt.toMillis());
}

/**
 * Subscribes to the single denormalized leaderboard summary document (/leaderboard/{familyId}).
 */
export function subscribeToLeaderboard(
  familyId: string,
  onData: (summary: LeaderboardSummary | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  return onSnapshot(
    leaderboardDocRef(familyId),
    (snap) => {
      onData(snap.exists() ? snap.data() : null);
    },
    (error) => {
      onError?.(error);
    }
  );
}
