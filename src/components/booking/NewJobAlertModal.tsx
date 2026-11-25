"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Radio,
  MapPin,
  Clock,
  User,
  Zap,
  CheckCircle,
  Volume2,
  VolumeX,
  Navigation,
  ShieldAlert,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { BookingDoc } from "@/types/firestore";
import { calculateDistanceKm, Coordinates } from "@/lib/location";

interface NewJobAlertModalProps {
  booking: BookingDoc | null;
  workerCoords?: Coordinates;
  onAccept: (booking: BookingDoc) => Promise<{ success: boolean; error: string | null }>;
  onDecline: (bookingId: string) => void;
  onExpire?: (bookingId: string) => void;
}

const TOTAL_COUNTDOWN_SECONDS = 45;

/**
 * Synthesizes a pleasant two-tone Uber/Rapido style notification chime
 * using the HTML5 Web Audio API (no external audio assets needed).
 */
function playAudioChime() {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => { });
    }

    const playTone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);

      gain.gain.setValueAtTime(0.25, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration);
    };

    // Upbeat driver ping: 587Hz (D5) followed by 880Hz (A5)
    playTone(587.33, 0, 0.15);
    playTone(880.0, 0.16, 0.35);
  } catch {
    // Autoplay restrictions before user interaction may suppress audio
  }
}

