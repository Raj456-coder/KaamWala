import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  User,
  UserCredential,
} from "firebase/auth";
import {
  doc,
  getDoc,
  updateDoc,
  runTransaction,
  setDoc,
  increment,
  arrayUnion,
} from "firebase/firestore";
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  signInWithRedirect,
} from "@/lib/firebase";
import {
  UserRole,
  AppRoleMode,
  FirestoreUser,
  CustomerDoc,
  WorkerDoc,
} from "@/types/firestore";
import { sanitizeForFirestore } from "@/lib/utils";

export const GOOGLE_PENDING_MODE_KEY = "kaamigo_pending_google_mode";
export const GOOGLE_PENDING_REDIRECT_KEY = "kaamigo_pending_google_redirect";

/**
 * Derives normalized Customer/Worker dual roles from a `users/{uid}` document
 * with backwards compatibility for legacy single-role documents.
 */
export function extractUserRoles(
  userData?: Partial<FirestoreUser> | null,
  hasCustomerDoc?: boolean,
  hasWorkerDoc?: boolean
): AppRoleMode[] {
  const set = new Set<AppRoleMode>();
  if (Array.isArray(userData?.roles)) {
    for (const r of userData.roles) {
      const clean = String(r).toLowerCase().trim();
      if (clean === "customer" || clean === "worker") {
        set.add(clean);
      }
    }
  }
  const primary = (userData?.role || "").toLowerCase().trim();
  if (primary === "customer" || primary === "worker") {
    set.add(primary);
  }
  if (userData?.hasCustomerProfile || hasCustomerDoc) {
    set.add("customer");
  }
  if (userData?.hasWorkerProfile || hasWorkerDoc) {
    set.add("worker");
  }
  return Array.from(set);
}

export interface AuthError {
  code: string;
  message: string;
}

export const getFriendlyAuthError = (error: { code: string; message: string }): string => {
  const activeHost =
    typeof window !== "undefined" && window.location?.hostname
      ? window.location.hostname
      : "your current domain";

  switch (error.code) {
    case "auth/unauthorized-domain":
      return `Unauthorized domain "${activeHost}". Please add "${activeHost}" under Firebase Console → Authentication → Settings → Authorized domains.`;
    case "auth/billing-not-enabled":
      return "Real SMS OTP requires a Firebase Blaze plan. For instant testing, add your phone number + test OTP under Firebase Console → Authentication → Sign-in method → Phone → 'Phone numbers for testing'.";
    case "auth/operation-not-allowed":
      return "Phone OTP is not enabled yet in Firebase Console (Authentication → Sign-in method → Phone). Please enable it or use Google / Email login.";
    case "auth/invalid-phone-number":
      return "Invalid mobile number. Enter a valid 10-digit Indian mobile number (e.g. 9876543210).";
    case "auth/invalid-verification-code":
    case "auth/code-expired":
      return "Invalid or expired 6-digit OTP code. Please double-check and try again.";
    case "auth/popup-blocked":
      return "Browser blocked the login popup. Redirecting cleanly to Google Sign-In...";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in popup was closed before finishing. Please try again.";
    case "auth/email-already-in-use":
      return "This email is already registered. Please login instead.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Password should be at least 6 characters.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Invalid email or password. Please try again.";
    case "auth/user-disabled":
      return "Your account has been disabled. Please contact support.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a minute before trying again.";
    case "auth/missing-android-credential":
    case "auth/missing-ios-credential":
      return "Configuration error. Please contact support.";
    case "auth/network-request-failed":
      return "Network error. Please check your internet connection and try again.";
    default:
      return error.message || "An unexpected error occurred. Please try again.";
  }
};

/**
 * Normalizes Indian numbers cleanly into strict E.164 format (e.g. `9876543210` -> `+919876543210`).
 */
export function normalizeIndianPhone(rawPhone: string): string {
  const trimmed = (rawPhone || "").trim();
  if (!trimmed) return "";

  const hadPlus = trimmed.startsWith("+");
  const digitsOnly = trimmed.replace(/\D/g, "");

  if (hadPlus && digitsOnly.length >= 10 && digitsOnly.length <= 15) {
    return `+${digitsOnly}`;
  }

  const noLeadingZero = digitsOnly.replace(/^0+/, "");
  if (noLeadingZero.length === 10) {
    return `+91${noLeadingZero}`;
  }
  if (noLeadingZero.length === 12 && noLeadingZero.startsWith("91")) {
    return `+${noLeadingZero}`;
  }
  if (noLeadingZero.length >= 10 && noLeadingZero.length <= 15) {
    return `+${noLeadingZero}`;
  }
  return "";
}

