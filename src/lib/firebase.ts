import { initializeApp, getApp, getApps, FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInAnonymously,
  User,
  Auth,
} from "firebase/auth";
import { getFirestore, setLogLevel, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";

function cleanEnv(value?: string): string {
  return (value || "").trim().replace(/^["']|["']$/g, "");
}

const firebaseConfig = {
  apiKey: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
  authDomain: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
  projectId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
  storageBucket: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
  appId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
  measurementId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID),
};

function hasValidFirebaseConfig(): boolean {
  return [
    firebaseConfig.apiKey,
    firebaseConfig.authDomain,
    firebaseConfig.projectId,
    firebaseConfig.storageBucket,
    firebaseConfig.messagingSenderId,
    firebaseConfig.appId,
  ].every((v) => typeof v === "string" && v.length > 0);
}

let firebaseApp: FirebaseApp | undefined;
let _auth: Auth | null = null;
let _db: Firestore | null = null;
let _storage: FirebaseStorage | null = null;
let _googleProvider: GoogleAuthProvider | null = null;

const firebaseReady = hasValidFirebaseConfig();

// Firebase must only be initialized in the browser and only once per page.
if (typeof window !== "undefined" && firebaseReady) {
  try {
    // Silence internal Firestore stream retry logs from triggering dev overlay
    try {
      setLogLevel("silent");
    } catch {
      // Ignore log-level errors
    }

    firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    _auth = getAuth(firebaseApp);
    try {
      _auth.useDeviceLanguage();
    } catch {
      // Ignore if unavailable in restricted browser contexts
    }

    _db = getFirestore(firebaseApp);
    _storage = getStorage(firebaseApp);
    _googleProvider = new GoogleAuthProvider();
    _googleProvider.setCustomParameters({ prompt: "select_account" });
  } catch (err) {
    console.error("[Firebase] Initialization failed:", err);
    firebaseApp = undefined;
    _auth = null;
    _db = null;
    _storage = null;
    _googleProvider = null;
  }
}

if (typeof window !== "undefined" && !firebaseReady) {
  console.error(
    "[Firebase] Configuration missing — check environment variables for NEXT_PUBLIC_FIREBASE_*"
  );
}

export const app = firebaseApp;
export const auth: Auth | null = _auth;
export const db: Firestore | null = _db;
export const storage: FirebaseStorage | null = _storage;
export const googleProvider: GoogleAuthProvider | null = _googleProvider;
export { firebaseReady };

export type { User };
export {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInAnonymously,
  GoogleAuthProvider,
};
