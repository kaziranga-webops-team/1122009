"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import type { Database } from "firebase/database";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from "firebase/firestore";
import { getAuth, signInWithEmailAndPassword, signOut as firebaseSignOut, onAuthStateChanged, GoogleAuthProvider, type User } from "firebase/auth";

// ─────────────────────────────────────────────────────────────────────────────
// 🔥 FIREBASE CONFIGURATION
//
// Two Firebase projects are in play:
//
//  1. PRIMARY  — the event portal project (Auth + Cloud Firestore). Configured
//     entirely from NEXT_PUBLIC_FIREBASE_* in .env.local. There are deliberately
//     no hardcoded fallbacks: if the env is missing the app drops into mock mode
//     rather than silently talking to the wrong project.
//
//  2. LEGACY RTDB — the original kaziranga-now project, which still holds the
//     gallery "likes" Realtime Database. Overridable via NEXT_PUBLIC_LEGACY_RTDB_*.
//     If NEXT_PUBLIC_FIREBASE_DATABASE_URL is set on the primary project, the
//     primary app is used for RTDB instead and the legacy app is never created.
// ─────────────────────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// The project that owns the gallery likes Realtime Database.
const legacyRtdbConfig = {
  apiKey: process.env.NEXT_PUBLIC_LEGACY_RTDB_API_KEY || "AIzaSyBknQE-t_HokpziJW-4aqL-7mAUHvozZjM",
  authDomain: process.env.NEXT_PUBLIC_LEGACY_RTDB_AUTH_DOMAIN || "kaziranga-now.firebaseapp.com",
  databaseURL:
    process.env.NEXT_PUBLIC_LEGACY_RTDB_DATABASE_URL ||
    "https://kaziranga-now-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: process.env.NEXT_PUBLIC_LEGACY_RTDB_PROJECT_ID || "kaziranga-now",
  storageBucket: process.env.NEXT_PUBLIC_LEGACY_RTDB_STORAGE_BUCKET || "kaziranga-now.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_LEGACY_RTDB_MESSAGING_SENDER_ID || "27284521482",
  appId: process.env.NEXT_PUBLIC_LEGACY_RTDB_APP_ID || "1:27284521482:web:f48e16d333dddb347c55f3",
};

const PLACEHOLDER_KEYS = ["YOUR_API_KEY", "[GCP_API_KEY]", "demo-api-key", "your_firebase_api_key"];

// Only initialize if we have a real config, otherwise we'll run in "fallback/mock" mode
const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.appId &&
  !PLACEHOLDER_KEYS.includes(firebaseConfig.apiKey)
);

export const isMockMode =
  process.env.NEXT_PUBLIC_USE_MOCK_FIREBASE === "true" ||
  (process.env.NEXT_PUBLIC_USE_MOCK_FIREBASE !== "false" && !isFirebaseConfigured);

if (!isFirebaseConfigured && process.env.NODE_ENV !== "production") {
  console.warn(
    "[Firebase] Client SDK configuration is missing or incomplete (apiKey, projectId, or appId missing).",
    {
      hasApiKey: Boolean(firebaseConfig.apiKey),
      hasProjectId: Boolean(firebaseConfig.projectId),
      hasAppId: Boolean(firebaseConfig.appId),
    }
  );
}

const LEGACY_RTDB_APP_NAME = "kaziranga-legacy-rtdb";

function getOrInitApp(name: string, config: Record<string, unknown>): FirebaseApp {
  const existing = getApps().find((a) => a.name === name);
  if (existing) return existing;
  return name === "[DEFAULT]" ? initializeApp(config) : initializeApp(config, name);
}

export const app = isFirebaseConfigured ? getOrInitApp("[DEFAULT]", firebaseConfig) : undefined;

export const auth = app ? getAuth(app) : (null as unknown as ReturnType<typeof getAuth>);
/**
 * In the browser Firestore keeps a copy of what it has read on the device
 * (IndexedDB, shared by open tabs), so a returning member's profile and live
 * lists show at once from that copy and then update from the server. Reads
 * that ask the server (getDocs) still get fresh data. On the server, or if
 * the browser refuses storage, it is the plain in-memory client.
 */
function makeDb(a: FirebaseApp): Firestore {
  if (typeof window === "undefined") return getFirestore(a);
  try {
    return initializeFirestore(a, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch {
    // Already set up (a hot reload) or storage unavailable.
    return getFirestore(a);
  }
}

export const db = app ? makeDb(app) : (null as unknown as Firestore);
export const googleProvider = new GoogleAuthProvider();
// `hd: '*'` hides consumer @gmail.com accounts in Google's account picker while
// keeping all Workspace domains (@ds.study.iitm.ac.in, @es.study.iitm.ac.in, etc.)
// visible, and `prompt: 'select_account'` lets a user pick another account easily.
// Google OAuth `hd` is only a UI hint and accepts a single domain or `*` (not
// multiple subdomains), so AuthContext and Firestore rules strictly enforce
// `study.iitm.ac.in` right after sign-in.
googleProvider.setCustomParameters({
  hd: '*',
  prompt: 'select_account',
});

// Gallery likes RTDB. Prefer the primary project when it declares a databaseURL,
// otherwise fall back to the legacy kaziranga-now project that holds the data.
// Loaded on first use: this module is imported by every page (auth), and the
// Realtime Database SDK is heavy, so it stays out of the bundle until asked for.
let databasePromise: Promise<Database | null> | null = null;
export function getLikesDatabase(): Promise<Database | null> {
  databasePromise ??= import("firebase/database")
    .then(({ getDatabase }) => {
      if (app && firebaseConfig.databaseURL) return getDatabase(app);
      if (!legacyRtdbConfig.databaseURL) return null;
      return getDatabase(getOrInitApp(LEGACY_RTDB_APP_NAME, legacyRtdbConfig));
    })
    .catch((error) => {
      console.error("Failed to initialize Realtime Database:", error);
      return null;
    });
  return databasePromise;
}

export { signInWithEmailAndPassword, firebaseSignOut, onAuthStateChanged, GoogleAuthProvider, type User };

/**
 * Deterministically generates a safe Firebase key from an image row
 */
export function generateImageId(student: string, timestamp: string): string {
  // Remove invalid firebase key characters: . # $ [ ] / as well as colons and commas
  const raw = `${student}_${timestamp}`;
  return raw.replace(/[.#$\[\]\/\\:,]/g, "_").replace(/\s+/g, "_");
}

/**
 * Returns the current month string for monthly top picks tracking
 */
export function getCurrentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
