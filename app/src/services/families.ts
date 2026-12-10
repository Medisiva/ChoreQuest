// S1-09: Family account, child profile, and family settings service layer.
// All Firestore writes for families, children, and settings live here (never in components).

import {
  doc,
  writeBatch,
  collection,
  Timestamp,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { familySettingsDocRef, childProfileDocRef } from './firestore';
import { hashPin } from '../utils/pinHash';
import type {
  FamilyAccount,
  ParentUser,
  AgeGroup,
  Category,
  ProgressDisplayStyle,
  FamilySettings,
} from '../types';

interface CreateFamilyParams {
  firebaseUid: string;
  displayName: string;
  familyName: string;
  timezone: string;
}

export async function createFamilyAccount(
  params: CreateFamilyParams
): Promise<{ familyId: string; parentId: string }> {
  const { firebaseUid, displayName, familyName, timezone } = params;

  const batch = writeBatch(db);

  // Create family document
  const familyRef = doc(collection(db, 'families'));
  const familyId = familyRef.id;

  const familyData: Omit<FamilyAccount, 'id'> = {
    familyName,
    memberIds: [firebaseUid],
    createdAt: Timestamp.now(),
    timezone,
    isDeleted: false,
  };

  batch.set(familyRef, familyData);

  // Create parentUser document within the family
  const parentRef = doc(
    db,
    'families',
    familyId,
    'parentUsers',
    firebaseUid
  );

  const parentData: Omit<ParentUser, 'id'> = {
    familyAccountId: familyId,
    firebaseUid,
    displayName,
    avatarId: 'default-parent',
    starBalance: 0,
    totalStarsEarned: 0,
    totalStarsRedeemed: 0,
    createdAt: Timestamp.now(),
  };

  batch.set(parentRef, parentData);

  // Create a top-level parentProfiles mapping doc for quick lookup
  const profileMappingRef = doc(db, 'parentProfiles', firebaseUid);
  batch.set(profileMappingRef, {
    familyAccountId: familyId,
    firebaseUid,
    displayName,
    avatarId: 'default-parent',
    starBalance: 0,
    totalStarsEarned: 0,
    totalStarsRedeemed: 0,
    createdAt: Timestamp.now(),
  });

  // Create default family settings at families/{familyId}/settings/config
  const settingsRef = doc(db, 'families', familyId, 'settings', 'config');
  batch.set(settingsRef, {
    leaderboardEnabled: true,
    weeklyRequestLimitPerChild: {},
  });

  // Atomic write — all succeed or all fail
  await batch.commit();

  return { familyId, parentId: firebaseUid };
}

export interface OnboardingSetupParams {
  firebaseUid: string;
  displayName: string;
  familyName: string;
  timezone: string;
  child?: {
    nickname: string;
    avatarId: string;
    ageGroup: AgeGroup;
    pin: string;
    weeklyTargetStars: number;
    monthlyTargetStars: number;
    weeklyRequestLimit: number;
  };
  firstTask?: {
    title: string;
    category: Category;
    starValue: number;
    ageGroupSuggestion: AgeGroup;
  };
  childRewards: { name: string; starCost: number }[];
  parentRewards: { name: string; starCost: number }[];
}

/**
 * Atomically creates the family account, parent user, optional first child,
 * settings, starter task, and rewards in a single WriteBatch.
 */
export async function completeOnboardingSetup(
  params: OnboardingSetupParams
): Promise<{ familyId: string; parentProfile: ParentUser }> {
  const now = Timestamp.now();
  const batch = writeBatch(db);

  // 1. Family document
  const familyRef = doc(collection(db, 'families'));
  const familyId = familyRef.id;

  batch.set(familyRef, {
    familyName: params.familyName.trim(),
    memberIds: [params.firebaseUid],
    createdAt: now,
    timezone: params.timezone,
    isDeleted: false,
  });

  // 2. Parent user document
  const parentData: Omit<ParentUser, 'id'> = {
    familyAccountId: familyId,
    firebaseUid: params.firebaseUid,
    displayName: params.displayName,
    avatarId: 'default-parent',
    starBalance: 0,
    totalStarsEarned: 0,
    totalStarsRedeemed: 0,
    createdAt: now,
  };
  const parentRef = doc(db, 'families', familyId, 'parentUsers', params.firebaseUid);
  batch.set(parentRef, parentData);

  // 3. Top-level parentProfiles lookup doc
  const profileMappingRef = doc(db, 'parentProfiles', params.firebaseUid);
  batch.set(profileMappingRef, parentData);

  // 4. Optional child profile + settings
  const weeklyRequestLimitPerChild: Record<string, number> = {};
  if (params.child) {
    const childRef = doc(collection(db, 'families', familyId, 'childProfiles'));
    const pinHash = await hashPin(params.child.pin);

    const isTeen = params.child.ageGroup === '12-14' || params.child.ageGroup === '15-17';

    batch.set(childRef, {
      familyAccountId: familyId,
      nickname: params.child.nickname.trim(),
      avatarId: params.child.avatarId || 'avatar-01',
      ageGroup: params.child.ageGroup,
      pinHash,
      starBalance: 0,
      totalStarsEarned: 0,
      totalStarsRedeemed: 0,
      weeklyTargetStars: params.child.weeklyTargetStars,
      monthlyTargetStars: params.child.monthlyTargetStars,
      progressDisplayStyle: isTeen ? ('ProgressBar' as ProgressDisplayStyle) : ('FuelGauge' as ProgressDisplayStyle),
      fuelGaugeTheme: 'rocket',
      uiTheme: isTeen ? 'sleek' : 'playful',
      currentStreakWeeks: 0,
      consecutiveMissWeeks: 0,
      monthlyConsecutiveMisses: 0,
      streakThreshold: 4,
      streakBonusStars: 10,
      totalTasksCompleted: 0,
      categoryCounts: {},
      weeklyTaskCount: 0,
      requestsCompleted: 0,
      failedPinAttempts: 0,
      createdAt: now,
    });

    weeklyRequestLimitPerChild[childRef.id] = params.child.weeklyRequestLimit;
  }

  // 5. Family settings at families/{familyId}/settings/config
  const settingsRef = doc(db, 'families', familyId, 'settings', 'config');
  batch.set(settingsRef, {
    leaderboardEnabled: true,
    requireParentConfirmForConsequences: true,
    weeklyRequestLimitPerChild,
  });

  // 6. Optional starter task
  if (params.firstTask && params.firstTask.title.trim()) {
    const taskRef = doc(collection(db, 'families', familyId, 'tasks'));
    batch.set(taskRef, {
      familyAccountId: familyId,
      title: params.firstTask.title.trim(),
      category: params.firstTask.category,
      starValue: params.firstTask.starValue,
      difficulty: 'Easy',
      ageGroupSuggestion: params.firstTask.ageGroupSuggestion,
      isActive: true,
      requiresPhoto: false,
      isMilestone: false,
      recurrenceType: 'none',
      createdByParentId: params.firebaseUid,
      createdAt: now,
    });
  }

  // 7. Starter child rewards
  for (const reward of params.childRewards) {
    if (reward.name.trim()) {
      const rewardRef = doc(collection(db, 'families', familyId, 'rewards'));
      batch.set(rewardRef, {
        familyAccountId: familyId,
        name: reward.name.trim(),
        starCost: reward.starCost,
        rewardType: 'Special',
        isActive: true,
        createdByParentId: params.firebaseUid,
        createdAt: now,
      });
    }
  }

  // 8. Starter parent rewards
  for (const reward of params.parentRewards) {
    if (reward.name.trim()) {
      const rewardRef = doc(collection(db, 'families', familyId, 'parentRewards'));
      batch.set(rewardRef, {
        familyAccountId: familyId,
        name: reward.name.trim(),
        starCost: reward.starCost,
        rewardType: 'Special',
        addedBy: 'parent',
        approvedByParent: true,
        isActive: true,
        createdAt: now,
      });
    }
  }

  await batch.commit();

  return {
    familyId,
    parentProfile: {
      id: params.firebaseUid,
      ...parentData,
    },
  };
}

export async function addChildProfile(
  familyId: string,
  childData: {
    nickname: string;
    avatarId: string;
    ageGroup: AgeGroup;
    pinHash: string;
  }
): Promise<string> {
  const childRef = doc(
    collection(db, 'families', familyId, 'childProfiles')
  );

  const isTeen = childData.ageGroup === '12-14' || childData.ageGroup === '15-17';

  const profileData = {
    familyAccountId: familyId,
    nickname: childData.nickname.trim(),
    avatarId: childData.avatarId,
    ageGroup: childData.ageGroup,
    pinHash: childData.pinHash,
    starBalance: 0,
    totalStarsEarned: 0,
    totalStarsRedeemed: 0,
    weeklyTargetStars: 20, // Default, parent can change
    monthlyTargetStars: 80,
    progressDisplayStyle: isTeen
      ? ('ProgressBar' as ProgressDisplayStyle)
      : ('FuelGauge' as ProgressDisplayStyle),
    fuelGaugeTheme: 'rocket',
    uiTheme: isTeen ? 'sleek' : 'playful',
    currentStreakWeeks: 0,
    consecutiveMissWeeks: 0,
    monthlyConsecutiveMisses: 0,
    streakThreshold: 4,
    streakBonusStars: 10,
    totalTasksCompleted: 0,
    categoryCounts: {},
    weeklyTaskCount: 0,
    requestsCompleted: 0,
    failedPinAttempts: 0,
    createdAt: Timestamp.now(),
  };

  await setDoc(childRef, profileData);

  return childRef.id;
}

export async function updateChildProgressDisplayStyle(
  familyId: string,
  childId: string,
  progressDisplayStyle: ProgressDisplayStyle
): Promise<void> {
  const ref = childProfileDocRef(familyId, childId);
  await updateDoc(ref, { progressDisplayStyle });
}

export async function updateChildFuelGaugeTheme(
  familyId: string,
  childId: string,
  fuelGaugeTheme: 'rocket' | 'potion' | 'treasure'
): Promise<void> {
  const ref = doc(db, 'families', familyId, 'childProfiles', childId);
  await updateDoc(ref, { fuelGaugeTheme });
}

export async function updateChildUiTheme(
  familyId: string,
  childId: string,
  uiTheme: 'playful' | 'sleek'
): Promise<void> {
  const ref = doc(db, 'families', familyId, 'childProfiles', childId);
  await updateDoc(ref, { uiTheme });
}

export async function setFamilyPauseMode(
  familyId: string,
  pausedUntil: Date | null,
  pauseReason?: string | null
): Promise<void> {
  const ref = doc(db, 'families', familyId);
  await updateDoc(ref, {
    pausedUntil: pausedUntil ? Timestamp.fromDate(pausedUntil) : null,
    pauseReason: pausedUntil ? (pauseReason ?? 'Family Vacation') : null,
  });
}

export async function createCoParentInvite(
  familyId: string
): Promise<{ code: string; familyName: string; expiresAt: string }> {
  const { auth, getFunctionsBaseUrl } = await import('./firebase');
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Not authenticated');

  const res = await fetch(`${getFunctionsBaseUrl()}/createFamilyInvite`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ familyId }),
  });

  const payload = (await res.json()) as {
    code?: string;
    familyName?: string;
    expiresAt?: string;
    error?: string;
  };
  if (!res.ok || !payload.code) {
    throw new Error(payload.error ?? 'Could not generate invite code');
  }
  return {
    code: payload.code,
    familyName: payload.familyName ?? 'Family',
    expiresAt: payload.expiresAt ?? '',
  };
}