/**
 * Clears any stale global RecaptchaVerifier instance before re-creating one.
 */
export function clearRecaptchaVerifier(containerId = "recaptcha-container") {
  if (typeof window === "undefined") return;
  const win = window as Window & { recaptchaVerifier?: RecaptchaVerifier | null };
  if (win.recaptchaVerifier) {
    try {
      win.recaptchaVerifier.clear();
    } catch {
      // Ignore already-unmounted widget errors
    }
    win.recaptchaVerifier = null;
  }
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = "";
  }
}

/**
 * Sends Firebase Phone OTP using Firebase v10+/v12 signature `new RecaptchaVerifier(auth, containerId, ...)`.
 */
export async function sendMobileOtp(
  rawPhone: string,
  containerId = "recaptcha-container"
): Promise<{
  confirmationResult: ConfirmationResult | null;
  normalizedPhone: string;
  error: AuthError | null;
}> {
  if (!auth) {
    return {
      confirmationResult: null,
      normalizedPhone: "",
      error: { code: "auth/unavailable", message: "Firebase Authentication is unavailable." },
    };
  }

  const normalizedPhone = normalizeIndianPhone(rawPhone);
  if (!/^\+[1-9]\d{9,14}$/.test(normalizedPhone)) {
    return {
      confirmationResult: null,
      normalizedPhone: "",
      error: {
        code: "auth/invalid-phone-number",
        message: getFriendlyAuthError({ code: "auth/invalid-phone-number", message: "" }),
      },
    };
  }

  try {
    clearRecaptchaVerifier(containerId);
    const verifier = new RecaptchaVerifier(auth, containerId, {
      size: "invisible",
      callback: () => {},
      "expired-callback": () => clearRecaptchaVerifier(containerId),
    });

    if (typeof window !== "undefined") {
      (window as Window & { recaptchaVerifier?: RecaptchaVerifier | null }).recaptchaVerifier =
        verifier;
    }

    const confirmationResult = await signInWithPhoneNumber(auth, normalizedPhone, verifier);
    return { confirmationResult, normalizedPhone, error: null };
  } catch (error: unknown) {
    clearRecaptchaVerifier(containerId);
    const err = error as { code?: string; message?: string };
    return {
      confirmationResult: null,
      normalizedPhone,
      error: {
        code: err.code || "unknown",
        message: getFriendlyAuthError({ code: err.code || "", message: err.message || "" }),
      },
    };
  }
}

/**
 * Verifies the 6-digit OTP and seamlessly unlocks `'customer'` or `'worker'` mode
 * on the same mobile-number account without overwriting existing profile data.
 */
export async function verifyMobileOtp(
  confirmationResult: ConfirmationResult,
  otpCode: string,
  targetMode: AppRoleMode,
  extraInfo?: {
    name?: string;
    category?: string;
    city?: string;
  }
): Promise<{
  user: User | null;
  normalizedPhone: string;
  roles: AppRoleMode[];
  activeMode: AppRoleMode;
  isNewProfile: boolean;
  error: AuthError | null;
}> {
  if (!db) {
    return {
      user: null,
      normalizedPhone: "",
      roles: [targetMode],
      activeMode: targetMode,
      isNewProfile: false,
      error: { code: "auth/unavailable", message: "Firestore is unavailable." },
    };
  }

  try {
    const cleanOtp = otpCode.replace(/\D/g, "").trim();
    const cred = await confirmationResult.confirm(cleanOtp);
    const firebaseUser = cred.user;
    const normalizedPhone = firebaseUser.phoneNumber || "";

    const userSnap = await getDoc(doc(db, "users", firebaseUser.uid));
    const existingData = userSnap.exists() ? (userSnap.data() as Partial<FirestoreUser>) : null;
    const existingName = (existingData?.name || firebaseUser.displayName || "").trim();
    const providedName = (extraInfo?.name || "").trim();
    const isNewProfile = !userSnap.exists() || !existingName || existingName === "Kaamigo User";

    if (providedName && !firebaseUser.displayName) {
      await updateProfile(firebaseUser, { displayName: providedName }).catch(() => {});
    }

    const unlockRes = await unlockRoleForUser(firebaseUser.uid, targetMode, {
      name: providedName || existingName || "Kaamigo User",
      email: existingData?.email || firebaseUser.email || "",
      phone: normalizedPhone || existingData?.phone || "",
      city: extraInfo?.city || existingData?.city || "Mathura",
      category:
        extraInfo?.category ||
        existingData?.workerProfile?.category ||
        existingData?.category ||
        (targetMode === "worker" ? "electrician" : undefined),
    });

    if (unlockRes.error) {
      return {
        user: null,
        normalizedPhone,
        roles: [targetMode],
        activeMode: targetMode,
        isNewProfile,
        error: unlockRes.error,
      };
    }

    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(`kaamigo_active_mode_${firebaseUser.uid}`, targetMode);
      } catch {
        // Ignore storage errors
      }
    }

    clearRecaptchaVerifier();

    return {
      user: firebaseUser,
      normalizedPhone,
      roles: unlockRes.roles,
      activeMode: unlockRes.activeMode,
      isNewProfile,
      error: null,
    };
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string };
    return {
      user: null,
      normalizedPhone: "",
      roles: [targetMode],
      activeMode: targetMode,
      isNewProfile: false,
      error: {
        code: err.code || "unknown",
        message: getFriendlyAuthError({ code: err.code || "", message: err.message || "" }),
      },
    };
  }
}

