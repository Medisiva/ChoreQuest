// taskStore (Zustand)
// Opens onSnapshot listeners on active tasks and active/recent claims via typed converters.
// Components subscribe to Zustand only — never call Firestore directly.

import { create } from 'zustand';
import {
  query,
  where,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { tasksRef, taskClaimsRef } from '../services/firestore';
import type { Task, TaskClaim, Category, AgeGroup } from '../types';

interface TaskState {
  tasks: Task[];
  claims: TaskClaim[];
  loading: boolean;
  error: string | null;

  // Actions
  subscribeToTasks: (familyId: string) => Unsubscribe;
  getFilteredTasks: (category?: Category, ageGroup?: AgeGroup) => Task[];
  clearTasks: () => void;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  claims: [],
  loading: true,
  error: null,

  subscribeToTasks: (familyId: string) => {
    set({ loading: true, error: null });

    // Listener 1: Active tasks
    const tasksQuery = query(
      tasksRef(familyId),
      where('isActive', '==', true)
    );

    const unsubTasks = onSnapshot(
      tasksQuery,
      (snapshot) => {
        const tasks = snapshot.docs.map((d) => d.data());
        set({ tasks, loading: false, error: null });
      },
      (error) => {
        console.error('[taskStore] Tasks snapshot error:', error);
        set({ loading: false, error: 'Failed to load tasks.' });
      }
    );

    // Listener 2: Active and recently approved claims
    const claimsQuery = query(
      taskClaimsRef(familyId),
      where('status', 'in', ['claimed', 'submitted', 'approved'])
    );

    const unsubClaims = onSnapshot(
      claimsQuery,
      (snapshot) => {
        const claims = snapshot.docs.map((d) => d.data());
        set({ claims });
      },
      (error) => {
        console.error('[taskStore] Claims snapshot error:', error);
        set({ error: 'Failed to load task claims.' });
      }
    );

    return () => {
      unsubTasks();
      unsubClaims();
    };
  },

  getFilteredTasks: (category?: Category, ageGroup?: AgeGroup) => {
    let filtered = get().tasks;

    if (category) {
      filtered = filtered.filter((t) => t.category === category);
    }

    if (ageGroup) {
      filtered = filtered.filter((t) => t.ageGroupSuggestion === ageGroup);
    }

    return filtered;
  },

  clearTasks: () =>
    set({
      tasks: [],
      claims: [],
      loading: true,
      error: null,
    }),
}));
