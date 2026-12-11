// S1-04: Firebase initialization with emulator detection and React Native Auth persistence.
// In dev mode, connects to Auth/Firestore/Storage/Functions emulators.
// In prod, connects to real Firebase.
// Emulator connections MUST happen BEFORE any auth/firestore calls.

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps, getApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import {
  getAuth,
  initializeAuth,
  connectAuthEmulator,
  type Auth,
  type Persistence,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? 'demo-api-key',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? 'chorequest-prod.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? 'chorequest-prod',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? 'chorequest-prod.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '000000000000',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '1:000000000000:web:000000000000',
};

// Initialize Firebase app (singleton)
const isFirstInit = getApps().length === 0;
const app = isFirstInit ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth with AsyncStorage persistence on React Native when available
type ReactNativeAuthModule = typeof FirebaseAuth & {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
};

function createAuthInstance(): Auth {
  if (!isFirstInit) {
    return getAuth(app);
  }
  const rnAuth = FirebaseAuth as ReactNativeAuthModule;
  if (Platform.OS !== 'web' && typeof rnAuth.getReactNativePersistence === 'function') {
    try {
      return initializeAuth(app, {
        persistence: rnAuth.getReactNativePersistence(AsyncStorage),
      });
    } catch {
      return getAuth(app);
    }
  }
  return getAuth(app);
}

// Initialize Firestore with persistent cache on web (memory cache on RN)
function createFirestoreInstance(): Firestore {
  if (!isFirstInit) {
    return getFirestore(app);
  }
  if (Platform.OS === 'web') {
    try {
      return initializeFirestore(app, {
        localCache: persistentLocalCache(),
      });
    } catch {
      return getFirestore(app);
    }
  }
  return getFirestore(app);
}

const auth = createAuthInstance();
const db = createFirestoreInstance();
const storage = getStorage(app);
const functions = getFunctions(app);

// Connect to emulators only in local development (never when targeting staging/production)
const envMode = process.env.EXPO_PUBLIC_ENV;
const isDev =
  envMode === 'production' || envMode === 'staging'
    ? false
    : envMode === 'development' || __DEV__;
const emulatorHost =
  process.env.EXPO_PUBLIC_EMULATOR_HOST ??
  (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');

let emulatorsConnected = false;

function connectEmulators(): void {
  if (emulatorsConnected) return;

  if (isDev) {
    try {
      connectAuthEmulator(auth, `http://${emulatorHost}:9099`, {
        disableWarnings: true,
      });
      connectFirestoreEmulator(db, emulatorHost, 8080);
      connectStorageEmulator(storage, emulatorHost, 9199);
      connectFunctionsEmulator(functions, emulatorHost, 5001);
      console.log(`[Firebase] Connected to emulators at ${emulatorHost}`);
    } catch (error) {
      console.warn('[Firebase] Emulator connection failed:', error);
    }
  }

  emulatorsConnected = true;
}

// Connect emulators immediately at module init so auth listeners started on mount hit emulators
connectEmulators();

// Idempotent init hook called from _layout.tsx
export async function initializeFirebase(): Promise<void> {
  connectEmulators();
}

/**
 * Returns the base URL for HTTP Cloud Functions in dev (emulator) or production.
 */
export function getFunctionsBaseUrl(): string {
  const projectId = firebaseConfig.projectId || 'chorequest-prod';
  if (isDev) {
    return `http://${emulatorHost}:5001/${projectId}/us-central1`;
  }
  return (
    process.env.EXPO_PUBLIC_FUNCTIONS_BASE_URL ??
    `https://us-central1-${projectId}.cloudfunctions.net`
  );
}

export { app, auth, db, storage, functions, isDev };