/**
 * Smart Google Login/Unlock: uses Popup first, gracefully falling back to Redirect
 * on popup-blocked or mobile WebView browsers, with explicit unauthorized-domain help.
 */
export async function signInWithGoogleSmart(
  targetMode?: AppRoleMode | null,
  redirectAfter?: string
): Promise<{
  user: User | null;
  redirected: boolean;
  roles: AppRoleMode[];
  activeMode: AppRoleMode | null;
  error: AuthError | null;
}> {
  if (!auth || !googleProvider) {
    return {
      user: null,
      redirected: false,
      roles: [],
      activeMode: null,
      error: { code: "auth/unavailable", message: "Google Auth is not configured." },
    };
  }

  const isMobileWebView =
    typeof window !== "undefined" &&
    /\bwv\b|FBAN|FBAV|Instagram|Line|MicroMessenger/i.test(window.navigator.userAgent || "");

  const startRedirect = async () => {
    if (typeof window !== "undefined") {
      try {
        if (targetMode) {
          sessionStorage.setItem(GOOGLE_PENDING_MODE_KEY, targetMode);
          localStorage.setItem(GOOGLE_PENDING_MODE_KEY, targetMode);
        }
        if (redirectAfter) {
          sessionStorage.setItem(GOOGLE_PENDING_REDIRECT_KEY, redirectAfter);
        }
      } catch {
        // Ignore storage errors
      }
    }
    await signInWithRedirect(auth!, googleProvider!);
    return {
      user: null,
      redirected: true,
      roles: [] as AppRoleMode[],
      activeMode: targetMode || null,
      error: null,
    };
  };

  try {
    if (isMobileWebView) {
      return await startRedirect();
    }

    const result = await signInWithPopup(auth, googleProvider);
    const gUser = result.user;

    if (targetMode) {
      const unlockRes = await unlockRoleForUser(gUser.uid, targetMode, {
        name: gUser.displayName || "",
        email: gUser.email || "",
        phone: gUser.phoneNumber || "",
        category: targetMode === "worker" ? "electrician" : undefined,
      });
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(`kaamigo_active_mode_${gUser.uid}`, targetMode);
        } catch {
          // Ignore
        }
      }
      return {
        user: gUser,
        redirected: false,
        roles: unlockRes.roles,
        activeMode: unlockRes.activeMode,
        error: unlockRes.error,
      };
    }

    const access = await resolveUserAccessState(gUser.uid);
    return {
      user: gUser,
      redirected: false,
      roles: access.roles,
      activeMode: access.activeMode,
      error: null,
    };
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string };
    if (
      err.code === "auth/popup-blocked" ||
      err.code === "auth/operation-not-supported-in-this-environment"
    ) {
      try {
        return await startRedirect();
      } catch (redirErr: unknown) {
        const rErr = redirErr as { code?: string; message?: string };
        return {
          user: null,
          redirected: false,
          roles: [],
          activeMode: null,
          error: {
            code: rErr.code || "unknown",
            message: getFriendlyAuthError({ code: rErr.code || "", message: rErr.message || "" }),
          },
        };
      }
    }

    return {
      user: null,
      redirected: false,
      roles: [],
      activeMode: null,
      error: {
        code: err.code || "unknown",
        message: getFriendlyAuthError({ code: err.code || "", message: err.message || "" }),
      },
    };
  }
}

export interface RegisterUserResult {
  user: User | null;
  error: AuthError | null;
  unlockedExisting?: boolean;
  alreadyRegisteredNeedsSignIn?: boolean;
}

