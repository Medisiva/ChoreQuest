// Task service layer — all Firestore reads/writes for tasks, claims, and task library.
// Uses typed refs from services/firestore.ts. Never called from components directly.

import {
  doc,
  collection,
  writeBatch,
  runTransaction,
  Timestamp,
  getDocs,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { taskDocRef, taskClaimDocRef, taskLibraryRef } from './firestore';
import type {
  Task,
  TaskClaim,
  ClaimStatus,
  Category,
  Difficulty,
  AgeGroup,
  RecurrenceType,
  TaskLibraryItem,
} from '../types';

// ── Types ────────────────────────────────────────────────────────────────────

export interface CreateTaskData {
  title: string;
  description?: string;
  category: Category;
  starValue: number;
  difficulty: Difficulty;
  ageGroupSuggestion: AgeGroup;
  requiresPhoto: boolean;
  autoApprove?: boolean;
  isMilestone: boolean;
  milestoneSteps?: number;
  starsPerStep?: number;
  milestoneBonus?: number;
  recurrenceType: RecurrenceType;
  recurrenceDays?: number[];
  deadline?: Timestamp;
  createdByParentId: string;
}

// ── Task Library ─────────────────────────────────────────────────────────────

export async function fetchTaskLibrary(): Promise<TaskLibraryItem[]> {
  const snap = await getDocs(taskLibraryRef());
  return snap.docs.map((d) => d.data());
}

// ── Task CRUD ────────────────────────────────────────────────────────────────

/**
 * Creates a task in families/{familyId}/tasks using a WriteBatch.
 * Omits undefined optional fields so Firestore never rejects the write.
 * Returns the generated task ID.
 */
export async function createTask(
  familyId: string,
  taskData: CreateTaskData
): Promise<string> {
  const batch = writeBatch(db);

  const newTaskRef = doc(collection(db, 'families', familyId, 'tasks'));
  const taskId = newTaskRef.id;

  const data: Record<string, unknown> = {
    familyAccountId: familyId,
    title: taskData.title,
    category: taskData.category,
    starValue: taskData.starValue,
    difficulty: taskData.difficulty,
    ageGroupSuggestion: taskData.ageGroupSuggestion,
    requiresPhoto: taskData.requiresPhoto,
    autoApprove: Boolean(taskData.autoApprove && !taskData.requiresPhoto),
    isMilestone: taskData.isMilestone,
    recurrenceType: taskData.recurrenceType,
    createdByParentId: taskData.createdByParentId,
    isActive: true,
    activeClaimId: null,
    createdAt: Timestamp.now(),
  };

  if (taskData.description !== undefined && taskData.description !== '') {
    data.description = taskData.description;
  }
  if (taskData.isMilestone) {
    if (taskData.milestoneSteps !== undefined) data.milestoneSteps = taskData.milestoneSteps;
    if (taskData.starsPerStep !== undefined) data.starsPerStep = taskData.starsPerStep;
    if (taskData.milestoneBonus !== undefined) data.milestoneBonus = taskData.milestoneBonus;
  }
  if (taskData.recurrenceDays !== undefined) {
    data.recurrenceDays = taskData.recurrenceDays;
  }
  if (taskData.deadline !== undefined) {
    data.deadline = taskData.deadline;
  }

  batch.set(newTaskRef, data);
  await batch.commit();

  return taskId;
}

/**
 * Partial update on a task document.
 */
export async function updateTask(
  familyId: string,
  taskId: string,
  updates: Partial<Omit<Task, 'id' | 'familyAccountId' | 'createdAt' | 'createdByParentId'>>
): Promise<void> {
  const ref = taskDocRef(familyId, taskId);
  await updateDoc(ref, updates);
}

/**
 * Soft delete: sets isActive=false so it disappears from active queries
 * but historical claims still reference it.
 */
export async function deleteTask(
  familyId: string,
  taskId: string
): Promise<void> {
  const ref = taskDocRef(familyId, taskId);
  await updateDoc(ref, { isActive: false });
}

// ── Task Claims ──────────────────────────────────────────────────────────────

/**
 * Claims a task for a child atomically via runTransaction().
 * Uses the task document's `activeClaimId` pointer inside the transaction so two
 * concurrent claims on the same task cannot both succeed.
 * Throws { code: 'ALREADY_CLAIMED' } if the task already has an active claim.
 */
export async function claimTask(
  familyId: string,
  taskId: string,
  childProfileId: string
): Promise<string> {
  const taskRef = taskDocRef(familyId, taskId);

  const claimId = await runTransaction(db, async (transaction) => {
    const taskSnap = await transaction.get(taskRef);
    if (!taskSnap.exists() || !taskSnap.data().isActive) {
      throw new Error('Task is no longer available');
    }

    const existingClaimId = taskSnap.data().activeClaimId;
    if (existingClaimId) {
      const existingClaimRef = taskClaimDocRef(familyId, existingClaimId);
      const existingClaimSnap = await transaction.get(existingClaimRef);
      if (existingClaimSnap.exists()) {
        const status = existingClaimSnap.data().status;
        if (status === 'claimed' || status === 'submitted') {
          throw { code: 'ALREADY_CLAIMED' };
        }
      }
    }

    const newClaimRef = doc(collection(db, 'families', familyId, 'taskClaims'));
    const claimData: Omit<TaskClaim, 'id'> = {
      familyAccountId: familyId,
      taskId,
      childProfileId,
      status: 'claimed',
      claimedAt: Timestamp.now(),
    };

    transaction.set(newClaimRef, claimData);
    transaction.update(taskRef, { activeClaimId: newClaimRef.id });

    return newClaimRef.id;
  });

  return claimId;
}

/**
 * Releases a claim so another child can pick up the task.
 */
export async function releaseTask(
  familyId: string,
  claimId: string,
  taskId?: string
): Promise<void> {
  const claimRef = taskClaimDocRef(familyId, claimId);

  await runTransaction(db, async (transaction) => {
    const claimSnap = await transaction.get(claimRef);
    if (!claimSnap.exists()) return;

    const resolvedTaskId = taskId ?? claimSnap.data().taskId;
    transaction.update(claimRef, { status: 'released' as ClaimStatus });

    if (resolvedTaskId) {
      const taskRef = taskDocRef(familyId, resolvedTaskId);
      const taskSnap = await transaction.get(taskRef);
      if (taskSnap.exists() && taskSnap.data().activeClaimId === claimId) {
        transaction.update(taskRef, { activeClaimId: null });
      }
    }
  });
}

/**
 * Marks a claimed task as submitted for parent review, or immediately approved
 * if the task has `autoApprove` enabled (triggering onTaskClaimApproved instantly).
 */
export async function submitTaskCompletion(
  familyId: string,
  claimId: string,
  photoProofUrl?: string,
  options?: { autoApprove?: boolean; taskId?: string }
): Promise<'approved' | 'submitted'> {
  const ref = taskClaimDocRef(familyId, claimId);
  const now = Timestamp.now();

  if (options?.autoApprove && !photoProofUrl) {
    const batch = writeBatch(db);
    batch.update(ref, {
      status: 'approved' as ClaimStatus,
      submittedAt: now,
      approvedAt: now,
    });
    if (options.taskId) {
      batch.update(taskDocRef(familyId, options.taskId), {
        activeClaimId: null,
      });
    }
    await batch.commit();
    return 'approved';
  }

  const updates: Record<string, unknown> = {
    status: 'submitted' as ClaimStatus,
    submittedAt: now,
  };

  if (photoProofUrl) {
    updates.photoProofUrl = photoProofUrl;
  }

  await updateDoc(ref, updates);
  return 'submitted';
}

/**
 * Approves a submitted task claim.
 * Updating status to 'approved' triggers the onTaskClaimApproved Cloud Function,
 * which credits stars and updates leaderboard/badges.
 */
export async function approveTaskClaim(
  familyId: string,
  claimId: string,
  taskId: string
): Promise<void> {
  const batch = writeBatch(db);
  const claimRef = taskClaimDocRef(familyId, claimId);
  const taskRef = taskDocRef(familyId, taskId);

  batch.update(claimRef, {
    status: 'approved' as ClaimStatus,
    approvedAt: Timestamp.now(),
  });
  batch.update(taskRef, {
    activeClaimId: null,
  });

  await batch.commit();
}

/**
 * Rejects a submitted task claim with a reason and returns the task to the pool.
 */
export async function rejectTaskClaim(
  familyId: string,
  claimId: string,
  taskId: string,
  reason: string
): Promise<void> {
  if (!reason.trim()) {
    throw new Error('Rejection reason is required');
  }

  const batch = writeBatch(db);
  const claimRef = taskClaimDocRef(familyId, claimId);
  const taskRef = taskDocRef(familyId, taskId);

  batch.update(claimRef, {
    status: 'rejected' as ClaimStatus,
    rejectedAt: Timestamp.now(),
    rejectionReason: reason.trim(),
  });
  batch.update(taskRef, {
    activeClaimId: null,
  });

  await batch.commit();
}

/**
 * Approves multiple submitted task claims in a single WriteBatch.
 */
export async function batchApproveTaskClaims(
  familyId: string,
  claims: Pick<TaskClaim, 'id' | 'taskId'>[]
): Promise<void> {
  if (claims.length === 0) return;

  const batch = writeBatch(db);
  const now = Timestamp.now();

  for (const claim of claims) {
    batch.update(taskClaimDocRef(familyId, claim.id), {
      status: 'approved' as ClaimStatus,
      approvedAt: now,
    });
    batch.update(taskDocRef(familyId, claim.taskId), {
      activeClaimId: null,
    });
  }

  await batch.commit();
}
