"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useRef,
  useCallback,
  ReactNode,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { BookingDoc } from "@/types/firestore";
import {
  subscribeToNearbyRequests,
  subscribeToWorkerBookings,
  acceptBookingAtomic,
  declineBooking,
  getBookingById,
  normalizeCategorySlug,
} from "@/services/bookingService";
import { updateWorkerAvailability } from "@/services/firestoreService";
import NewJobAlertModal, { playPartnerAlertChime } from "@/components/booking/NewJobAlertModal";

interface WorkerAlertContextType {
  nearbyRequests: BookingDoc[];
  workerBookings: BookingDoc[];
  isOnline: boolean;
  effectiveCategory: string;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  testAlertSound: () => void;
  toggleOnline: () => Promise<{ error: string | null }>;
  acceptJob: (booking: BookingDoc) => Promise<{ success: boolean; otp?: string; error: string | null }>;
  declineJob: (bookingId: string) => Promise<{ success: boolean; error: string | null }>;
}

const WorkerAlertContext = createContext<WorkerAlertContextType>({
  nearbyRequests: [],
  workerBookings: [],
  isOnline: true,
  effectiveCategory: "electrician",
  soundEnabled: true,
  setSoundEnabled: () => {},
  testAlertSound: () => {},
  toggleOnline: async () => ({ error: null }),
  acceptJob: async () => ({ success: false, error: "Not initialized" }),
  declineJob: async () => ({ success: false, error: "Not initialized" }),
});

export const useWorkerAlerts = () => useContext(WorkerAlertContext);

