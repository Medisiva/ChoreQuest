// Shared helper to maintain the denormalized /leaderboard/{familyId} summary document.
// Automatically resets weekly/monthly buckets when the UTC week/month key rolls over.

import * as admin from "firebase-admin";

function getIsoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function getMonthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

interface LeaderboardDoc {
  weekly?: Record<string, number>;
  monthly?: Record<string, number>;
  allTime?: Record<string, number>;
  weekKey?: string;
  monthKey?: string;
}

/**
 * Atomically increments a family member's (parent or child) star counts on /leaderboard/{familyId}.
 */
export async function incrementLeaderboardStars(
  db: admin.firestore.Firestore,
  familyId: string,
  memberId: string,
  deltaStars: number
): Promise<void> {
  if (!familyId || !memberId || deltaStars <= 0) return;

  const now = new Date();
  const currentWeekKey = getIsoWeekKey(now);
  const currentMonthKey = getMonthKey(now);
  const ref = db.doc(`leaderboard/${familyId}`);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = (snap.exists ? snap.data() : {}) as LeaderboardDoc;

    const weekly: Record<string, number> =
      data.weekKey === currentWeekKey && data.weekly ? { ...data.weekly } : {};
    const monthly: Record<string, number> =
      data.monthKey === currentMonthKey && data.monthly ? { ...data.monthly } : {};
    const allTime: Record<string, number> = data.allTime ? { ...data.allTime } : {};

    weekly[memberId] = (weekly[memberId] ?? 0) + deltaStars;
    monthly[memberId] = (monthly[memberId] ?? 0) + deltaStars;
    allTime[memberId] = (allTime[memberId] ?? 0) + deltaStars;

    tx.set(ref, {
      weekly,
      monthly,
      allTime,
      weekKey: currentWeekKey,
      monthKey: currentMonthKey,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });
}
