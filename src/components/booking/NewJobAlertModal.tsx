"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Radio,
  MapPin,
  Clock,
  User,
  Zap,
  CheckCircle2,
  Volume2,
  VolumeX,
  Navigation,
  ShieldAlert,
  IndianRupee,
  XCircle,
  FileText,
  BellRing,
} from "lucide-react";
import Button from "@/components/ui/Button";
import { BookingDoc } from "@/types/firestore";
import { calculateDistanceKm, Coordinates } from "@/lib/location";

interface NewJobAlertModalProps {
  booking: BookingDoc | null;
  workerCoords?: Coordinates;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onAccept: (booking: BookingDoc) => Promise<{ success: boolean; error: string | null }>;
  onDecline: (bookingId: string) => Promise<void> | void;
  onMinimize?: () => void;
}

/**
 * Plays a distinct double-ring Rapido/Uber style alert chime via Web Audio API.
 * Wrapped in try/catch to stay resilient under browser autoplay policies.
 */
export function playPartnerAlertChime() {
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
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);

      gain.gain.setValueAtTime(0.24, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration);
    };

    // Crisp double-ring alert
    playTone(659.25, 0, 0.14);
    playTone(880.0, 0.15, 0.22);
    playTone(659.25, 0.42, 0.14);
    playTone(987.77, 0.57, 0.35);
  } catch {
    // Autoplay blocked; pulsing visual modal still captures attention
  }
}

export default function NewJobAlertModal({
  booking,
  workerCoords,
  soundEnabled = true,
  onToggleSound,
  onAccept,
  onDecline,
  onMinimize,
}: NewJobAlertModalProps) {
  const [isAccepting, setIsAccepting] = useState<boolean>(false);
  const [isDeclining, setIsDeclining] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [localSound, setLocalSound] = useState<boolean>(soundEnabled);
  const playedChimeRef = useRef<string | null>(null);

  const effectiveSound = onToggleSound ? soundEnabled : localSound;

  const distanceKm =
    workerCoords && booking?.coordinates?.latitude && booking?.coordinates?.longitude
      ? Math.round(
        calculateDistanceKm(workerCoords, {
          latitude: booking.coordinates.latitude,
          longitude: booking.coordinates.longitude,
        }) * 10
      ) / 10
      : null;

  useEffect(() => {
    if (!booking) {
      setActionError(null);
      setIsAccepting(false);
      setIsDeclining(false);
      return;
    }

    setActionError(null);
    setIsAccepting(false);
    setIsDeclining(false);

    if (effectiveSound && playedChimeRef.current !== booking.id) {
      playedChimeRef.current = booking.id;
      playPartnerAlertChime();
    }
  }, [booking, effectiveSound]);

  const handleAcceptClick = async () => {
    if (!booking || isAccepting || isDeclining) return;
    setIsAccepting(true);
    setActionError(null);

    const result = await onAccept(booking);
    if (!result.success) {
      setActionError(result.error || "Already accepted by another nearby worker.");
      setIsAccepting(false);
    }
  };

  const handleDeclineClick = async () => {
    if (!booking || isAccepting || isDeclining) return;
    setIsDeclining(true);
    await onDecline(booking.id);
    setIsDeclining(false);
  };

  if (!booking) return null;

  const categoryTitle = booking.categoryLabel || booking.service || booking.category || "Service";
  const problemText = booking.problemDescription || booking.description;
  const estimatedFare = booking.estimatedPrice ?? booking.totalAmount ?? booking.amount ?? 250;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border-2 border-orange-500 ring-4 ring-orange-500/20 overflow-hidden"
        >
          {/* Top Pulsing Radar Header */}
          <div className="relative bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500 px-6 py-4 text-white overflow-hidden">
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-25">
              <span className="relative flex h-16 w-16 items-center justify-center">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <Radio className="relative w-8 h-8 text-white" />
              </span>
            </div>

            <div className="flex items-center justify-between relative z-10 gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-85" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-300" />
                </span>
                <span className="text-xs font-extrabold tracking-wider uppercase text-white flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5" />
                  NEW NEARBY BOOKING REQUEST!
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-white text-orange-600">
                  ⚡ {categoryTitle}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => (onToggleSound ? onToggleSound() : setLocalSound((v) => !v))}
                  className="p-1.5 rounded-full text-white/90 hover:text-white hover:bg-white/15 transition-colors"
                  title={effectiveSound ? "Mute alert sound" : "Unmute alert sound"}
                  aria-label="Toggle notification sound"
                >
                  {effectiveSound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                {onMinimize && (
                  <button
                    type="button"
                    onClick={onMinimize}
                    className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors"
                  >
                    Hide
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5 bg-white">
            {/* Service Category & Estimated Earning Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-orange-600 border border-orange-200">
                    <Zap className="w-3 h-3 text-orange-500" />
                    {categoryTitle}
                  </span>
                  {distanceKm !== null ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Navigation className="w-3 h-3 text-emerald-600" />
                      {distanceKm} km away
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <MapPin className="w-3 h-3 text-emerald-600" />
                      {booking.city || "Mathura"}
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-extrabold font-heading text-slate-900">
                  {categoryTitle} Request
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Accept first to lock this booking and receive your 4-digit security OTP
                </p>
              </div>

              {/* Estimated Earning Pill */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-right flex-shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                  Est. Earning
                </span>
                <span className="text-xl font-black text-emerald-700 flex items-center justify-end">
                  <IndianRupee className="w-4 h-4 -mr-0.5" />
                  {estimatedFare}
                </span>
                <span className="text-[10px] font-semibold text-emerald-600 block">0% Commission</span>
              </div>
            </div>

            {/* Job Details Box */}
            <div className="bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200 space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-orange-600" />
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400 block">Customer Name</span>
                  <span className="font-bold text-slate-900">
                    {booking.customerName || "Local Customer"}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 text-sm bg-white p-3 rounded-xl border border-orange-200/80">
                <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                    Location / Address &amp; Landmark
                  </span>
                  <span className="font-bold text-slate-900">
                    {booking.address || "Mathura City"}
                    {booking.city && !booking.address?.toLowerCase().includes(booking.city.toLowerCase())
                      ? `, ${booking.city}`
                      : ""}
                  </span>
                  {booking.landmark && (
                    <span className="text-xs text-slate-600 block mt-0.5">
                      Landmark: {booking.landmark}
                    </span>
                  )}
                </div>
              </div>

              {problemText && (
                <div className="flex items-start gap-3 text-sm pt-1">
                  <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <FileText className="w-4 h-4 text-slate-600" />
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-slate-400 block">
                      Problem / Requirement
                    </span>
                    <p className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed">
                      {problemText}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                <Clock className="w-3.5 h-3.5 text-orange-500" />
                <span>
                  Dispatch: <strong className="text-slate-700">{booking.time || "Immediate"}</strong>
                </span>
              </div>
            </div>

            {actionError && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2 text-xs font-medium text-red-700"
              >
                <ShieldAlert className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span>{actionError}</span>
              </motion.div>
            )}

            {/* Action Buttons: ACCEPT REQUEST & DECLINE */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleDeclineClick}
                isLoading={isDeclining}
                disabled={isAccepting || isDeclining}
                leftIcon={<XCircle className="w-4 h-4 text-red-500" />}
                className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 font-bold"
              >
                DECLINE
              </Button>

              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={handleAcceptClick}
                isLoading={isAccepting}
                disabled={isAccepting || isDeclining}
                leftIcon={<CheckCircle2 className="w-5 h-5" />}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-lg shadow-emerald-600/25"
              >
                ACCEPT REQUEST
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