export const registerUser = async (
  email: string,
  password: string,
  name: string,
  role: UserRole,
  phone?: string,
  city?: string
): Promise<RegisterUserResult> => {
  console.log("[Auth] registerUser called:", { email, name, role });
  if (!auth || !db) {
    console.error("[Auth] registerUser failed: auth or db is null");
    return {
      user: null,
      error: { code: "auth/unavailable", message: "Authentication service is not available." },
    };
  }

  const trimmedEmail = email.trim().toLowerCase();
  const trimmedName = name.trim();
  const cleanPhone = (phone || "").trim();
  const cleanCity = (city || "Mathura").trim();
  const targetMode: AppRoleMode = role === "worker" ? "worker" : "customer";

  try {
    const userCredential: UserCredential = await createUserWithEmailAndPassword(
      auth,
      trimmedEmail,
      password
    );

    const user = userCredential.user;
    console.log("[Auth] User created:", user.uid);

    await updateProfile(user, {
      displayName: trimmedName,
    });

    const now = new Date();
    const sanitizedEmail = trimmedEmail || "";

    const userData: FirestoreUser = {
      uid: user.uid,
      email: sanitizedEmail,
      name: trimmedName,
      role: targetMode,
      roles: [targetMode],
      activeMode: targetMode,
      hasCustomerProfile: targetMode === "customer",
      hasWorkerProfile: targetMode === "worker",
      ...(targetMode === "customer"
        ? {
          customerProfile: {
            name: trimmedName,
            email: sanitizedEmail,
            phone: cleanPhone,
            city: cleanCity,
            updatedAt: now,
          },
        }
        : {
          workerProfile: {
            category: "",
            isOnline: true,
            experience: 0,
            city: cleanCity,
            rating: 4.9,
            updatedAt: now,
          },
        }),
      phone: cleanPhone,
      city: cleanCity,
      ...(targetMode === "worker" && { category: "", isOnline: true }),
      freeBookingsUsed: 0,
      createdAt: now,
      updatedAt: now,
    };

    const customerDoc: CustomerDoc = {
      uid: user.uid,
      email: sanitizedEmail,
      name: trimmedName,
      phone: cleanPhone,
      role: "customer",
      bookings: [],
      savedWorkers: [],
      reviewsGiven: [],
      freeBookingsUsed: 0,
      createdAt: now,
      updatedAt: now,
    };

    const workerDoc: WorkerDoc = buildWorkerDoc(user.uid, {
      name: trimmedName,
      email: sanitizedEmail,
      phone: cleanPhone,
      city: cleanCity,
    });

    await runTransaction(db!, async (transaction) => {
      const userRef = doc(db!, "users", user.uid);
      transaction.set(userRef, sanitizeForFirestore(userData));

      if (targetMode === "customer") {
        const customerRef = doc(db!, "customers", user.uid);
        transaction.set(customerRef, sanitizeForFirestore(customerDoc));
      } else {
        const workerRef = doc(db!, "workers", user.uid);
        transaction.set(workerRef, sanitizeForFirestore(workerDoc));
      }
    });

    return { user, error: null, unlockedExisting: false };
  } catch (error: unknown) {
    console.error("[Auth] registerUser error:", error);
    const err = error as Error & { code?: string };

    // Seamless Single-Account Dual-Role Flow:
    // If Gmail already exists, sign in & unlock the requested mode without blocking.
    if (err.code === "auth/email-already-in-use") {
      try {
        const existingCred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        const existingUser = existingCred.user;
        const unlockRes = await unlockRoleForUser(existingUser.uid, targetMode, {
          name: trimmedName || existingUser.displayName || "",
          email: trimmedEmail,
          phone: cleanPhone,
          city: cleanCity,
        });
        if (unlockRes.error) {
          return { user: null, error: unlockRes.error };
        }
        return { user: existingUser, error: null, unlockedExisting: true };
      } catch {
        return {
          user: null,
          error: {
            code: "auth/email-already-in-use",
            message:
              "This Gmail is already registered on Kaamigo. Sign in with Google or your existing password to enable both Customer & Worker modes on this account.",
          },
          alreadyRegisteredNeedsSignIn: true,
        };
      }
    }

    const friendlyMessage = getFriendlyAuthError({
      code: err.code || "",
      message: err.message || "Registration failed",
    });

    return {
      user: null,
      error: {
        code: err.code || "unknown",
        message: friendlyMessage,
      },
    };
  }
};