export default function NewJobAlertModal({
  booking,
  workerCoords,
  onAccept,
  onDecline,
  onExpire,
}: NewJobAlertModalProps) {
  const [timeLeft, setTimeLeft] = useState<number>(TOTAL_COUNTDOWN_SECONDS);
  const [isAccepting, setIsAccepting] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const playedChimeRef = useRef<string | null>(null);

  // Calculate distance if coordinates available
  const distanceKm =
    workerCoords && booking?.coordinates?.latitude && booking?.coordinates?.longitude
      ? Math.round(
        calculateDistanceKm(workerCoords, {
          latitude: booking.coordinates.latitude,
          longitude: booking.coordinates.longitude,
        }) * 10
      ) / 10
      : null;

  // Initialize countdown based on booking's broadcastExpiresAt
  useEffect(() => {
    if (!booking) {
      setTimeLeft(TOTAL_COUNTDOWN_SECONDS);
      setActionError(null);
      setIsAccepting(false);
      return;
    }

    // Play alert chime when a new booking arrives
    if (soundEnabled && playedChimeRef.current !== booking.id) {
      playedChimeRef.current = booking.id;
      playAudioChime();
    }

    const calculateRemaining = () => {
      if (booking.broadcastExpiresAt) {
        const expTime =
          booking.broadcastExpiresAt instanceof Date
            ? booking.broadcastExpiresAt.getTime()
            : typeof (booking.broadcastExpiresAt as any).toMillis === "function"
              ? (booking.broadcastExpiresAt as any).toMillis()
              : (booking.broadcastExpiresAt as any).seconds
                ? (booking.broadcastExpiresAt as any).seconds * 1000
                : new Date(booking.broadcastExpiresAt).getTime();

        const diffSeconds = Math.max(0, Math.round((expTime - Date.now()) / 1000));
        return Math.min(TOTAL_COUNTDOWN_SECONDS, diffSeconds);
      }

      // Fallback: 45s from created
      const createTime =
        booking.createdAt instanceof Date
          ? booking.createdAt.getTime()
          : typeof (booking.createdAt as any).toMillis === "function"
            ? (booking.createdAt as any).toMillis()
            : (booking.createdAt as any).seconds
              ? (booking.createdAt as any).seconds * 1000
              : new Date(booking.createdAt).getTime();

      const elapsed = Math.round((Date.now() - createTime) / 1000);
      return Math.max(0, TOTAL_COUNTDOWN_SECONDS - elapsed);
    };

    const initialRemaining = calculateRemaining();
    setTimeLeft(initialRemaining);

    if (initialRemaining <= 0) {
      if (onExpire) onExpire(booking.id);
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (onExpire) onExpire(booking.id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [booking, onExpire, soundEnabled]);

  const handleAcceptClick = async () => {
    if (!booking || isAccepting) return;
    setIsAccepting(true);
    setActionError(null);

    const result = await onAccept(booking);
    if (!result.success) {
      setActionError(result.error || "Failed to accept booking.");
      setIsAccepting(false);
    }
  };

  const handleDeclineClick = () => {
    if (!booking) return;
    onDecline(booking.id);
  };

  if (!booking) return null;

  // SVG Circular countdown calculation
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = Math.max(0, Math.min(1, timeLeft / TOTAL_COUNTDOWN_SECONDS));
  const strokeDashoffset = circumference - progressRatio * circumference;

  const timerColor =
    timeLeft <= 10
      ? "#ef4444" // red
      : timeLeft <= 20
        ? "#f59e0b" // amber
        : "#10b981"; // emerald

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-emerald-500/40 dark:border-emerald-500/30 overflow-hidden"
        >
          {/* Top radar glow banner */}
          <div className="relative bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 px-6 py-4 text-white overflow-hidden">
            {/* Ambient animated radar pulse rings */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-30">
              <span className="relative flex h-16 w-16 items-center justify-center">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <Radio className="relative w-7 h-7 text-white" />
              </span>
            </div>

            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2.5">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-white" />
                </span>
                <span className="text-xs font-black tracking-widest uppercase text-emerald-100">
                  ⚡ New On-Demand Job Alert (5km Radius)
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                title={soundEnabled ? "Mute alert chime" : "Unmute alert chime"}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Service & Countdown Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Badge variant="primary" size="sm" className="font-semibold">
                    {booking.service}
                  </Badge>
                  {distanceKm !== null && (
                    <Badge variant="success" size="sm" className="flex items-center gap-1 font-bold">
                      <Navigation className="w-3 h-3 text-emerald-600" />
                      {distanceKm} km away
                    </Badge>
                  )}
                </div>
                <h3 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
                  {booking.service}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Direct match for your category within 5km broadcast radius
                </p>
              </div>

              {/* Animated Countdown Circle */}
              <div className="flex flex-col items-center flex-shrink-0">
                <div className="relative w-16 h-16 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 60 60">
                    <circle
                      cx="30"
                      cy="30"
                      r={radius}
                      stroke="currentColor"
                      strokeWidth="4"
                      className="text-slate-200 dark:text-slate-800 fill-none"
                    />
                    <circle
                      cx="30"
                      cy="30"
                      r={radius}
                      stroke={timerColor}
                      strokeWidth="4"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      className="fill-none transition-all duration-1000 ease-linear"
                    />
                  </svg>
                  <span
                    className="absolute text-sm font-black font-mono"
                    style={{ color: timerColor }}
                  >
                    {timeLeft}s
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium mt-1">Timer</span>
              </div>
            </div>

            {/* Job Details Card */}
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-700/60 space-y-3">
              {booking.customerName && (
                <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                  <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                    <User className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block font-medium">Customer</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {booking.customerName}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-medium">Location</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {booking.address || booking.landmark || "Customer location (Mathura)"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <div className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <span className="text-xs text-slate-400 block font-medium">Required Time</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {booking.time || "Immediate"} · {booking.date || "Today"}
                  </span>
                </div>
              </div>

              {booking.description && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                    &ldquo;{booking.description}&rdquo;
                  </p>
                </div>
              )}
            </div>

            {/* Direct Cash / UPI note */}
            <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl px-3.5 py-2.5 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
              <span className="flex items-center gap-1.5 font-medium">
                <Zap className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                100% Labor Charges paid directly to you via Cash or UPI!
              </span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                ₹0 platform cut
              </span>
            </div>

            {/* Error Message if race condition or acceptance failed */}
            {actionError && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl p-3 flex items-start gap-2 text-xs text-red-700 dark:text-red-300"
              >
                <ShieldAlert className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                <span>{actionError}</span>
              </motion.div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button
                variant="outline"
                size="lg"
                onClick={handleDeclineClick}
                disabled={isAccepting}
                className="w-full text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
              >
                Pass / Decline
              </Button>

              <Button
                variant="primary"
                size="lg"
                onClick={handleAcceptClick}
                isLoading={isAccepting}
                leftIcon={<CheckCircle className="w-5 h-5" />}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold shadow-lg shadow-emerald-500/25"
              >
                Accept Job
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