export async function joinFamilyWithCode(
  code: string,
  displayName: string
): Promise<{ familyId: string; familyName: string; parentProfile: ParentUser }> {
  const { auth, getFunctionsBaseUrl } = await import('./firebase');
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Not authenticated');

  const res = await fetch(`${getFunctionsBaseUrl()}/joinFamilyWithInvite`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ code, displayName }),
  });

  const payload = (await res.json()) as {
    familyId?: string;
    familyName?: string;
    parentProfile?: ParentUser;
    error?: string;
  };
  if (!res.ok || !payload.familyId || !payload.parentProfile) {
    throw new Error(payload.error ?? 'Invalid invite code');
  }
  return {
    familyId: payload.familyId,
    familyName: payload.familyName ?? 'Family',
    parentProfile: payload.parentProfile,
  };
}

export async function updateChildTargets(
  familyId: string,
  childId: string,
  updates: {
    weeklyTargetStars?: number;
    monthlyTargetStars?: number;
    failedPinAttempts?: number;
    lockedUntil?: Timestamp | null;
  }
): Promise<void> {
  const ref = doc(db, 'families', familyId, 'childProfiles', childId);
  await updateDoc(ref, updates);
}

export async function getFamilySettings(
  familyId: string
): Promise<FamilySettings | null> {
  const snap = await getDoc(familySettingsDocRef(familyId));
  return snap.exists() ? snap.data() : null;
}

export async function updateFamilySettings(
  familyId: string,
  updates: Partial<Omit<FamilySettings, 'id'>>
): Promise<void> {
  const ref = doc(db, 'families', familyId, 'settings', 'config');
  await setDoc(ref, updates, { merge: true });
}