/**
 * Unlocks `'customer'` or `'worker'` on an existing account while preserving
 * all role-specific fields on the other profile and `customers/{uid}` / `workers/{uid}`.
 */
export async function unlockRoleForUser(
  uid: string,
  targetMode: AppRoleMode,
  info?: {
    name?: string;
    email?: string;
    phone?: string;
    city?: string;
    category?: string;
  }
): Promise<{ roles: AppRoleMode[]; activeMode: AppRoleMode; error: AuthError | null }> {
  if (!db) {
    return {
      roles: [targetMode],
      activeMode: targetMode,
      error: { code: "auth/unavailable", message: "Firestore is not available." },
    };
  }

  try {
    const now = new Date();
    const userRef = doc(db, "users", uid);
    const custRef = doc(db, "customers", uid);
    const workerRef = doc(db, "workers", uid);

    const [userSnap, custSnap, workerSnap] = await Promise.all([
      getDoc(userRef),
      getDoc(custRef),
      getDoc(workerRef),
    ]);

    const existingUser = userSnap.exists() ? (userSnap.data() as Partial<FirestoreUser>) : {};
    const existingRoles = extractUserRoles(existingUser, custSnap.exists(), workerSnap.exists());
    const mergedRoles = Array.from(new Set<AppRoleMode>([...existingRoles, targetMode]));

    const resolvedName = (info?.name || existingUser.name || "").trim() || "Kaamigo User";
    const resolvedEmail = (info?.email || existingUser.email || "").trim().toLowerCase();
    const resolvedPhone = (info?.phone || existingUser.phone || "").trim();
    const resolvedCity = (info?.city || existingUser.city || "Mathura").trim();

    const userUpdate: Record<string, unknown> = {
      uid,
      email: resolvedEmail,
      name: resolvedName,
      phone: resolvedPhone,
      city: resolvedCity,
      role: existingUser.role === "admin" ? "admin" : targetMode,
      roles: userSnap.exists() ? arrayUnion(targetMode) : mergedRoles,
      activeMode: targetMode,
      updatedAt: now,
    };

    if (!userSnap.exists()) {
      userUpdate.freeBookingsUsed = 0;
      userUpdate.createdAt = now;
    }

    if (targetMode === "customer") {
      userUpdate.hasCustomerProfile = true;
      userUpdate.customerProfile = {
        ...(existingUser.customerProfile || {}),
        name: existingUser.customerProfile?.name || resolvedName,
        email: existingUser.customerProfile?.email || resolvedEmail,
        phone: existingUser.customerProfile?.phone || resolvedPhone,
        city: existingUser.customerProfile?.city || resolvedCity,
        updatedAt: now,
      };
    } else {
      userUpdate.hasWorkerProfile = true;
      const workerCategory =
        info?.category ||
        existingUser.workerProfile?.category ||
        existingUser.category ||
        "electrician";
      userUpdate.category = workerCategory;
      if (typeof existingUser.isOnline !== "boolean") {
        userUpdate.isOnline = true;
      }
      userUpdate.workerProfile = {
        ...(existingUser.workerProfile || {}),
        category: workerCategory,
        isOnline:
          typeof existingUser.workerProfile?.isOnline === "boolean"
            ? existingUser.workerProfile.isOnline
            : true,
        experience: existingUser.workerProfile?.experience ?? 0,
        city: existingUser.workerProfile?.city || resolvedCity,
        rating: existingUser.workerProfile?.rating ?? 4.9,
        updatedAt: now,
      };
    }

    await setDoc(userRef, sanitizeForFirestore(userUpdate), { merge: true });

    // Create missing role-specific collection document without overwriting existing data
    if (targetMode === "customer" && !custSnap.exists()) {
      const customerDoc: CustomerDoc = {
        uid,
        email: resolvedEmail,
        name: resolvedName,
        phone: resolvedPhone,
        role: "customer",
        bookings: [],
        savedWorkers: [],
        reviewsGiven: [],
        freeBookingsUsed: existingUser.freeBookingsUsed ?? 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(custRef, sanitizeForFirestore(customerDoc), { merge: true });
    } else if (targetMode === "worker" && !workerSnap.exists()) {
      const newWorker = buildWorkerDoc(uid, {
        name: resolvedName,
        email: resolvedEmail,
        phone: resolvedPhone,
        city: resolvedCity,
        category:
          info?.category ||
          existingUser.workerProfile?.category ||
          existingUser.category ||
          "electrician",
      });
      await setDoc(workerRef, sanitizeForFirestore(newWorker), { merge: true });
    }

    return { roles: mergedRoles, activeMode: targetMode, error: null };
  } catch (error: unknown) {
    const err = error as Error & { code?: string };
    return {
      roles: [targetMode],
      activeMode: targetMode,
      error: {
        code: err.code || "unknown",
        message: err.message || "Failed to unlock role.",
      },
    };
  }
}

export async function setActiveModeInFirestore(
  uid: string,
  targetMode: AppRoleMode
): Promise<{ error: AuthError | null }> {
  if (!db) {
    return { error: { code: "auth/unavailable", message: "Firestore is not available." } };
  }
  try {
    const userRef = doc(db, "users", uid);
    const snap = await getDoc(userRef);
    const existingRole = snap.exists() ? snap.data()?.role : undefined;
    await setDoc(
      userRef,
      sanitizeForFirestore({
        activeMode: targetMode,
        role: existingRole === "admin" ? "admin" : targetMode,
        updatedAt: new Date(),
      }),
      { merge: true }
    );
    return { error: null };
  } catch (error: unknown) {
    const err = error as Error & { code?: string };
    return {
      error: { code: err.code || "unknown", message: err.message || "Failed to switch mode." },
    };
  }
}

export async function resolveUserAccessState(uid: string): Promise<{
  roles: AppRoleMode[];
  activeMode: AppRoleMode | null;
  rawRole: UserRole | null;
}> {
  if (!db) return { roles: [], activeMode: null, rawRole: null };
  try {
    const [userSnap, custSnap, workerSnap] = await Promise.all([
      getDoc(doc(db, "users", uid)),
      getDoc(doc(db, "customers", uid)),
      getDoc(doc(db, "workers", uid)),
    ]);

    const userData = userSnap.exists() ? (userSnap.data() as Partial<FirestoreUser>) : null;
    const rawRole = userData?.role || (workerSnap.exists() ? "worker" : custSnap.exists() ? "customer" : null);
    const roles = extractUserRoles(userData, custSnap.exists(), workerSnap.exists());

    const storedMode =
      userData?.activeMode === "customer" || userData?.activeMode === "worker"
        ? userData.activeMode
        : null;

    const fallbackMode: AppRoleMode | null =
      rawRole === "worker"
        ? "worker"
        : rawRole === "customer"
          ? "customer"
          : roles.length > 0
            ? roles[0]
            : null;

    return {
      roles,
      activeMode: storedMode || fallbackMode,
      rawRole,
    };
  } catch {
    return { roles: [], activeMode: null, rawRole: null };
  }
}

export const syncUserProfile = async (
  uid: string,
  updates: Partial<FirestoreUser>
): Promise<{ error: AuthError | null }> => {
  if (!db) {
    return { error: { code: "auth/unavailable", message: "Service not available." } };
  }

  try {
    const userRef = doc(db, "users", uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      const now = new Date();
      const newUser: FirestoreUser = {
        uid,
        email: updates.email || "",
        name: updates.name || "",
        role: updates.role || "customer",
        phone: updates.phone || "",
        city: updates.city || "",
        freeBookingsUsed: 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(userRef, sanitizeForFirestore(newUser));
      return { error: null };
    }

    const sanitizedUpdates = sanitizeForFirestore({ ...updates, updatedAt: new Date() });
    await updateDoc(userRef, sanitizedUpdates as Partial<FirestoreUser>);
    return { error: null };
  } catch (error: unknown) {
    const err = error as Error & { code?: string };
    return {
      error: {
        code: err.code || "unknown",
        message: err.message || "Profile sync failed",
      },
    };
  }
};

export const loginUser = async (
  email: string,
  password: string
): Promise<{ user: User; error: AuthError | null }> => {
  console.log("[Auth] loginUser called:", { email });
  if (!auth) {
    console.error("[Auth] loginUser failed: auth is null");
    return {
      user: null as unknown as User,
      error: { code: "auth/unavailable", message: "Authentication service is not available." },
    };
  }

  try {
    const userCredential: UserCredential = await signInWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );
    console.log("[Auth] Login successful:", userCredential.user.uid);
    return { user: userCredential.user, error: null };
  } catch (error: unknown) {
    console.error("[Auth] loginUser error:", error);
    const err = error as Error & { code?: string };
    return {
      user: null as unknown as User,
      error: {
        code: err.code || "unknown",
        message: getFriendlyAuthError({ code: err.code || "", message: err.message || "" }),
      },
    };
  }
};

export const logoutUser = async (): Promise<{ error: AuthError | null }> => {
  console.log("[Auth] logoutUser called");
  if (!auth) {
    console.log("[Auth] logoutUser: auth is null, nothing to logout");
    return { error: null };
  }

  try {
    await signOut(auth);
    console.log("[Auth] Logout successful");
    return { error: null };
  } catch (error: unknown) {
    console.error("[Auth] logoutUser error:", error);
    const err = error as Error & { code?: string };
    return {
      error: {
        code: err.code || "unknown",
        message: err.message || "Logout failed. Please try again.",
      },
    };
  }
};

export const resetPassword = async (
  email: string
): Promise<{ error: AuthError | null }> => {
  if (!auth) {
    return { error: { code: "auth/unavailable", message: "Authentication service is not available." } };
  }

  try {
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
    return { error: null };
  } catch (error: unknown) {
    const err = error as Error & { code?: string };
    return {
      error: {
        code: err.code || "unknown",
        message: getFriendlyAuthError({ code: err.code || "", message: err.message || "" }),
      },
    };
  }
};

export const getUserProfile = async (uid: string): Promise<FirestoreUser | null> => {
  if (!db) return null;
  try {
    const userDoc = await getDoc(doc(db, "users", uid));
    if (!userDoc.exists()) return null;
    const data = userDoc.data() as FirestoreUser;
    return {
      ...data,
      freeBookingsUsed: typeof data.freeBookingsUsed === "number" ? data.freeBookingsUsed : 0,
    };
  } catch (error) {
    console.error("[Auth] getUserProfile error:", error);
    return null;
  }
};

export const getUserRole = async (uid: string): Promise<UserRole | null> => {
  if (!db) return null;

  try {
    const userDoc = await getDoc(doc(db, "users", uid));
    if (userDoc.exists()) {
      const data = userDoc.data() as FirestoreUser;
      if (data.role) return data.role;
    }
    const customerDoc = await getDoc(doc(db, "customers", uid));
    if (customerDoc.exists()) return "customer";
    const workerDoc = await getDoc(doc(db, "workers", uid));
    if (workerDoc.exists()) return "worker";
    return null;
  } catch (error) {
    console.error("[Auth] getUserRole error:", error);
    return null;
  }
};

export const updateUserProfile = async (
  uid: string,
  updates: Partial<FirestoreUser>
): Promise<{ error: AuthError | null }> => {
  if (!db) {
    return { error: { code: "auth/unavailable", message: "Service not available." } };
  }

  try {
    const now = new Date();
    const userRef = doc(db, "users", uid);
    const userDoc = await getDoc(userRef);
    const existingData = userDoc.exists() ? (userDoc.data() as Partial<FirestoreUser>) : {};
    const targetRole: UserRole = updates.role || existingData.role || "customer";
    const targetMode: AppRoleMode = targetRole === "worker" ? "worker" : "customer";

    if (!userDoc.exists()) {
      const newUser: FirestoreUser = {
        uid,
        email: updates.email || "",
        name: updates.name || "",
        role: targetRole,
        roles: targetRole === "admin" ? ["customer"] : [targetMode],
        activeMode: targetMode,
        hasCustomerProfile: targetMode === "customer",
        hasWorkerProfile: targetMode === "worker",
        phone: updates.phone || "",
        city: updates.city || "",
        freeBookingsUsed: 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(userRef, sanitizeForFirestore(newUser));
    } else {
      const mergedUpdate: Record<string, unknown> = {
        ...updates,
        role: existingData.role === "admin" ? "admin" : targetRole,
        activeMode: targetMode,
        updatedAt: now,
      };
      if (targetRole === "customer" || targetRole === "worker") {
        mergedUpdate.roles = arrayUnion(targetMode);
        if (targetMode === "customer") {
          mergedUpdate.hasCustomerProfile = true;
        } else {
          mergedUpdate.hasWorkerProfile = true;
        }
      }
      await setDoc(userRef, sanitizeForFirestore(mergedUpdate), { merge: true });
    }

    if (targetRole === "customer") {
      const customerRef = doc(db, "customers", uid);
      const custSnap = await getDoc(customerRef);
      if (!custSnap.exists()) {
        const base: CustomerDoc = {
          uid,
          email: updates.email || existingData.email || "",
          name: updates.name || existingData.name || "",
          phone: updates.phone || existingData.phone || "",
          role: "customer",
          bookings: [],
          savedWorkers: [],
          reviewsGiven: [],
          freeBookingsUsed: existingData.freeBookingsUsed ?? 0,
          createdAt: now,
          updatedAt: now,
        };
        await setDoc(customerRef, sanitizeForFirestore(base), { merge: true });
      } else {
        await setDoc(
          customerRef,
          sanitizeForFirestore({
            ...(updates.email ? { email: updates.email } : {}),
            ...(updates.name ? { name: updates.name } : {}),
            ...(updates.phone ? { phone: updates.phone } : {}),
            updatedAt: now,
          }),
          { merge: true }
        );
      }
    } else if (targetRole === "worker") {
      const workerRef = doc(db, "workers", uid);
      const workerSnap = await getDoc(workerRef);
      if (!workerSnap.exists()) {
        await setDoc(
          workerRef,
          sanitizeForFirestore(
            buildWorkerDoc(uid, {
              name: updates.name || existingData.name || "",
              email: updates.email || existingData.email || "",
              phone: updates.phone || existingData.phone || "",
              city: updates.city || existingData.city || "",
            })
          ),
          { merge: true }
        );
      } else {
        await setDoc(
          workerRef,
          sanitizeForFirestore({
            ...(updates.email ? { email: updates.email } : {}),
            ...(updates.name ? { name: updates.name } : {}),
            ...(updates.phone ? { phone: updates.phone } : {}),
            updatedAt: now,
          }),
          { merge: true }
        );
      }
    }

    return { error: null };
  } catch (error: unknown) {
    const err = error as Error & { code?: string };
    return {
      error: {
        code: err.code || "unknown",
        message: err.message || "Update failed",
      },
    };
  }
};

// Builds a valid WorkerDoc shape used both for registration and for creating
// the worker document when a user selects the "worker" role. `merge: true`
// ensures it never overwrites an existing, partially completed profile.
function buildWorkerDoc(
  uid: string,
  info: { name: string; email: string; phone: string; city?: string; category?: string }
): WorkerDoc {
  const now = new Date();
  const cityParts = (info.city || "").split(",").map((p) => p.trim());
  const defaultCategory = (info.category ?? "electrician").trim();
  return {
    uid,
    email: info.email || "",
    name: info.name || "",
    phone: info.phone || "",
    role: "worker",
    category: defaultCategory,
    categorySlug: defaultCategory,
    personalInfo: {
      fullName: info.name || "",
      email: info.email || "",
      phone: info.phone || "",
      address: "",
    },
    professionalInfo: {
      profession: defaultCategory === "electrician" ? "Electrician" : defaultCategory,
      experience: 0,
      hourlyRate: 0,
      description: "",
      skills: [],
      languages: [],
      category: defaultCategory,
    },
    documents: {},
    availability: {
      serviceRadius: 10,
      availableDays: [],
      workingHours: { start: "09:00", end: "18:00" },
      emergencyService: false,
      homeVisit: false,
    },
    serviceArea: {
      state: cityParts[1] || "Uttar Pradesh",
      city: cityParts[0] || "Mathura",
      pincode: "",
    },
    verificationStatus: "pending",
    rating: 4.9,
    reviewCount: 0,
    reviews: [],
    isAvailable: true,
    isOnline: true,
    isVerified: false,
    joinedDate: now.toISOString(),
    createdAt: now,
    updatedAt: now,
  };
}

export const getUserFreeBookingsUsed = async (uid: string): Promise<number> => {
  if (!db) return 0;
  try {
    const userDoc = await getDoc(doc(db, "users", uid));
    if (!userDoc.exists()) return 0;
    const data = userDoc.data();
    return typeof data.freeBookingsUsed === "number" ? data.freeBookingsUsed : 0;
  } catch (error) {
    console.error("[Auth] getUserFreeBookingsUsed error:", error);
    return 0;
  }
};

export const incrementUserFreeBookings = async (
  uid: string
): Promise<{ success: boolean; error?: string }> => {
  if (!db) return { success: false, error: "Database not available" };
  try {
    const now = new Date();
    const userRef = doc(db, "users", uid);
    try {
      await updateDoc(userRef, {
        freeBookingsUsed: increment(1),
        updatedAt: now,
      });
    } catch {
      await setDoc(
        userRef,
        {
          freeBookingsUsed: increment(1),
          updatedAt: now,
        },
        { merge: true }
      );
    }

    try {
      const custRef = doc(db, "customers", uid);
      await updateDoc(custRef, {
        freeBookingsUsed: increment(1),
        updatedAt: now,
      });
    } catch {
      // Optional customer collection doc
    }

    return { success: true };
  } catch (error) {
    console.error("[Auth] incrementUserFreeBookings error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to increment free bookings count",
    };
  }
};

