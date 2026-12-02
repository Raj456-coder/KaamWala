"use client";

import { useState, useEffect } from "react";
import { notFound, useParams } from "next/navigation";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  User,
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Timer,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  Banknote,
  Navigation,
  Phone,
  IndianRupee,
  BadgeCheck,
  Radio,
} from "lucide-react";
import {
  subscribeToBookingById,
  updateBookingStatus,
  verifyBookingOtp,
  verifyDoorstepOtp,
  completeBooking,
  cancelBookingWithRefund,
} from "@/services/bookingService";
import { BookingDoc } from "@/types/firestore";
import StatusTimeline from "@/components/booking/StatusTimeline";
import SearchingWorkersRadar from "@/components/booking/SearchingWorkersRadar";
import BookingStatusBadge from "@/components/booking/BookingStatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";
import LiveBookingMap from "@/components/map/LiveBookingMap";

export default function BookingDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { user } = useAuth();
  const [booking, setBooking] = useState<BookingDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // OTP Verification state
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);

  // Countdown timer state (for legacy ₹10 cancellation flow)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [refundMessage, setRefundMessage] = useState<string | null>(null);

  // Real-Time Firestore `onSnapshot` Subscription on `bookings/{id}`
  useEffect(() => {
    if (!id) {
      notFound();
      return;
    }

    const unsubscribe = subscribeToBookingById(
      id,
      (liveBooking) => {
        if (!liveBooking) {
          setError("Booking not found.");
          setBooking(null);
        } else {
          setBooking(liveBooking);
          setError(null);
        }
        setLoading(false);
      },
      (err) => {
        setError(err.message || "Failed to connect to live booking updates.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [id]);

  // Parse createdAt into milliseconds safely
  const getCreatedAtMs = (val: unknown): number => {
    if (!val) return Date.now();
    if (
      typeof val === "object" &&
      val !== null &&
      "toDate" in val &&
      typeof (val as { toDate: () => Date }).toDate === "function"
    ) {
      return (val as { toDate: () => Date }).toDate().getTime();
    }
    if (val instanceof Date) return val.getTime();
    if (typeof val === "number") return val;
    if (
      typeof val === "object" &&
      val !== null &&
      "seconds" in val &&
      typeof (val as { seconds: number }).seconds === "number"
    ) {
      return (val as { seconds: number }).seconds * 1000;
    }
    const parsed = new Date(val as string).getTime();
    return isNaN(parsed) ? Date.now() : parsed;
  };

  // 10-Minute cancellation countdown timer (for legacy pre-paid platform fee bookings)
  useEffect(() => {
    if (!booking?.createdAt) return;

    const createdMs = getCreatedAtMs(booking.createdAt);

    const updateTimer = () => {
      const elapsedSec = Math.floor((Date.now() - createdMs) / 1000);
      const left = Math.max(0, 600 - elapsedSec);
      setRemainingSeconds(left);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [booking?.createdAt]);

  const formatCountdown = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const handleStatusUpdate = async (status: BookingDoc["status"]) => {
    if (!booking || actionLoading) return;
    setActionLoading(true);
    setError(null);
    const { error: updateError } = await updateBookingStatus(booking.id, status);
    if (updateError) {
      setError(updateError);
    }
    setActionLoading(false);
  };

  // Customer Doorstep Verification handler (New Broadcast OTP flow)
  const handleCustomerVerifyWorkerOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || actionLoading) return;
    const cleanOtp = otpInput.trim();
    if (cleanOtp.length !== 4) {
      setOtpError("Please enter the complete 4-digit Kaamigo OTP shared by the worker.");
      return;
    }

    setActionLoading(true);
    setOtpError(null);
    setOtpSuccess(null);

    const res = await verifyDoorstepOtp(booking.id, cleanOtp);
    if (!res.valid) {
      setOtpError(
        res.error ||
          "Wrong OTP! Worker verify nahi hua. Fake worker ho sakta hai — kripya entry na dein."
      );
    } else {
      setOtpSuccess("Worker Verified! Genuine Kaamigo Partner — Safe to Allow Entry.");
      setOtpInput("");
    }
    setActionLoading(false);
  };

  // Legacy Worker Verification handler (for older direct bookings using `startOtp`)
  const handleLegacyWorkerVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || !user || actionLoading) return;
    if (!otpInput || otpInput.trim().length !== 4) {
      setOtpError("Please enter the complete 4-digit code provided by the customer.");
      return;
    }

    setActionLoading(true);
    setOtpError(null);
    setOtpSuccess(null);

    const res = await verifyBookingOtp(booking.id, otpInput.trim(), user.uid);
    if (res.error) {
      setOtpError(res.error);
    } else {
      setOtpSuccess("OTP verified! Service is now in progress.");
    }
    setActionLoading(false);
  };

  const handleWorkerComplete = async () => {
    if (!booking || actionLoading) return;
    setActionLoading(true);
    const res = await completeBooking(booking.id);
    if (!res.success && res.error) {
      setError(res.error);
    }
    setActionLoading(false);
  };

  const handleCancelBooking = async () => {
    if (!booking || !user || actionLoading) return;

    const isPaidLegacy = Boolean(booking.platformFee && booking.platformFee > 0);
    const confirmMsg = isPaidLegacy
      ? remainingSeconds && remainingSeconds > 0
        ? "Cancel this booking now to receive a ₹5 refund directly into your Kaamigo Wallet?"
        : "The 10-minute refund window has expired. Cancelling now will not include a platform fee refund. Proceed?"
      : "Cancel this service request?";

    if (!window.confirm(confirmMsg)) return;

    setActionLoading(true);
    setError(null);

    if (isPaidLegacy) {
      const res = await cancelBookingWithRefund(booking.id, user.uid);
      if (res.error) {
        setError(res.error);
      } else {
        setRefundMessage(res.message);
      }
    } else {
      const { error: cancelErr } = await updateBookingStatus(booking.id, "cancelled");
      if (cancelErr) setError(cancelErr);
    }
    setActionLoading(false);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <div className="pt-24 pb-12">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
            <div className="h-8 w-48 bg-slate-200 rounded-lg animate-pulse" />
            <div className="h-72 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  if (!booking) {
    return (
      <main className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <div className="pt-28 pb-12">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Booking not found</h1>
            <p className="text-slate-600 mb-6">
              The booking you are looking for does not exist or has been removed.
            </p>
            <Link href="/categories">
              <Button variant="primary">Explore Categories</Button>
            </Link>
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  const isCustomer = user?.uid === booking.customerId;
  const isAssignedWorker = Boolean(user?.uid && booking.workerId && user.uid === booking.workerId);
  const isSearching = booking.status === "searching";
  const isAccepted = booking.status === "accepted" || booking.status === "confirmed";
  const isInProgress =
    booking.status === "in_progress" ||
    booking.status === "in-progress" ||
    (booking.otpVerified === true && booking.status !== "completed" && booking.status !== "cancelled");
  const isCompleted = booking.status === "completed";
  const hasDoorstepWorkerOtpFlow = Boolean(booking.verificationOtp) || booking.status === "searching";
  const canCancel =
    (isCustomer || !isAssignedWorker) &&
    (booking.status === "searching" ||
      booking.status === "pending" ||
      booking.status === "accepted" ||
      booking.status === "confirmed");

  const estimatedAmount = booking.estimatedPrice ?? booking.totalAmount ?? booking.amount ?? 299;

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />
      <div className="pt-24 pb-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Top Back Link */}
          <div className="flex items-center justify-between">
            <Link href={isAssignedWorker ? "/worker-dashboard" : "/customer-dashboard"}>
              <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                Back to Dashboard
              </Button>
            </Link>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>Live Real-Time Sync Active</span>
            </div>
          </div>

          {/* Refund Notification Alert */}
          <AnimatePresence>
            {(refundMessage || booking.refundStatus) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className={`rounded-2xl p-4 border flex items-start gap-3 ${
                  booking.refundStatus === "credited_to_wallet" ||
                  (booking.cancellationRefund && booking.cancellationRefund > 0)
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-amber-50 border-amber-200 text-amber-800"
                }`}
              >
                <Wallet className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm">
                    {booking.refundStatus === "credited_to_wallet" ||
                    (booking.cancellationRefund && booking.cancellationRefund > 0)
                      ? "₹5 Wallet Refund Processed!"
                      : "Booking Cancelled"}
                  </h4>
                  <p className="text-xs mt-0.5">
                    {refundMessage ||
                      (booking.refundStatus === "credited_to_wallet"
                        ? "₹5 has been credited to your Kaamigo Wallet balance."
                        : "Cancellation occurred after the 10-minute refund window.")}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ============================================================== */}
          {/* STATE 1: STATUS === 'searching' -> LIVE SEARCHING RADAR */}
          {/* ============================================================== */}
          {isSearching && (
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-5 h-5 text-orange-500 animate-pulse" />
                  <h2 className="font-bold text-slate-900 text-base sm:text-lg">
                    Broadcasting your {booking.categoryLabel || booking.service || "Service"} request
                    to verified workers nearby...
                  </h2>
                </div>
                <BookingStatusBadge status={booking.status} />
              </div>

              <SearchingWorkersRadar
                bookingId={booking.id}
                serviceCategory={booking.category || booking.service}
                serviceName={booking.categoryLabel || booking.service || booking.category || "Service"}
                coordinates={
                  booking.coordinates?.latitude && booking.coordinates?.longitude
                    ? {
                        latitude: booking.coordinates.latitude,
                        longitude: booking.coordinates.longitude,
                      }
                    : { latitude: 27.4924, longitude: 77.6737 }
                }
                address={`${booking.address || ""}${booking.city ? `, ${booking.city}` : ""}`}
                hideFooterActions={true}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* STATE 2: STATUS === 'accepted' -> WORKER ASSIGNED + DOORSTEP OTP CHECK */}
          {/* ============================================================== */}
          {isAccepted && !isAssignedWorker && (
            <div className="space-y-5">
              {/* Assigned Worker Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl p-6 border-2 border-emerald-400 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {booking.workerImage ? (
                        <img
                          src={booking.workerImage}
                          alt={booking.workerName || "Worker"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-7 h-7" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                          Verified Partner Assigned
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-orange-600 border border-orange-200">
                          {booking.categoryLabel || booking.service || booking.category}
                        </span>
                      </div>
                      <h2 className="text-xl font-extrabold text-slate-900">
                        {booking.workerName || "Assigned Professional"}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        ★ {booking.workerRating?.toFixed(1) || "4.9"} Rating • On the way to your
                        location ({booking.address || "your location"})
                      </p>
                    </div>
                  </div>

                  {booking.workerPhone && (
                    <a
                      href={`tel:${booking.workerPhone}`}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors flex-shrink-0"
                    >
                      <Phone className="w-4 h-4 text-emerald-400" />
                      Call Worker ({booking.workerPhone})
                    </a>
                  )}
                </div>
              </motion.div>

              {/* Doorstep Security Check Card (ONLY when broadcast OTP flow — NEVER reveals OTP here!) */}
              {hasDoorstepWorkerOtpFlow ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-2xl p-6 sm:p-7 border-2 border-orange-400 shadow-sm space-y-5"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 border border-orange-200 flex items-center justify-center flex-shrink-0">
                      <KeyRound className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-orange-600">
                        Doorstep Identity Verification
                      </span>
                      <h3 className="text-xl font-extrabold text-slate-900">
                        🛡️ Verify Worker OTP Before Entry
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                        Apni safety ke liye, jab worker aapke ghar pahuche toh unse{" "}
                        <strong>4-digit Kaamigo OTP</strong> puchein aur neeche enter karein. Galat
                        OTP hone par entry na dein.
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleCustomerVerifyWorkerOtp}
                    className="space-y-4 max-w-md"
                  >
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={otpInput}
                        onChange={(e) => {
                          setOtpError(null);
                          setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                        }}
                        placeholder="Enter 4-digit OTP"
                        className="flex-1 text-center text-2xl font-mono tracking-[0.4em] font-black py-3 px-4 rounded-xl border-2 border-slate-200 bg-[#F8FAFC] text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                        required
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        isLoading={actionLoading}
                        disabled={actionLoading || otpInput.length !== 4}
                        className="bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/20 whitespace-nowrap"
                      >
                        Verify Worker &amp; Start Job
                      </Button>
                    </div>

                    {otpError && (
                      <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-semibold flex items-start gap-2">
                        <ShieldAlert className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <span>{otpError}</span>
                      </div>
                    )}
                  </form>
                </motion.div>
              ) : (
                /* Legacy Direct Booking OTP Display (backwards compatibility) */
                booking.startOtp && (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-slate-900">Your 4-Digit Start OTP</h3>
                      <p className="text-xs text-slate-600">
                        Share this OTP with your worker when they arrive.
                      </p>
                    </div>
                    <div className="bg-white border-2 border-amber-400 rounded-xl px-5 py-2.5 font-mono text-3xl font-black tracking-[0.25em] text-amber-600">
                      {booking.startOtp}
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* STATE 3: STATUS === 'in_progress' (OTP VERIFIED) */}
          {/* ============================================================== */}
          {isInProgress && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950">
                    ✅ Worker Verified! Genuine Kaamigo Partner — Safe to Allow Entry.
                  </h2>
                  <p className="text-xs sm:text-sm text-emerald-800 mt-0.5">
                    {booking.workerName || "Partner"}&apos;s identity has been verified via Kaamigo
                    4-digit doorstep OTP. Work is currently in progress.
                  </p>
                </div>
              </div>

              {isAssignedWorker && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleWorkerComplete}
                  isLoading={actionLoading}
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex-shrink-0"
                >
                  Mark Job Completed
                </Button>
              )}
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* STATE 4: STATUS === 'completed' */}
          {/* ============================================================== */}
          {isCompleted && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white border-2 border-emerald-400 rounded-2xl p-6 sm:p-7 shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                      🎉 Job Completed
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      {booking.categoryLabel || booking.service} Completed Successfully
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Fulfilled by <strong>{booking.workerName || "Verified Partner"}</strong> • Pay
                      the worker directly in cash or UPI (0% Kaamigo commission).
                    </p>
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 text-right flex-shrink-0">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                    Service Amount
                  </span>
                  <span className="text-2xl font-black text-emerald-700 flex items-center justify-end">
                    <IndianRupee className="w-4 h-4 -mr-0.5" />
                    {estimatedAmount}
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* WORKER-ONLY VIEW ON /bookings/[id] */}
          {/* ============================================================== */}
          {isAssignedWorker && isAccepted && booking.verificationOtp && (
            <div className="bg-orange-50 border-2 border-orange-300 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Your Doorstep Verification OTP
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Share this 4-digit OTP with the customer at their doorstep so they can verify your
                  identity and start the job.
                </p>
              </div>
              <div className="bg-white border-2 border-orange-400 rounded-xl px-6 py-3 font-mono text-3xl font-black tracking-[0.3em] text-orange-600 text-center">
                {booking.verificationOtp}
              </div>
            </div>
          )}

          {isAssignedWorker && isAccepted && !booking.verificationOtp && booking.startOtp && (
            <div className="bg-white rounded-2xl p-6 border-2 border-orange-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-orange-500" />
                <h3 className="text-lg font-bold text-slate-900">Enter Customer OTP to Start</h3>
              </div>
              <form onSubmit={handleLegacyWorkerVerifyOtp} className="space-y-3 max-w-sm">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="Customer OTP"
                  className="w-full text-center text-2xl font-mono tracking-[0.4em] font-bold py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-900"
                  required
                />
                {otpError && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" />
                    {otpError}
                  </p>
                )}
                {otpSuccess && (
                  <p className="text-xs text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    {otpSuccess}
                  </p>
                )}
                <Button type="submit" variant="primary" isLoading={actionLoading} className="w-full">
                  Verify &amp; Start Job
                </Button>
              </form>
            </div>
          )}

          {/* ============================================================== */}
          {/* MAIN BOOKING DETAILS SUMMARY CARD */}
          {/* ============================================================== */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold font-heading text-slate-900 mb-1">
                  {booking.service || booking.category || "Service Request"}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 font-mono">
                  Booking #{booking.id.slice(0, 8)}
                  {booking.isBroadcast && (
                    <span className="ml-2 font-sans text-xs px-2.5 py-0.5 bg-orange-50 text-orange-600 border border-orange-200 font-semibold rounded-full">
                      Live Broadcast
                    </span>
                  )}
                </p>
              </div>
              <BookingStatusBadge status={booking.status} />
            </div>

            <StatusTimeline booking={booking} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
                <div className="w-10 h-10 bg-orange-50 border border-orange-100 rounded-xl flex items-center justify-center text-orange-600 flex-shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Customer</p>
                  <p className="font-bold text-slate-900 text-sm">
                    {booking.customerName || "Customer"}
                  </p>
                  {booking.customerPhone && (
                    <p className="text-xs text-slate-500">{booking.customerPhone}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
                <div className="w-10 h-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 flex-shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Assigned Worker</p>
                  <p className="font-bold text-slate-900 text-sm">
                    {booking.workerName || "Matching nearby workers..."}
                  </p>
                  {booking.workerPhone && (
                    <p className="text-xs text-emerald-700 font-semibold">{booking.workerPhone}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600 flex-shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Date &amp; Dispatch</p>
                  <p className="font-semibold text-slate-900 text-sm">
                    {booking.date || "Today"} • {booking.time || "Immediate"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 flex-shrink-0">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Estimated Service Fare</p>
                  <p className="font-bold text-slate-900 text-sm">
                    {formatCurrency(estimatedAmount)} (Direct Cash/UPI)
                  </p>
                </div>
              </div>

              {booking.address && (
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70 sm:col-span-2">
                  <div className="w-10 h-10 bg-orange-50 border border-orange-100 rounded-xl flex items-center justify-center text-orange-600 flex-shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Service Location</p>
                    <p className="font-semibold text-slate-900 text-sm">
                      {booking.address}
                      {booking.city && !booking.address.toLowerCase().includes(booking.city.toLowerCase())
                        ? `, ${booking.city}`
                        : ""}
                    </p>
                    {booking.landmark && (
                      <p className="text-xs text-slate-500 mt-0.5">Landmark: {booking.landmark}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {booking.description && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Problem Description
                </h3>
                <p className="text-sm text-slate-700 bg-[#F8FAFC] border border-slate-200/70 rounded-xl p-4">
                  {booking.description}
                </p>
              </div>
            )}

            {/* Map Location View (for non-searching states) */}
            {!isSearching && (
              <div className="space-y-2 pt-2">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-orange-500" />
                  Service Location Map
                </h4>
                <LiveBookingMap
                  selectedCategory={booking.category || booking.service}
                  initialCenter={
                    booking.coordinates?.latitude && booking.coordinates?.longitude
                      ? {
                          latitude: booking.coordinates.latitude,
                          longitude: booking.coordinates.longitude,
                        }
                      : undefined
                  }
                  selectedWorkerId={
                    booking.workerId && booking.workerId !== "broadcast"
                      ? booking.workerId
                      : undefined
                  }
                  height="240px"
                  radiusKm={5}
                  showCategoryPicker={false}
                  enableWorkerSearch={isAccepted}
                  isRadarActive={false}
                />
              </div>
            )}
          </div>

          {/* Cancel Request Control */}
          {canCancel && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center flex-shrink-0">
                  <Timer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Need to cancel?</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {booking.platformFee && booking.platformFee > 0 && remainingSeconds
                      ? `Cancel within ${formatCountdown(remainingSeconds)} to receive ₹5 refund to your Kaamigo Wallet.`
                      : "You can cancel this request anytime before work begins."}
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleCancelBooking}
                isLoading={actionLoading}
                className="border-red-200 text-red-600 hover:bg-red-50 whitespace-nowrap"
              >
                Cancel Booking
              </Button>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </main>
  );
}