export function WorkerJobAlertProvider({ children }: { children: ReactNode }) {
  const { user, userProfile, workerProfile, isWorker, loading: authLoading } = useAuth();

  const [nearbyRequests, setNearbyRequests] = useState<BookingDoc[]>([]);
  const [workerBookings, setWorkerBookings] = useState<BookingDoc[]>([]);
  const [dismissedModalIds, setDismissedModalIds] = useState<Set<string>>(new Set());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [toast, setToast] = useState<{ type: "info" | "success" | "error"; text: string } | null>(null);

  const handledByMeRef = useRef<Set<string>>(new Set());
  const activeModalIdRef = useRef<string | null>(null);
  const prevRequestsRef = useRef<BookingDoc[]>([]);

  const isOnline =
    typeof userProfile?.isOnline === "boolean"
      ? userProfile.isOnline
      : typeof workerProfile?.isOnline === "boolean"
        ? workerProfile.isOnline
        : typeof workerProfile?.isAvailable === "boolean"
          ? workerProfile.isAvailable
          : true;

  const effectiveCategory = useMemo(() => {
    const raw =
      userProfile?.category ||
      workerProfile?.categorySlug ||
      workerProfile?.category ||
      workerProfile?.professionalInfo?.category ||
      workerProfile?.professionalInfo?.profession ||
      "electrician";
    return normalizeCategorySlug(raw) || "electrician";
  }, [userProfile?.category, workerProfile?.categorySlug, workerProfile?.category, workerProfile?.professionalInfo]);

  const showToast = useCallback((type: "info" | "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  // Real-time listener for worker's assigned/completed bookings
  useEffect(() => {
    if (authLoading || !user?.uid || !isWorker) {
      setWorkerBookings([]);
      return;
    }

    const unsubscribe = subscribeToWorkerBookings(user.uid, (jobs) => {
      setWorkerBookings(jobs);
    });

    return () => unsubscribe();
  }, [authLoading, user?.uid, isWorker]);

  // Global real-time listener for incoming `searching` requests while worker is ONLINE
  useEffect(() => {
    if (authLoading || !user?.uid || !isWorker || !isOnline || !effectiveCategory) {
      setNearbyRequests([]);
      prevRequestsRef.current = [];
      return;
    }

    const unsubscribe = subscribeToNearbyRequests(
      user.uid,
      effectiveCategory,
      async (jobs) => {
        // Detect if the active modal booking disappeared because another worker accepted first
        const activeId = activeModalIdRef.current;
        if (
          activeId &&
          !jobs.some((j) => j.id === activeId) &&
          !handledByMeRef.current.has(activeId)
        ) {
          try {
            const { booking } = await getBookingById(activeId);
            if (booking && booking.status !== "searching" && booking.workerId !== user.uid) {
              showToast("info", "This request was accepted by another nearby worker.");
            }
          } catch {
            // Silent check
          }
        }

        prevRequestsRef.current = jobs;
        setNearbyRequests(jobs);
      }
    );

    return () => unsubscribe();
  }, [authLoading, user?.uid, isWorker, isOnline, effectiveCategory, showToast]);

  const activeAlertJob = useMemo(() => {
    if (!isWorker || !isOnline || nearbyRequests.length === 0) return null;
    return nearbyRequests.find((j) => !dismissedModalIds.has(j.id)) || null;
  }, [isWorker, isOnline, nearbyRequests, dismissedModalIds]);

  useEffect(() => {
    activeModalIdRef.current = activeAlertJob?.id || null;
  }, [activeAlertJob?.id]);

  const toggleOnline = useCallback(async () => {
    if (!user?.uid) return { error: "Not authenticated." };
    const nextState = !isOnline;
    const { error } = await updateWorkerAvailability(user.uid, nextState);
    if (error) {
      showToast("error", error);
      return { error };
    }
    showToast(
      nextState ? "success" : "info",
      nextState
        ? `Duty ONLINE — Listening for nearby ${effectiveCategory} bookings!`
        : "Duty OFFLINE — Incoming job alerts paused."
    );
    return { error: null };
  }, [user?.uid, isOnline, effectiveCategory, showToast]);

  const acceptJob = useCallback(
    async (booking: BookingDoc) => {
      if (!user?.uid) return { success: false, error: "Not authenticated." };
      handledByMeRef.current.add(booking.id);

      const photoObj = workerProfile?.documents?.profilePhoto;
      const photoUrl =
        typeof photoObj === "string"
          ? photoObj
          : photoObj && typeof photoObj === "object" && "url" in photoObj
            ? photoObj.url
            : user.photoURL || "";

      const workerName =
        userProfile?.name ||
        workerProfile?.personalInfo?.fullName ||
        workerProfile?.name ||
        user.displayName ||
        "Kaamigo Partner";

      const workerPhone =
        userProfile?.phone ||
        workerProfile?.phone ||
        workerProfile?.personalInfo?.phone ||
        user.phoneNumber ||
        "";

      const res = await acceptBookingAtomic(booking.id, {
        uid: user.uid,
        name: workerName,
        phone: workerPhone,
        category: effectiveCategory,
        photoURL: photoUrl,
        rating: workerProfile?.rating || 4.9,
      });

      if (!res.success) {
        handledByMeRef.current.delete(booking.id);
        return { success: false, error: res.error };
      }

      showToast(
        "success",
        `Job Accepted! Share OTP ${res.otp} with the customer at their doorstep.`
      );
      return { success: true, otp: res.otp, error: null };
    },
    [user, userProfile, workerProfile, effectiveCategory, showToast]
  );

  const declineJob = useCallback(
    async (bookingId: string) => {
      if (!user?.uid) return { success: false, error: "Not authenticated." };
      handledByMeRef.current.add(bookingId);
      const res = await declineBooking(bookingId, user.uid);
      if (!res.success && res.error) {
        handledByMeRef.current.delete(bookingId);
        showToast("error", res.error);
      }
      return res;
    },
    [user?.uid, showToast]
  );

  const testAlertSound = useCallback(() => {
    setSoundEnabled(true);
    playPartnerAlertChime();
    showToast("success", "Alert sound enabled & tested!");
  }, [showToast]);

  return (
    <WorkerAlertContext.Provider
      value={{
        nearbyRequests,
        workerBookings,
        isOnline,
        effectiveCategory,
        soundEnabled,
        setSoundEnabled,
        testAlertSound,
        toggleOnline,
        acceptJob,
        declineJob,
      }}
    >
      {children}

      {/* Global Incoming Job Alert Modal for Online Workers */}
      {isWorker && (
        <NewJobAlertModal
          booking={activeAlertJob}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          workerCoords={
            workerProfile?.lat && workerProfile?.lng
              ? { latitude: workerProfile.lat, longitude: workerProfile.lng }
              : workerProfile?.serviceArea?.latitude && workerProfile?.serviceArea?.longitude
                ? {
                    latitude: workerProfile.serviceArea.latitude,
                    longitude: workerProfile.serviceArea.longitude,
                  }
                : undefined
          }
          onAccept={acceptJob}
          onDecline={async (id) => {
            await declineJob(id);
          }}
          onMinimize={() => {
            if (activeAlertJob) {
              setDismissedModalIds((prev) => new Set(prev).add(activeAlertJob.id));
            }
          }}
        />
      )}

      {/* Global Partner Toast Banner */}
      <AnimatePresence>
        {toast && isWorker && (
          <motion.div
            initial={{ opacity: 0, y: 20, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 20, x: "-50%" }}
            className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-3 rounded-xl shadow-xl border flex items-center gap-2.5 text-xs sm:text-sm font-semibold max-w-md w-[90%] ${
              toast.type === "success"
                ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                : toast.type === "error"
                  ? "bg-red-50 border-red-300 text-red-800"
                  : "bg-slate-900 border-slate-700 text-white"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-orange-500 flex-shrink-0" />
            )}
            <span className="flex-1">{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="opacity-70 hover:opacity-100"
              aria-label="Dismiss toast"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </WorkerAlertContext.Provider>
  );
}
