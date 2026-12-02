"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Radio,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Copy,
  Check,
  Navigation,
  User,
  Phone,
  Sparkles,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import LiveBookingMap from "@/components/map/LiveBookingMap";
import { Coordinates } from "@/lib/location";
import { db } from "@/lib/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { useRouter } from "next/navigation";

export interface SearchingWorkersRadarProps {
  bookingId: string;
  otp?: string;
  serviceCategory: string;
  serviceName: string;
  coordinates: Coordinates;
  address: string;
  isFree?: boolean;
  hideFooterActions?: boolean;
  onClose?: () => void;
  onViewBooking?: (id: string) => void;
}

export default function SearchingWorkersRadar({
  bookingId,
  otp,
  serviceCategory,
  serviceName,
  coordinates,
  address,
  isFree = false,
  hideFooterActions = false,
  onClose,
  onViewBooking,
}: SearchingWorkersRadarProps) {
  const router = useRouter();
  const [matchedWorkerCount, setMatchedWorkerCount] = useState<number>(0);
  const [copiedOtp, setCopiedOtp] = useState<boolean>(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(60);
  const [bookingStatus, setBookingStatus] = useState<string>("pending");
  const [assignedWorker, setAssignedWorker] = useState<{
    id?: string;
    name?: string;
    photoURL?: string;
    rating?: number;
    phone?: string;
  } | null>(null);

  // 1. Countdown timer simulating Rapido/Uber 60s dispatch search window
  useEffect(() => {
    if (secondsRemaining <= 0 || bookingStatus === "accepted") return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [secondsRemaining, bookingStatus]);

  // 2. Real-time Firestore Listener for Worker Acceptance
  useEffect(() => {
    if (!db || !bookingId) return;

    const bookingRef = doc(db, "bookings", bookingId);
    const unsubscribe = onSnapshot(
      bookingRef,
      (snapshot) => {
        if (!snapshot.exists()) return;
        const data = snapshot.data();
        if (data.status) {
          setBookingStatus(data.status);
        }
        if (data.status === "accepted" && data.workerId && data.workerId !== "broadcast") {
          setAssignedWorker({
            id: data.workerId,
            name: data.workerName || "Assigned Professional",
            photoURL: data.workerImage,
            phone: data.workerPhone,
            rating: data.workerRating || 4.9,
          });
        }
      },
      (err) => {
        console.warn("[SearchingWorkersRadar] Listener error:", err);
      }
    );

    return () => unsubscribe();
  }, [bookingId]);

  const handleCopyOtp = () => {
    if (otp && navigator?.clipboard) {
      navigator.clipboard.writeText(otp);
      setCopiedOtp(true);
      setTimeout(() => setCopiedOtp(false), 2000);
    }
  };

  const handleNavigateToDetails = () => {
    if (onViewBooking) {
      onViewBooking(bookingId);
    } else {
      if (onClose) onClose();
      router.push(`/bookings/${bookingId}`);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="space-y-4 py-2">
      {/* Header Banner: Pulsing Dispatch Status */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 rounded-2xl p-4 text-white shadow-lg relative overflow-hidden">
        {/* Subtle background radar ring animation */}
        <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full border-4 border-white/20 animate-ping pointer-events-none" />

        <div className="flex items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center flex-shrink-0 border border-white/30">
              <Radio className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase font-black tracking-widest text-emerald-200">
                  {bookingStatus === "accepted" ? "Worker Assigned!" : "Live Radar Dispatch"}
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
              </div>
              <h3 className="text-lg sm:text-xl font-black font-heading leading-tight">
                {bookingStatus === "accepted"
                  ? `${assignedWorker?.name || "A worker"} accepted your request!`
                  : `Broadcasting your ${serviceName || "Service"} request to verified workers nearby...`}
              </h3>
            </div>
          </div>

          {/* Dispatch Countdown Timer */}
          <div className="text-right flex-shrink-0 bg-black/25 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20">
            <div className="text-[10px] text-emerald-200 font-semibold uppercase flex items-center gap-1 justify-end">
              <Clock className="w-3 h-3" />
              <span>Matching</span>
            </div>
            <div className="text-lg font-mono font-black tracking-wider text-white">
              {formatTimer(secondsRemaining)}
            </div>
          </div>
        </div>

        {/* Live Broadcast Pulse Progress Bar */}
        <div className="mt-3 w-full bg-white/20 rounded-full h-1.5 overflow-hidden">
          <motion.div
            initial={{ width: "10%" }}
            animate={{ width: bookingStatus === "accepted" ? "100%" : "85%" }}
            transition={{ duration: 15, ease: "linear" }}
            className="h-full bg-white rounded-full shadow-sm"
          />
        </div>
      </div>

      {/* Live Map with Pulsating Radar and 5km Radius Query */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs text-text-secondary px-1">
          <span className="font-semibold flex items-center gap-1.5 text-text">
            <Navigation className="w-3.5 h-3.5 text-emerald-500 animate-spin" />
            Active Radar: Online workers within 5km radius
          </span>
          <Badge variant="success" size="sm" className="font-bold">
            {matchedWorkerCount} Online in Range
          </Badge>
        </div>

        <LiveBookingMap
          selectedCategory={serviceCategory}
          initialCenter={coordinates}
          radiusKm={5}
          height="280px"
          showCategoryPicker={false}
          enableWorkerSearch={true}
          isRadarActive={true}
          onWorkerCountChange={(count) => setMatchedWorkerCount(count)}
        />
      </div>

      {/* Worker Matched Notification or Live Dispatch Status */}
      <AnimatePresence mode="wait">
        {bookingStatus === "accepted" && assignedWorker ? (
          <motion.div
            key="worker-matched"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-500 shadow-md flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-200 border-2 border-emerald-500 flex-shrink-0">
                {assignedWorker.photoURL ? (
                  <img
                    src={assignedWorker.photoURL}
                    alt={assignedWorker.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    <User className="w-6 h-6" />
                  </div>
                )}
              </div>
              <div>
                <Badge variant="success" size="sm" className="mb-0.5">
                  Worker Assigned & En Route
                </Badge>
                <h4 className="font-bold text-sm text-text">{assignedWorker.name}</h4>
                <p className="text-xs text-text-muted">
                  ★ {assignedWorker.rating?.toFixed(1) || "4.9"} · Arriving in ~15 mins
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant="primary"
              onClick={handleNavigateToDetails}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              Track Live
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="searching-status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0 font-bold">
                5km
              </div>
              <div className="min-w-0">
                <span className="font-bold text-text block truncate">
                  Broadcast Alert Sent to {matchedWorkerCount > 0 ? `${matchedWorkerCount} Online Workers` : "Nearby Area"}
                </span>
                <span className="text-text-muted text-[11px] truncate block">
                  {address || "Coordinates pinned on map"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span className="text-text-muted font-medium text-[11px]">Awaiting Accept</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Prominent Security Notice OR Legacy Pre-Generated OTP Card */}
      {otp ? (
        <div className="p-4 rounded-2xl bg-gradient-to-tr from-primary-50 to-primary-100/70 dark:from-slate-900 dark:to-primary-950/60 border-2 border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                Your 4-Digit Job Start OTP
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                {isFree ? "Free Booking Applied" : "₹10 Paid"}
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">
              Share this code with your worker only after they arrive at your location.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="text-3xl font-black tracking-widest text-text font-mono py-1 px-3.5 bg-white dark:bg-slate-800 rounded-xl border border-primary/30 shadow-inner">
              {otp}
            </div>
            <button
              type="button"
              onClick={handleCopyOtp}
              className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-text-secondary hover:text-primary transition-colors shadow-sm"
              title="Copy OTP"
            >
              {copiedOtp ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-white border border-orange-200 text-orange-600 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs sm:text-sm font-bold text-slate-900">
              Doorstep OTP Identity Security Active
            </p>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Once a nearby verified partner accepts, ask them for their 4-digit Kaamigo OTP at
              your doorstep and verify it here before allowing entry.
            </p>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {!hideFooterActions && (
        <div className="flex flex-col sm:flex-row gap-2.5 justify-between pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (onClose) onClose();
              router.push("/customer-dashboard");
            }}
            className="text-xs"
          >
            Go to Dashboard
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleNavigateToDetails}
            rightIcon={<ArrowRight className="w-4 h-4" />}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20"
          >
            View Live Tracking & Details
          </Button>
        </div>
      )}
    </div>
  );
}
