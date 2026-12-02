"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ConfirmationResult } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { Phone, KeyRound, ArrowRight, RefreshCw, AlertCircle, CheckCircle2, User as UserIcon, Wrench } from "lucide-react";
import Button from "@/components/ui/Button";
import { AppRoleMode } from "@/types/firestore";
import { CATEGORIES } from "@/lib/data/categories";
import { db } from "@/lib/firebase";
import {
  sendMobileOtp,
  verifyMobileOtp,
  signInWithGoogleSmart,
  clearRecaptchaVerifier,
} from "@/services/authService";
import { updateWorkerQuickSettings } from "@/services/firestoreService";
import { useAuth } from "@/hooks/useAuth";

interface MobileOtpAuthBoxProps {
  selectedRole: AppRoleMode;
  onSuccessRedirect?: (mode: AppRoleMode, uid: string) => void;
  defaultName?: string;
  redirectAfterCustomer?: string;
  isRegisterFlow?: boolean;
}

export default function MobileOtpAuthBox({
  selectedRole,
  onSuccessRedirect,
  defaultName = "",
  redirectAfterCustomer = "/",
  isRegisterFlow = false,
}: MobileOtpAuthBoxProps) {
  const router = useRouter();
  const { refreshUserProfile } = useAuth();

  const [phoneInput, setPhoneInput] = useState("");
  const [nameInput, setNameInput] = useState(defaultName);
  const [otpInput, setOtpInput] = useState("");
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [normalizedPhoneShown, setNormalizedPhoneShown] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  // Quick 1-step name/skill completion only for brand-new mobile users without a name
  const [needsQuickProfile, setNeedsQuickProfile] = useState<{
    uid: string;
    mode: AppRoleMode;
  } | null>(null);
  const [quickName, setQuickName] = useState("");
  const [quickSkill, setQuickSkill] = useState("electrician");

  useEffect(() => {
    if (defaultName && !nameInput) {
      setNameInput(defaultName);
    }
  }, [defaultName, nameInput]);

  useEffect(() => {
    return () => {
      clearRecaptchaVerifier("recaptcha-container");
    };
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setInterval(() => {
      setResendTimer((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resendTimer]);

  const finishRoute = async (uid: string, mode: AppRoleMode) => {
    await refreshUserProfile().catch(() => {});
    if (onSuccessRedirect) {
      onSuccessRedirect(mode, uid);
      return;
    }
    const target = mode === "worker" ? "/worker-dashboard" : redirectAfterCustomer || "/";
    router.replace(target);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setInfoNotice(null);
    setLoading(true);

    const res = await sendMobileOtp(phoneInput, "recaptcha-container");
    setLoading(false);

    if (res.error || !res.confirmationResult) {
      setError(res.error?.message || "Failed to send SMS OTP.");
      return;
    }

    setConfirmationResult(res.confirmationResult);
    setNormalizedPhoneShown(res.normalizedPhone);
    setResendTimer(30);
    setInfoNotice(`6-digit OTP sent to ${res.normalizedPhone}`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setError(null);
    setLoading(true);

    const res = await verifyMobileOtp(confirmationResult, otpInput, selectedRole, {
      name: nameInput.trim(),
      category: selectedRole === "worker" ? "electrician" : undefined,
      city: "Mathura",
    });

    setLoading(false);

    if (res.error || !res.user) {
      setError(res.error?.message || "Could not verify OTP.");
      return;
    }

    // Prompt quick 1-field Name + Skill completion if brand-new user didn't enter a name
    if (res.isNewProfile && !nameInput.trim()) {
      setNeedsQuickProfile({ uid: res.user.uid, mode: res.activeMode });
      return;
    }

    await finishRoute(res.user.uid, res.activeMode);
  };

  const handleCompleteQuickProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!needsQuickProfile) return;
    const cleanName = quickName.trim();
    if (!cleanName) {
      setError("Please enter your full name to continue.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (db) {
        await setDoc(
          doc(db, "users", needsQuickProfile.uid),
          { name: cleanName, updatedAt: new Date() },
          { merge: true }
        );
        if (needsQuickProfile.mode === "customer") {
          await setDoc(
            doc(db, "customers", needsQuickProfile.uid),
            { name: cleanName, updatedAt: new Date() },
            { merge: true }
          );
        }
      }
      if (needsQuickProfile.mode === "worker") {
        await updateWorkerQuickSettings(needsQuickProfile.uid, {
          name: cleanName,
          category: quickSkill,
          professionName: CATEGORIES.find((c) => c.slug === quickSkill)?.name || "Electrician",
        });
      }
      await finishRoute(needsQuickProfile.uid, needsQuickProfile.mode);
    } catch {
      setError("Could not save profile details, redirecting anyway...");
      await finishRoute(needsQuickProfile.uid, needsQuickProfile.mode);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setInfoNotice(null);
    setGoogleLoading(true);

    const res = await signInWithGoogleSmart(selectedRole, redirectAfterCustomer);
    setGoogleLoading(false);

    if (res.redirected) {
      setInfoNotice("Continuing with Google Sign-In...");
      return;
    }

    if (res.error || !res.user) {
      setError(res.error?.message || "Google authentication failed.");
      return;
    }

    await finishRoute(res.user.uid, res.activeMode || selectedRole);
  };

  if (needsQuickProfile) {
    return (
      <form onSubmit={handleCompleteQuickProfile} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>Mobile verified! Complete your {needsQuickProfile.mode === "worker" ? "Partner" : "Customer"} details once.</span>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
            Your Full Name
          </label>
          <div className="relative">
            <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              placeholder="e.g. Rajat Agrawal"
              className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:border-orange-500 focus:outline-none"
              required
            />
          </div>
        </div>

        {needsQuickProfile.mode === "worker" && (
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Primary Work Skill
            </label>
            <div className="relative">
              <Wrench className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <select
                value={quickSkill}
                onChange={(e) => setQuickSkill(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:border-orange-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={loading}
          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold"
          rightIcon={<ArrowRight className="w-4 h-4" />}
        >
          Finish &amp; Open {needsQuickProfile.mode === "worker" ? "Partner Dashboard" : "Kaamigo"}
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      {/* Persistent invisible reCAPTCHA container */}
      <div id="recaptcha-container" />

      {!confirmationResult ? (
        <form onSubmit={handleSendOtp} className="space-y-4">
          {isRegisterFlow && (
            <div>
              <label htmlFor="mobile-flow-name" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Full Name (Optional for existing numbers)
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="mobile-flow-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full pl-10 pr-4 py-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-sm text-[#0F172A] focus:bg-white focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="mobile-otp-phone" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Indian Mobile Number
            </label>
            <div className="flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC] focus-within:bg-white focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/20 overflow-hidden">
              <span className="px-3.5 py-3 text-sm font-bold text-slate-700 bg-slate-100 border-r border-slate-200 flex items-center gap-1.5 flex-shrink-0">
                <Phone className="w-3.5 h-3.5 text-orange-500" />
                +91
              </span>
              <input
                id="mobile-otp-phone"
                type="tel"
                inputMode="numeric"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="98765 43210"
                className="w-full px-3.5 py-3 bg-transparent text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
                autoComplete="tel"
                required
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              One mobile number accesses BOTH your Customer &amp; Worker modes seamlessly.
            </p>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={loading}
            disabled={loading || googleLoading}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold"
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            {loading ? "Sending OTP..." : "Send OTP"}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <span>
              OTP sent to <strong className="text-[#0F172A]">{normalizedPhoneShown}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setConfirmationResult(null);
                setOtpInput("");
                clearRecaptchaVerifier("recaptcha-container");
              }}
              className="text-orange-600 font-semibold hover:underline"
            >
              Change
            </button>
          </div>

          <div>
            <label htmlFor="mobile-otp-code" className="block text-sm font-medium text-[#0F172A] mb-1.5">
              Enter 6-Digit SMS OTP
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-orange-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="mobile-otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="• • • • • •"
                className="w-full pl-10 pr-4 py-3 text-center text-xl font-mono tracking-[0.4em] font-bold bg-[#F8FAFC] border border-slate-200 rounded-xl text-[#0F172A] focus:bg-white focus:border-orange-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={loading}
            disabled={loading || otpInput.length !== 6}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold"
            rightIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            {loading
              ? "Verifying..."
              : `Verify & Continue as ${selectedRole === "worker" ? "Worker" : "Customer"}`}
          </Button>

          <div className="text-center">
            <button
              type="button"
              disabled={resendTimer > 0 || loading}
              onClick={() => handleSendOtp()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 disabled:text-slate-400 hover:underline"
            >
              <RefreshCw className="w-3 h-3" />
              {resendTimer > 0 ? `Resend OTP in ${resendTimer}s` : "Resend OTP"}
            </button>
          </div>
        </form>
      )}

      {infoNotice && !error && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{infoNotice}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="relative my-3">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200" />
        </div>
        <div className="relative flex justify-center">
          <span className="px-3 bg-white text-slate-400 text-xs font-medium">OR</span>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full border-slate-300 hover:border-orange-400 text-[#0F172A] font-semibold"
        leftIcon={<span className="text-base font-bold">G</span>}
        onClick={handleGoogleLogin}
        isLoading={googleLoading}
        disabled={loading || googleLoading}
      >
        {googleLoading
          ? "Connecting Google..."
          : `Continue with Google (${selectedRole === "worker" ? "Worker" : "Customer"})`}
      </Button>
    </div>
  );
}
