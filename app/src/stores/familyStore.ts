// S1-10: familyStore (Zustand)
// Subscribes to the family document, parentUsers, and childProfiles so new children,
// star balances, streaks, and parent stats stay live across all screens.

import { create } from 'zustand';
import {
  onSnapshot,
  getDocs,
  Unsubscribe,
} from 'firebase/firestore';
import {
  familyDocRef,
  parentUsersRef,
  childProfilesRef,
} from '../services/firestore';
import type { FamilyAccount, ChildProfile, ParentUser } from '../types';

interface FamilyState {
  family: FamilyAccount | null;
  parents: ParentUser[];
  children: ChildProfile[];
  parentProfile: ParentUser | null;
  loading: boolean;
  error: string | null;

  // Actions
  subscribeToFamily: (
    familyId: string,
    parentUid: string
  ) => Unsubscribe;
  refreshChildren: (familyId: string) => Promise<void>;
  clearFamily: () => void;
}

export const useFamilyStore = create<FamilyState>((set) => ({
  family: null,
  parents: [],
  children: [],
  parentProfile: null,
  loading: true,
  error: null,

  subscribeToFamily: (familyId, parentUid) => {
    set({ loading: true, error: null });

    const unsubFamily = onSnapshot(
      familyDocRef(familyId),
      (snapshot) => {
        if (!snapshot.exists()) {
          set({
            family: null,
            parents: [],
            children: [],
            parentProfile: null,
            loading: false,
            error: 'Family not found.',
          });
          return;
        }

        set({
          family: snapshot.data(),
          loading: false,
          error: null,
        });
      },
      (error) => {
        console.error('[familyStore] Family snapshot error:', error);
        set({ loading: false, error: 'Lost connection to family data.' });
      }
    );

    const unsubParents = onSnapshot(
      parentUsersRef(familyId),
      (snapshot) => {
        const parents = snapshot.docs.map((d) => d.data());
        const parentProfile =
          parents.find((p) => p.id === parentUid || p.firebaseUid === parentUid) ?? null;
        set({ parents, parentProfile });
      },
      (error) => {
        console.error('[familyStore] Parents snapshot error:', error);
      }
    );

    const unsubChildren = onSnapshot(
      childProfilesRef(familyId),
      (snapshot) => {
        const children = snapshot.docs.map((d) => d.data());
        set({ children });
      },
      (error) => {
        console.error('[familyStore] Children snapshot error:', error);
      }
    );

    return () => {
      unsubFamily();
      unsubParents();
      unsubChildren();
    };
  },

  refreshChildren: async (familyId) => {
    const snap = await getDocs(childProfilesRef(familyId));
    set({ children: snap.docs.map((d) => d.data()) });
  },

  clearFamily: () =>
    set({
      family: null,
      parents: [],
      children: [],
      parentProfile: null,
      loading: true,
      error: null,
    }),
}));
