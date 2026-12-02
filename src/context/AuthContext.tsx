"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { auth, db, getRedirectResult } from "@/lib/firebase";
import { UserRole, AppRoleMode, FirestoreUser, WorkerDoc } from "@/types/firestore";
import {
  getUserProfile,
  getUserRole,
  extractUserRoles,
  unlockRoleForUser,
  setActiveModeInFirestore,
  resolveUserAccessState,
  getFriendlyAuthError,
  GOOGLE_PENDING_MODE_KEY,
  GOOGLE_PENDING_REDIRECT_KEY,
} from "@/services/authService";
import { getWorkerById } from "@/services/firestoreService";

const ACTIVE_MODE_STORAGE_PREFIX = "kaamigo_active_mode_";

export function normalizeUserRole(rawRole?: string | null): UserRole | null {
  const clean = (rawRole || "").toLowerCase().trim();
  if (clean === "worker") return "worker";
  if (clean === "customer") return "customer";
  if (clean === "admin") return "admin";
  return null;
}

export function normalizeAppMode(rawMode?: string | null): AppRoleMode | null {
  const clean = (rawMode || "").toLowerCase().trim();
  if (clean === "worker") return "worker";
  if (clean === "customer") return "customer";
  return null;
}

export function isWorkerRole(rawRole?: string | null): boolean {
  return (rawRole || "").toLowerCase().trim() === "worker";
}

function readStoredMode(uid: string): AppRoleMode | null {
  if (typeof window === "undefined" || !uid) return null;
  try {
    return normalizeAppMode(localStorage.getItem(`${ACTIVE_MODE_STORAGE_PREFIX}${uid}`));
  } catch {
    return null;
  }
}

