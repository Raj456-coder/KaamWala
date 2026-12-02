"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Radio,
  MapPin,
  CheckCircle2,
  XCircle,
  User,
  Phone,
  Star,
  Zap,
  ShieldCheck,
  KeyRound,
  Copy,
  Check,
  IndianRupee,
  Briefcase,
  History,
  Navigation,
  Clock,
  AlertCircle,
  ExternalLink,
  Power,
  Award,
  Wrench,
  Volume2,
  Loader2,
  Save,
  Settings,
} from "lucide-react";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import Button from "@/components/ui/Button";
import BookingStatusBadge from "@/components/booking/BookingStatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { useWorkerAlerts } from "@/context/WorkerAlertContext";
import { CATEGORIES, getCategoryBySlug } from "@/lib/data/categories";
import { completeBooking, normalizeCategorySlug } from "@/services/bookingService";
import { updateWorkerLocation, updateWorkerQuickSettings } from "@/services/firestoreService";

function formatBookingDate(dateVal: unknown): string {
  if (!dateVal) return "Today";
  try {
    let d: Date;
    if (dateVal instanceof Date) {
      d = dateVal;
    } else if (typeof dateVal === "object" && dateVal !== null && "toDate" in dateVal) {
      d = (dateVal as { toDate: () => Date }).toDate();
    } else if (typeof dateVal === "object" && dateVal !== null && "seconds" in dateVal) {
      d = new Date((dateVal as { seconds: number }).seconds * 1000);
    } else {
      d = new Date(String(dateVal));
    }
    if (isNaN(d.getTime())) return String(dateVal);
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(dateVal);
  }
}

function formatTimeAgo(dateVal: unknown): string {
  if (!dateVal) return "Just now";
  try {
    let ms: number;
    if (dateVal instanceof Date) {
      ms = dateVal.getTime();
    } else if (typeof dateVal === "object" && dateVal !== null && "toMillis" in dateVal) {
      ms = (dateVal as { toMillis: () => number }).toMillis();
    } else if (typeof dateVal === "object" && dateVal !== null && "seconds" in dateVal) {
      ms = (dateVal as { seconds: number }).seconds * 1000;
    } else {
      ms = new Date(String(dateVal)).getTime();
    }
    if (isNaN(ms)) return "Just now";
    const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return formatBookingDate(dateVal);
  } catch {
    return "Just now";
  }
}

function WorkerDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user,
    userProfile,
    workerProfile,
    activeMode,
    isWorker,
    loading: authLoading,
    refreshUserProfile,
  } = useAuth();
  const {
    nearbyRequests,
    workerBookings,
    isOnline,
    effectiveCategory,
    testAlertSound,
    toggleOnline,
    acceptJob,
    declineJob,
  } = useWorkerAlerts();

  const [activeTab, setActiveTab] = useState<"nearby" | "history" | "profile">("nearby");
  const [selectedSkill, setSelectedSkill] = useState<string>(effectiveCategory || "electrician");
  const [cityInput, setCityInput] = useState<string>(userProfile?.city || "Mathura");
  const [nameInput, setNameInput] = useState<string>(userProfile?.name || "");
  const [phoneInput, setPhoneInput] = useState<string>(userProfile?.phone || "");

  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [copiedOtpId, setCopiedOtpId] = useState<string | null>(null);
  const [updatingGps, setUpdatingGps] = useState<boolean>(false);

  // Mode redirect guards: only stay on /worker-dashboard while in Worker Mode
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login?redirect=/worker-dashboard");
    } else if (!authLoading && user && activeMode !== "worker" && !isWorker) {
      router.replace("/customer-dashboard");
    }
  }, [authLoading, user, activeMode, isWorker, router]);

  // Sync URL query param `?tab=` with dashboard tabs & active panel
  useEffect(() => {
    const tabParam = searchParams?.get("tab");
    if (tabParam === "nearby") setActiveTab("nearby");
    else if (tabParam === "history") setActiveTab("history");
    else if (tabParam === "profile") setActiveTab("profile");
    else if (tabParam === "active") {
      setActiveTab("nearby");
      if (typeof window !== "undefined") {
        const el = document.getElementById("active-job-control-panel");
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [searchParams]);

  // Sync local form state when profile updates
  useEffect(() => {
    if (effectiveCategory) setSelectedSkill(effectiveCategory);
  }, [effectiveCategory]);

  useEffect(() => {
    if (userProfile?.name) setNameInput((prev) => prev || userProfile.name);
    if (userProfile?.phone) setPhoneInput((prev) => prev || userProfile.phone || "");
    if (userProfile?.city) setCityInput(userProfile.city);
  }, [userProfile?.name, userProfile?.phone, userProfile?.city]);

  // Derived active & completed bookings (real-time via WorkerAlertContext)
  const activeJobs = useMemo(
    () =>
      workerBookings.filter(
        (b) =>
          b.status === "accepted" ||
          b.status === "in_progress" ||
          b.status === "in-progress" ||
          b.status === "confirmed"
      ),
    [workerBookings]
  );

  const completedJobs = useMemo(
    () => workerBookings.filter((b) => b.status === "completed"),
    [workerBookings]
  );

  const totalEarnings = useMemo(
    () =>
      completedJobs.reduce(
        (sum, b) => sum + (b.estimatedPrice ?? b.earnings ?? b.totalAmount ?? b.amount ?? 0),
        0
      ),
    [completedJobs]
  );

  const verifiedRating =
    workerProfile?.rating && workerProfile.rating > 0 ? workerProfile.rating.toFixed(1) : "4.9";

  const workerDisplayName =
    userProfile?.name || workerProfile?.personalInfo?.fullName || user?.displayName || "Partner";
  const categoryMeta = getCategoryBySlug(selectedSkill);
  const savedCategoryInDb = normalizeCategorySlug(
    userProfile?.category || workerProfile?.categorySlug || workerProfile?.category || ""
  );

  const showNotice = (type: "success" | "error", text: string) => {
    setFeedbackBanner({ type, text });
    setTimeout(() => setFeedbackBanner(null), 5000);
  };

  // Save skill category & profile info directly to Firestore (`users` + `workers`)
  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!user?.uid) return;

    const catObj = getCategoryBySlug(selectedSkill);
    setSavingSettings(true);

    const { error } = await updateWorkerQuickSettings(user.uid, {
      category: selectedSkill,
      professionName: catObj?.name || selectedSkill,
      city: cityInput.trim() || "Mathura",
      name: nameInput.trim() || workerDisplayName,
      phone: phoneInput.trim(),
      isOnline,
    });

    setSavingSettings(false);

    if (error) {
      showNotice("error", error);
    } else {
      showNotice(
        "success",
        `Saved! You are set as ${catObj?.name || selectedSkill} in ${cityInput.trim() || "Mathura"} and ready for live alerts.`
      );
      refreshUserProfile().catch(() => { });
    }
  };

  const handleAcceptClick = async (jobId: string) => {
    const job = nearbyRequests.find((j) => j.id === jobId);
    if (!job) return;
    setActionLoadingId(jobId);
    const res = await acceptJob(job);
    setActionLoadingId(null);
    if (!res.success && res.error) {
      showNotice("error", res.error);
    }
  };

  const handleDeclineClick = async (jobId: string) => {
    setActionLoadingId(jobId);
    await declineJob(jobId);
    setActionLoadingId(null);
  };

  const handleCompleteJob = async (bookingId: string) => {
    setActionLoadingId(bookingId);
    const res = await completeBooking(bookingId);
    setActionLoadingId(null);

    if (!res.success) {
      showNotice("error", res.error || "Failed to mark job completed.");
    } else {
      showNotice("success", "Job marked as completed! Earnings updated automatically.");
    }
  };

  const handleCopyOtp = (bookingId: string, otp: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(otp);
      setCopiedOtpId(bookingId);
      setTimeout(() => setCopiedOtpId(null), 2000);
    }
  };

  const handleSyncGps = () => {
    if (!user?.uid || !navigator.geolocation) {
      showNotice("error", "Geolocation is not supported by your browser.");
      return;
    }

    setUpdatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { error } = await updateWorkerLocation(user.uid, {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          city: cityInput.trim() || "Mathura",
        });
        setUpdatingGps(false);
        if (error) {
          showNotice("error", error);
        } else {
          showNotice("success", "Live GPS location synced with nearby dispatch radar.");
        }
      },
      (err) => {
        setUpdatingGps(false);
        showNotice("error", `Location error: ${err.message}`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (authLoading) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </main>
    );
  }

  if (!user || (activeMode !== "worker" && !isWorker)) return null;

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between text-[#0F172A] overflow-x-clip">
      <Navbar />

      <div className="pt-24 pb-16 flex-grow">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* ============================================================== */}
          {/* 1. TOP DUTY & SKILL CONTROL BANNER */}
          {/* ============================================================== */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              {/* Partner Identity & Status */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-orange-50 text-orange-600 border border-orange-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-orange-500" />
                    Verified Partner Mode
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-900 text-white">
                    <Zap className="w-3 h-3 text-orange-400" />
                    {categoryMeta?.name || selectedSkill}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    <MapPin className="w-3 h-3 text-orange-500" />
                    {cityInput || "Mathura"}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-slate-900">
                  {workerDisplayName}
                </h1>

                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  {isOnline ? (
                    <span className="inline-flex items-center gap-2 font-bold text-emerald-700">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                      </span>
                      ONLINE (Receiving Live {categoryMeta?.name || selectedSkill} Requests)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 font-semibold text-slate-500">
                      <span className="inline-flex rounded-full h-2.5 w-2.5 bg-slate-400" />
                      OFFLINE (Duty Paused — Switch Online to receive bookings)
                    </span>
                  )}
                </div>
              </div>

              {/* Duty Switch + Test Sound + GPS Sync */}
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={testAlertSound}
                  leftIcon={<Volume2 className="w-4 h-4 text-orange-500" />}
                  className="border-slate-200 text-slate-700 hover:bg-orange-50 hover:border-orange-200"
                >
                  Test Sound / Enable Alerts
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSyncGps}
                  isLoading={updatingGps}
                  leftIcon={<Navigation className="w-4 h-4 text-emerald-600" />}
                  className="border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Sync GPS
                </Button>

                <button
                  type="button"
                  onClick={toggleOnline}
                  role="switch"
                  aria-checked={isOnline}
                  className={`inline-flex items-center gap-3 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer border shadow-xs ${isOnline
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-emerald-600/20"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                    }`}
                >
                  <Power className="w-4 h-4" />
                  <span>{isOnline ? "ONLINE" : "OFFLINE"}</span>
                  <span
                    className={`w-9 h-5 rounded-full relative transition-colors flex items-center px-0.5 ${isOnline ? "bg-emerald-800/60" : "bg-slate-300"
                      }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${isOnline ? "translate-x-4" : "translate-x-0"
                        }`}
                    />
                  </span>
                </button>
              </div>
            </div>

            {/* Quick Skill / Category Selector Dropdown + Save Button */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-700">
                <Wrench className="w-4 h-4 text-orange-500 flex-shrink-0" />
                <span>
                  {!savedCategoryInDb ? (
                    <strong className="text-orange-600">
                      Confirm your primary service skill (default: Electrician):
                    </strong>
                  ) : (
                    <span className="font-semibold">Your Active Service Skill:</span>
                  )}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedSkill}
                  onChange={(e) => setSelectedSkill(e.target.value)}
                  aria-label="Select worker skill category"
                  className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#F8FAFC] border border-slate-200 text-slate-900 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name} ({c.localName})
                    </option>
                  ))}
                </select>

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handleSaveSettings()}
                  isLoading={savingSettings}
                  leftIcon={<Save className="w-3.5 h-3.5" />}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-bold"
                >
                  Save Skill
                </Button>
              </div>
            </div>
          </div>

          {/* Feedback Banner */}
          {feedbackBanner && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-xl p-3.5 border text-sm font-medium flex items-center justify-between gap-3 ${feedbackBanner.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
                }`}
            >
              <span className="flex items-center gap-2">
                {feedbackBanner.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                )}
                {feedbackBanner.text}
              </span>
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                className="text-xs font-bold hover:underline"
              >
                Dismiss
              </button>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* 2. 4 LIVE KPI CARDS */}
          {/* ============================================================== */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Completed Bookings
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{completedJobs.length}</p>
              <p className="text-xs text-slate-500 mt-1">Completed successfully</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Active Jobs
                </span>
                <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center">
                  <Briefcase className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-orange-600">{activeJobs.length}</p>
              <p className="text-xs text-slate-500 mt-1">Accepted or in progress</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Total Earnings
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
                  <IndianRupee className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-emerald-600">
                ₹{totalEarnings.toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-slate-500 mt-1">0% platform commission</p>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Partner Rating
                </span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 border border-amber-100 flex items-center justify-center">
                  <Star className="w-4 h-4 fill-amber-500" />
                </div>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">{verifiedRating} ★</p>
              <p className="text-xs text-slate-500 mt-1">Verified partner badge</p>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 3. ACTIVE JOB & DOORSTEP OTP PANEL */}
          {/* ============================================================== */}
          {activeJobs.length > 0 && (
            <section id="active-job-control-panel" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold font-heading text-slate-900 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-orange-500" />
                  Active Job &amp; Doorstep OTP Panel
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700">
                    {activeJobs.length} Active
                  </span>
                </h2>
              </div>

              <div className="space-y-4">
                {activeJobs.map((job) => {
                  const isVerifiedWork =
                    job.status === "in_progress" ||
                    job.status === "in-progress" ||
                    job.otpVerified === true;
                  const workerOtp = job.verificationOtp || "";
                  const otpDigits = workerOtp.padEnd(4, " ").slice(0, 4).split("");
                  const problemText = job.problemDescription || job.description;
                  const payout = job.estimatedPrice ?? job.totalAmount ?? job.amount ?? 250;

                  return (
                    <div
                      key={job.id}
                      className={`bg-white rounded-2xl p-6 border-2 shadow-sm transition-all ${isVerifiedWork ? "border-emerald-400" : "border-orange-400"
                        }`}
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                        {/* Left Column: Customer & Address Details */}
                        <div className="lg:col-span-7 space-y-4">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-orange-600 border border-orange-200">
                              {job.categoryLabel || job.service || job.category}
                            </span>
                            <BookingStatusBadge status={job.status} />
                            <span className="text-xs font-mono text-slate-400">
                              #{job.id.slice(0, 8)}
                            </span>
                          </div>

                          <div>
                            <h3 className="text-xl font-extrabold text-slate-900">
                              Customer: {job.customerName || "Local Customer"}
                            </h3>
                            <p className="text-sm text-slate-700 mt-1.5 flex items-start gap-1.5 font-medium">
                              <MapPin className="w-4 h-4 text-orange-500 flex-shrink-0 mt-0.5" />
                              <span>
                                {job.address || "Address provided"}
                                {job.city && !job.address?.toLowerCase().includes(job.city.toLowerCase())
                                  ? `, ${job.city}`
                                  : ""}
                                {job.landmark ? ` — Near ${job.landmark}` : ""}
                              </span>
                            </p>
                          </div>

                          {problemText && (
                            <div className="bg-[#F8FAFC] rounded-xl p-3.5 border border-slate-200 text-xs sm:text-sm text-slate-700">
                              <span className="font-bold text-slate-900 block mb-0.5">
                                Problem Description:
                              </span>
                              {problemText}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            {job.customerPhone && (
                              <a
                                href={`tel:${job.customerPhone}`}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition-colors"
                              >
                                <Phone className="w-4 h-4 text-emerald-400" />
                                Call Customer ({job.customerPhone})
                              </a>
                            )}

                            <Link
                              href={`/bookings/${job.id}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors"
                            >
                              <span>Track Live Page</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>

                            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                              Est. Payout: ₹{payout}
                            </span>
                          </div>
                        </div>

                        {/* Right Column: Doorstep Verification OTP Card OR Complete Action */}
                        <div className="lg:col-span-5">
                          {!isVerifiedWork ? (
                            <div className="bg-gradient-to-br from-orange-50 via-amber-50 to-orange-50 border-2 border-orange-300 rounded-2xl p-5 text-center space-y-3.5">
                              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-orange-200 text-[11px] font-extrabold uppercase tracking-wider text-orange-600">
                                <KeyRound className="w-3.5 h-3.5" />
                                4-Digit Verification OTP
                              </div>

                              {workerOtp ? (
                                <>
                                  {/* Bold Spaced OTP Boxes: [ 4 ] [ 8 ] [ 2 ] [ 9 ] */}
                                  <div className="flex items-center justify-center gap-2">
                                    {otpDigits.map((digit, idx) => (
                                      <div
                                        key={idx}
                                        className="w-12 h-14 bg-white border-2 border-orange-400 rounded-xl flex items-center justify-center font-mono text-3xl font-black text-slate-900 shadow-xs"
                                      >
                                        {digit}
                                      </div>
                                    ))}
                                    <button
                                      type="button"
                                      onClick={() => handleCopyOtp(job.id, workerOtp)}
                                      className="p-2.5 rounded-xl bg-white border border-slate-200 hover:border-orange-300 text-slate-600 hover:text-orange-600 transition-colors ml-1"
                                      title="Copy OTP"
                                    >
                                      {copiedOtpId === job.id ? (
                                        <Check className="w-4 h-4 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-4 h-4" />
                                      )}
                                    </button>
                                  </div>

                                  <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                                    Customer ke ghar pahunchne par yeh 4-digit OTP customer ko
                                    batayein. Jab customer OTP verify kar dega tabhi kaam shuru
                                    hoga.
                                  </p>

                                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 border border-amber-200 text-[11px] font-bold text-amber-900">
                                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                                    Waiting for Customer to verify OTP...
                                  </div>
                                </>
                              ) : (
                                <p className="text-xs text-slate-600">
                                  Visit the Track Live Page to verify start OTP.
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-5 text-center space-y-4">
                              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-600/20">
                                <ShieldCheck className="w-6 h-6" />
                              </div>
                              <div>
                                <h4 className="font-extrabold text-emerald-950 text-base">
                                  Identity Verified by Customer! Safe Entry Confirmed — Work In
                                  Progress.
                                </h4>
                                <p className="text-xs text-emerald-800 mt-1">
                                  Collect your 100% direct cash/UPI payment upon job completion.
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant="primary"
                                size="lg"
                                onClick={() => handleCompleteJob(job.id)}
                                isLoading={actionLoadingId === job.id}
                                leftIcon={<CheckCircle2 className="w-5 h-5" />}
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-600/20"
                              >
                                Mark Job as Completed
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ============================================================== */}
          {/* 4. LIVE TABS: NEARBY REQUESTS | COMPLETED HISTORY | EARNINGS & PROFILE */}
          {/* ============================================================== */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Tab Navigation Bar */}
            <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 px-5 pt-4 bg-[#F8FAFC]/60 scrollbar-none">
              <button
                type="button"
                onClick={() => setActiveTab("nearby")}
                className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 cursor-pointer ${activeTab === "nearby"
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-slate-500 hover:text-slate-900"
                  }`}
              >
                <Radio className={`w-4 h-4 ${isOnline ? "animate-pulse text-emerald-500" : ""}`} />
                <span>Nearby Requests</span>
                {nearbyRequests.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-orange-500 text-white">
                    {nearbyRequests.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("history")}
                className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 cursor-pointer ${activeTab === "history"
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-slate-500 hover:text-slate-900"
                  }`}
              >
                <History className="w-4 h-4" />
                <span>Completed Bookings &amp; History</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-200 text-slate-700">
                  {completedJobs.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-2 cursor-pointer ${activeTab === "profile"
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-slate-500 hover:text-slate-900"
                  }`}
              >
                <Settings className="w-4 h-4" />
                <span>Earnings &amp; Profile Settings</span>
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {/* TAB 1: NEARBY REQUESTS (LIVE FEED) */}
              {activeTab === "nearby" && (
                !isOnline ? (
                  <div className="text-center py-12 space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <Power className="w-7 h-7" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">Duty Paused (Offline)</h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                      Switch your status to <strong>ONLINE</strong> above to receive live{" "}
                      <strong>{categoryMeta?.name || selectedSkill}</strong> customer requests.
                    </p>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={toggleOnline}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    >
                      Go Online Now
                    </Button>
                  </div>
                ) : nearbyRequests.length === 0 ? (
                  <div className="text-center py-12 space-y-3 bg-[#F8FAFC] rounded-2xl border border-dashed border-slate-200">
                    <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto relative">
                      <span className="animate-ping absolute inline-flex h-10 w-10 rounded-full bg-emerald-400 opacity-30" />
                      <Radio className="w-6 h-6 relative" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Listening for nearby {categoryMeta?.name || selectedSkill} jobs in{" "}
                      {cityInput || "Mathura"}...
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                      When a customer books a {categoryMeta?.name || selectedSkill} nearby, a
                      Rapido-style alert popup with chime will ring automatically here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {nearbyRequests.map((job) => (
                      <div
                        key={job.id}
                        className="rounded-2xl p-5 border-2 border-orange-200 bg-orange-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-orange-300 transition-colors"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-500 text-white">
                              ⚡ {job.categoryLabel || job.service || job.category}
                            </span>
                            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                              Est. ₹{job.estimatedPrice ?? job.totalAmount ?? 250}
                            </span>
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {formatTimeAgo(job.createdAt)}
                            </span>
                          </div>

                          <h4 className="font-bold text-lg text-slate-900">
                            {job.customerName || "Local Customer"}
                          </h4>

                          <p className="text-xs sm:text-sm text-slate-700 font-medium flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-orange-500 flex-shrink-0" />
                            <span>
                              {job.address}
                              {job.landmark ? ` (Near ${job.landmark})` : ""}
                              {job.city ? `, ${job.city}` : ""}
                            </span>
                          </p>

                          {(job.problemDescription || job.description) && (
                            <p className="text-xs text-slate-600 bg-white/80 px-3 py-1.5 rounded-lg border border-slate-200/70 inline-block">
                              &ldquo;{job.problemDescription || job.description}&rdquo;
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeclineClick(job.id)}
                            disabled={actionLoadingId === job.id}
                            leftIcon={<XCircle className="w-4 h-4 text-red-500" />}
                            className="border-red-200 text-red-600 hover:bg-red-50 font-semibold"
                          >
                            Decline
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            onClick={() => handleAcceptClick(job.id)}
                            isLoading={actionLoadingId === job.id}
                            leftIcon={<CheckCircle2 className="w-4 h-4" />}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm"
                          >
                            Accept Job
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {/* TAB 2: COMPLETED BOOKINGS & HISTORY */}
              {activeTab === "history" && (
                completedJobs.length === 0 ? (
                  <div className="text-center py-12 space-y-2">
                    <Award className="w-10 h-10 text-slate-300 mx-auto" />
                    <h3 className="text-base font-bold text-slate-900">
                      No Completed Bookings Yet
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                      Jobs verified with doorstep OTP and completed will show here with full payout
                      details.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                          <th className="py-3 px-3">Date</th>
                          <th className="py-3 px-3">Customer Name</th>
                          <th className="py-3 px-3">Location</th>
                          <th className="py-3 px-3">Service</th>
                          <th className="py-3 px-3">Status</th>
                          <th className="py-3 px-3 text-right">Amount Earned</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {completedJobs.map((job) => (
                          <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                              {formatBookingDate(job.completedAt || job.date || job.createdAt)}
                            </td>
                            <td className="py-3.5 px-3 font-bold text-slate-900">
                              {job.customerName || "Customer"}
                            </td>
                            <td className="py-3.5 px-3 text-xs text-slate-600 max-w-xs truncate">
                              {job.address || job.city || "Mathura"}
                            </td>
                            <td className="py-3.5 px-3 text-xs font-semibold text-slate-700">
                              <Link
                                href={`/bookings/${job.id}`}
                                className="text-orange-600 hover:underline"
                              >
                                {job.categoryLabel || job.service || job.category}
                              </Link>
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <ShieldCheck className="w-3 h-3" />
                                Verified &amp; Completed
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-right font-extrabold text-emerald-700 whitespace-nowrap">
                              ₹
                              {(
                                job.estimatedPrice ??
                                job.earnings ??
                                job.totalAmount ??
                                job.amount ??
                                0
                              ).toLocaleString("en-IN")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {/* TAB 3: EARNINGS & PROFILE SETTINGS */}
              {activeTab === "profile" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Profile Edit Form */}
                  <form
                    onSubmit={handleSaveSettings}
                    className="lg:col-span-7 space-y-4 bg-[#F8FAFC] p-5 rounded-2xl border border-slate-200"
                  >
                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <User className="w-4 h-4 text-orange-500" />
                      Partner Profile &amp; Dispatch Settings
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          placeholder="Partner Name"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Phone Number (For Customer Calls)
                        </label>
                        <input
                          type="tel"
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Primary Service Category
                        </label>
                        <select
                          value={selectedSkill}
                          onChange={(e) => setSelectedSkill(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 focus:border-orange-500 focus:outline-none"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c.slug} value={c.slug}>
                              {c.name} ({c.localName})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Operating City
                        </label>
                        <input
                          type="text"
                          value={cityInput}
                          onChange={(e) => setCityInput(e.target.value)}
                          placeholder="Mathura"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <Link
                        href="/become-worker"
                        className="text-xs font-bold text-orange-600 hover:underline"
                      >
                        Upload KYC Documents &amp; Full Verification →
                      </Link>
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        isLoading={savingSettings}
                        leftIcon={<Save className="w-4 h-4" />}
                        className="bg-orange-500 hover:bg-orange-600 text-white font-bold"
                      >
                        Save Partner Settings
                      </Button>
                    </div>
                  </form>

                  {/* 0% Commission Earnings Summary Card */}
                  <div className="lg:col-span-5 bg-gradient-to-br from-emerald-50 to-teal-50 p-6 rounded-2xl border border-emerald-200 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                        <IndianRupee className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-emerald-950 text-base">
                          100% Zero-Commission Earnings
                        </h3>
                        <p className="text-xs text-emerald-700">
                          Every rupee you earn goes straight to you
                        </p>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl p-4 border border-emerald-200 space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Total Lifetime Earnings</span>
                        <span className="font-extrabold text-emerald-700">
                          ₹{totalEarnings.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Platform Commission Cut</span>
                        <span className="font-bold text-emerald-600">₹0 (0%)</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Experience</span>
                        <span className="font-semibold text-slate-900">
                          {workerProfile?.professionalInfo?.experience || 2}+ Years
                        </span>
                      </div>
                    </div>

                    <Link href="/subscriptions" className="block">
                      <Button type="button" variant="outline" size="sm" className="w-full bg-white">
                        Manage Partner Plans
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}

export default function WorkerDashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        </main>
      }
    >
      <WorkerDashboardContent />
    </Suspense>
  );
}