function writeStoredMode(uid: string, mode: AppRoleMode) {
  if (typeof window === "undefined" || !uid) return;
  try {
    localStorage.setItem(`${ACTIVE_MODE_STORAGE_PREFIX}${uid}`, mode);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export interface SwitchModeResult {
  success: boolean;
  unlockedNewRole?: boolean;
  destination?: string;
  error?: string | null;
}

export interface AuthContextType {
  user: User | null;
  profile: FirestoreUser | null;
  userProfile: FirestoreUser | null;
  workerProfile: WorkerDoc | null;
  role: UserRole | null;
  roles: AppRoleMode[];
  activeMode: AppRoleMode;
  hasCustomerProfile: boolean;
  hasWorkerProfile: boolean;
  isWorker: boolean;
  loading: boolean;
  error: string | null;
  switchMode: (
    targetMode: AppRoleMode,
    options?: { redirect?: boolean; category?: string }
  ) => Promise<SwitchModeResult>;
  refreshRole: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  userProfile: null,
  workerProfile: null,
  role: null,
  roles: [],
  activeMode: "customer",
  hasCustomerProfile: false,
  hasWorkerProfile: false,
  isWorker: false,
  loading: true,
  error: null,
  switchMode: async () => ({ success: false, error: "Not initialized" }),
  refreshRole: async () => { },
  refreshProfile: async () => { },
  refreshUserProfile: async () => { },
});

export const useAuthContext = () => useContext(AuthContext);

function mergeWorkerIntoUserProfile(
  uid: string,
  userData: FirestoreUser | null,
  workerData: WorkerDoc | null,
  resolvedRole: UserRole | null,
  resolvedRoles: AppRoleMode[],
  resolvedActiveMode: AppRoleMode,
  hasCustomerProfile: boolean,
  hasWorkerProfile: boolean,
  firebaseUser?: User | null
): FirestoreUser | null {
  if (!userData && !workerData && !resolvedRole) return null;

  const baseDate = new Date();
  const resolvedCategory =
    userData?.category ||
    userData?.workerProfile?.category ||
    workerData?.categorySlug ||
    workerData?.category ||
    workerData?.professionalInfo?.category ||
    workerData?.professionalInfo?.profession ||
    "";

  const resolvedOnline =
    typeof userData?.isOnline === "boolean"
      ? userData.isOnline
      : typeof userData?.workerProfile?.isOnline === "boolean"
        ? userData.workerProfile.isOnline
        : typeof workerData?.isOnline === "boolean"
          ? workerData.isOnline
          : typeof workerData?.isAvailable === "boolean"
            ? workerData.isAvailable
            : true;

  const resolvedCity =
    userData?.city ||
    userData?.workerProfile?.city ||
    userData?.customerProfile?.city ||
    workerData?.serviceArea?.city ||
    "Mathura";

  const resolvedPhone =
    userData?.phone ||
    userData?.customerProfile?.phone ||
    workerData?.phone ||
    workerData?.personalInfo?.phone ||
    firebaseUser?.phoneNumber ||
    "";

  const resolvedName =
    userData?.name ||
    userData?.customerProfile?.name ||
    workerData?.name ||
    workerData?.personalInfo?.fullName ||
    firebaseUser?.displayName ||
    "User";

  return {
    uid,
    email: userData?.email || workerData?.email || firebaseUser?.email || "",
    name: resolvedName,
    phone: resolvedPhone,
    role: resolvedRole || normalizeUserRole(userData?.role) || resolvedActiveMode,
    roles: resolvedRoles,
    activeMode: resolvedActiveMode,
    hasCustomerProfile,
    hasWorkerProfile,
    customerProfile: userData?.customerProfile || {
      name: resolvedName,
      email: userData?.email || firebaseUser?.email || "",
      phone: resolvedPhone,
      city: resolvedCity,
    },
    workerProfile: userData?.workerProfile || {
      category: resolvedCategory,
      isOnline: resolvedOnline,
      experience: workerData?.professionalInfo?.experience ?? 0,
      city: resolvedCity,
      rating: workerData?.rating ?? 4.9,
    },
    photoURL: userData?.photoURL || workerData?.photoURL || firebaseUser?.photoURL || undefined,
    city: resolvedCity,
    category: resolvedCategory,
    isOnline: resolvedOnline,
    freeBookingsUsed: userData?.freeBookingsUsed ?? 0,
    createdAt: userData?.createdAt || baseDate,
    updatedAt: userData?.updatedAt || baseDate,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [rawUserDoc, setRawUserDoc] = useState<FirestoreUser | null>(null);
  const [workerProfile, setWorkerProfile] = useState<WorkerDoc | null>(null);
  const [hasCustomerDoc, setHasCustomerDoc] = useState<boolean>(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [localActiveMode, setLocalActiveMode] = useState<AppRoleMode | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(auth));
  const [error, setError] = useState<string | null>(null);

  const fetchProfileAndRole = useCallback(async (uid: string) => {
    try {
      const [userProfile, userRole, workerRes, custSnap] = await Promise.all([
        getUserProfile(uid),
        getUserRole(uid),
        getWorkerById(uid),
        db ? getDoc(doc(db, "customers", uid)).catch(() => null) : Promise.resolve(null),
      ]);
      const normalized =
        normalizeUserRole(userRole || userProfile?.role) || (workerRes.worker ? "worker" : null);
      setRawUserDoc(userProfile);
      setWorkerProfile(workerRes.worker);
      setHasCustomerDoc(Boolean(custSnap && custSnap.exists()));
      setRole(normalized);
      const docMode = normalizeAppMode(userProfile?.activeMode);
      const storedMode = readStoredMode(uid);
      if (docMode) {
        setLocalActiveMode(docMode);
        writeStoredMode(uid, docMode);
      } else if (storedMode) {
        setLocalActiveMode(storedMode);
      }
    } catch (err) {
      console.error("[AuthProvider] Error fetching profile/role:", err);
      setError("Failed to fetch user data.");
    }
  }, []);

  const redirectHandledRef = useRef(false);

  // Handle Google signInWithRedirect result once cleanly on mount (mobile WebViews / blocked popups)
  useEffect(() => {
    if (!auth || redirectHandledRef.current) return;
    redirectHandledRef.current = true;

    getRedirectResult(auth)
      .then(async (result) => {
        if (!result?.user) return;
        const gUser = result.user;

        let pendingMode: AppRoleMode | null = null;
        let pendingRedirect = "";
        try {
          const rawMode =
            sessionStorage.getItem(GOOGLE_PENDING_MODE_KEY) ||
            localStorage.getItem(GOOGLE_PENDING_MODE_KEY);
          pendingMode = normalizeAppMode(rawMode);
          pendingRedirect = sessionStorage.getItem(GOOGLE_PENDING_REDIRECT_KEY) || "";
          sessionStorage.removeItem(GOOGLE_PENDING_MODE_KEY);
          sessionStorage.removeItem(GOOGLE_PENDING_REDIRECT_KEY);
          localStorage.removeItem(GOOGLE_PENDING_MODE_KEY);
        } catch {
          // Ignore storage errors
        }

        if (pendingMode) {
          await unlockRoleForUser(gUser.uid, pendingMode, {
            name: gUser.displayName || "",
            email: gUser.email || "",
            phone: gUser.phoneNumber || "",
            category: pendingMode === "worker" ? "electrician" : undefined,
          });
          writeStoredMode(gUser.uid, pendingMode);
          setLocalActiveMode(pendingMode);
          await fetchProfileAndRole(gUser.uid);
          router.replace(
            pendingMode === "worker"
              ? "/worker-dashboard"
              : pendingRedirect && pendingRedirect.startsWith("/")
                ? pendingRedirect
                : "/"
          );
          return;
        }

        const access = await resolveUserAccessState(gUser.uid);
        if (access.activeMode) {
          writeStoredMode(gUser.uid, access.activeMode);
          setLocalActiveMode(access.activeMode);
        }
        await fetchProfileAndRole(gUser.uid);

        if (access.rawRole === "admin") {
          router.replace("/admin");
        } else if (access.activeMode === "worker") {
          router.replace("/worker-dashboard");
        } else if (access.activeMode === "customer") {
          router.replace(
            pendingRedirect && pendingRedirect.startsWith("/")
              ? pendingRedirect
              : "/customer-dashboard"
          );
        } else {
          router.replace("/role-select");
        }
      })
      .catch((err: unknown) => {
        const authErr = err as { code?: string; message?: string };
        setError(
          getFriendlyAuthError({
            code: authErr.code || "",
            message: authErr.message || "",
          })
        );
      });
  }, [fetchProfileAndRole, router]);

  const refreshRole = useCallback(async () => {
    if (!auth) return;
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setRole(null);
      setRawUserDoc(null);
      setWorkerProfile(null);
      setHasCustomerDoc(false);
      setLocalActiveMode(null);
      return;
    }
    await fetchProfileAndRole(currentUser.uid);
  }, [fetchProfileAndRole]);

  const refreshProfile = useCallback(async () => {
    await refreshRole();
  }, [refreshRole]);

  useEffect(() => {
    if (!auth) {
      console.error("[AuthProvider] Firebase auth is not initialized — auth is null");
      return;
    }

    let unsubUserDoc: (() => void) | null = null;
    let unsubWorkerDoc: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }
      if (unsubWorkerDoc) {
        unsubWorkerDoc();
        unsubWorkerDoc = null;
      }

      if (firebaseUser) {
        const initialStoredMode = readStoredMode(firebaseUser.uid);
        if (initialStoredMode) {
          setLocalActiveMode(initialStoredMode);
        }

        if (!db) {
          setLoading(false);
          return;
        }

        const firestoreDb = db;
        setLoading(true);

        getDoc(doc(firestoreDb, "customers", firebaseUser.uid))
          .then((cSnap) => setHasCustomerDoc(cSnap.exists()))
          .catch(() => setHasCustomerDoc(false));

        try {
          // Real-time listener on `users/{uid}`
          const userRef = doc(firestoreDb, "users", firebaseUser.uid);
          unsubUserDoc = onSnapshot(
            userRef,
            async (snapshot) => {
              if (snapshot.exists()) {
                const data = snapshot.data() as FirestoreUser;
                const normalized = normalizeUserRole(data.role);
                setRawUserDoc(data);

                const fsMode = normalizeAppMode(data.activeMode);
                if (fsMode) {
                  setLocalActiveMode(fsMode);
                  writeStoredMode(firebaseUser.uid, fsMode);
                }

                if (normalized) {
                  setRole(normalized);
                } else {
                  const fallbackRole = await getUserRole(firebaseUser.uid);
                  setRole(normalizeUserRole(fallbackRole));
                }
              } else {
                const fallbackRole = await getUserRole(firebaseUser.uid);
                setRole(normalizeUserRole(fallbackRole));
                setRawUserDoc(null);
              }
              setLoading(false);
            },
            async () => {
              await fetchProfileAndRole(firebaseUser.uid);
              setLoading(false);
            }
          );

          // Real-time listener on `workers/{uid}` so category, isOnline, city, phone stay synced
          const workerRef = doc(firestoreDb, "workers", firebaseUser.uid);
          unsubWorkerDoc = onSnapshot(
            workerRef,
            (wSnap) => {
              if (wSnap.exists()) {
                const wData = wSnap.data() as WorkerDoc;
                setWorkerProfile(wData);
                setRole((prevRole) => prevRole || normalizeUserRole(wData.role) || "worker");
              } else {
                setWorkerProfile(null);
              }
            },
            () => {
              // Ignore permission error if not a worker
            }
          );
        } catch {
          await fetchProfileAndRole(firebaseUser.uid);
          setLoading(false);
        }
      } else {
        setRawUserDoc(null);
        setWorkerProfile(null);
        setHasCustomerDoc(false);
        setRole(null);
        setLocalActiveMode(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubUserDoc) unsubUserDoc();
      if (unsubWorkerDoc) unsubWorkerDoc();
    };
  }, [fetchProfileAndRole]);

  const derivedRoles: AppRoleMode[] = extractUserRoles(
    rawUserDoc,
    hasCustomerDoc,
    Boolean(workerProfile)
  );
  if (derivedRoles.length === 0) {
    const fallbackPrimary = normalizeUserRole(role || rawUserDoc?.role);
    if (fallbackPrimary === "worker") derivedRoles.push("worker");
    else if (fallbackPrimary === "customer") derivedRoles.push("customer");
  }

  const hasCustomerProfile = Boolean(
    rawUserDoc?.hasCustomerProfile || hasCustomerDoc || derivedRoles.includes("customer")
  );
  const hasWorkerProfile = Boolean(
    rawUserDoc?.hasWorkerProfile || workerProfile || derivedRoles.includes("worker")
  );

  const effectiveRole =
    normalizeUserRole(role) ||
    normalizeUserRole(rawUserDoc?.role) ||
    (workerProfile ? normalizeUserRole(workerProfile.role) || "worker" : null);

  // Determine active mode with backward-compatible single-role fallback
  const firestoreActiveMode = normalizeAppMode(rawUserDoc?.activeMode);
  const resolvedActiveMode: AppRoleMode =
    effectiveRole === "admin"
      ? "customer"
      : localActiveMode && derivedRoles.includes(localActiveMode)
        ? localActiveMode
        : firestoreActiveMode ||
        (effectiveRole === "worker" && !hasCustomerProfile ? "worker" : "customer");

  const isWorker = Boolean(
    user && effectiveRole !== "admin" && resolvedActiveMode === "worker"
  );

  const mergedProfile = user
    ? mergeWorkerIntoUserProfile(
      user.uid,
      rawUserDoc,
      workerProfile,
      effectiveRole,
      derivedRoles,
      resolvedActiveMode,
      hasCustomerProfile,
      hasWorkerProfile,
      user
    )
    : null;

  const switchMode = useCallback(
    async (
      targetMode: AppRoleMode,
      options?: { redirect?: boolean; category?: string }
    ): Promise<SwitchModeResult> => {
      if (!user) {
        router.push("/login");
        return { success: false, error: "Please log in first." };
      }

      const alreadyUnlocked = derivedRoles.includes(targetMode);
      const destination = targetMode === "worker" ? "/worker-dashboard" : "/";

      // Optimistically persist chosen mode in localStorage and state immediately
      writeStoredMode(user.uid, targetMode);
      setLocalActiveMode(targetMode);

      if (alreadyUnlocked) {
        const { error: switchErr } = await setActiveModeInFirestore(user.uid, targetMode);
        if (switchErr) {
          return { success: false, error: switchErr.message };
        }
        if (options?.redirect !== false) {
          router.push(destination);
        }
        return { success: true, unlockedNewRole: false, destination, error: null };
      }

      const { error: unlockErr } = await unlockRoleForUser(user.uid, targetMode, {
        name: mergedProfile?.name || user.displayName || "",
        email: mergedProfile?.email || user.email || "",
        phone: mergedProfile?.phone || user.phoneNumber || "",
        city: mergedProfile?.city || "Mathura",
        category: options?.category,
      });

      if (unlockErr) {
        return { success: false, error: unlockErr.message };
      }

      await fetchProfileAndRole(user.uid);

      if (options?.redirect !== false) {
        router.push(destination);
      }

      return { success: true, unlockedNewRole: true, destination, error: null };
    },
    [user, derivedRoles, mergedProfile, router, fetchProfileAndRole]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile: mergedProfile,
        userProfile: mergedProfile,
        workerProfile,
        role: effectiveRole,
        roles: derivedRoles,
        activeMode: resolvedActiveMode,
        hasCustomerProfile,
        hasWorkerProfile,
        isWorker,
        loading,
        error,
        switchMode,
        refreshRole,
        refreshProfile,
        refreshUserProfile: refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
