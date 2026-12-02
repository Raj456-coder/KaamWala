"use client";

import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  ShieldCheck,
  Zap,
  Clock,
  Phone,
  Users,
  Briefcase,
} from "lucide-react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import {
  loginUser,
  resolveUserAccessState,
  unlockRoleForUser,
  signInWithGoogleSmart,
} from "@/services/authService";
import { useAuth } from "@/hooks/useAuth";
import { AppRoleMode } from "@/types/firestore";
import MobileOtpAuthBox from "@/components/auth/MobileOtpAuthBox";

export default function LoginPage() {
  const { user, loading, error: authContextError } = useAuth();
  const [selectedRole, setSelectedRole] = useState<AppRoleMode>("customer");
  const [authTab, setAuthTab] = useState<"mobile" | "email">("mobile");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"error" | "success">("error");
  const [targetRoleParam, setTargetRoleParam] = useState<AppRoleMode | null>(null);
  const [redirectUrlParam, setRedirectUrlParam] = useState<string>("");

  const getPostLoginRedirect = useCallback(
    (resolvedRole: string | null, mode?: AppRoleMode | null) => {
      const cleanRole = (resolvedRole || "").toLowerCase().trim();
      if (cleanRole === "admin") return "/admin";
      const effectiveMode: AppRoleMode | null =
        mode === "worker" || mode === "customer"
          ? mode
          : cleanRole === "worker"
            ? "worker"
            : cleanRole === "customer"
              ? "customer"
              : null;

      if (effectiveMode === "worker") return "/worker-dashboard";
      if (effectiveMode === "customer") {
        if (redirectUrlParam && redirectUrlParam.startsWith("/") && !redirectUrlParam.startsWith("//")) {
          return redirectUrlParam;
        }
        return "/customer-dashboard";
      }
      return "/role-select";
    },
    [redirectUrlParam]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const params = new URLSearchParams(window.location.search);
      const emailParam = params.get("email");
      const targetRole = params.get("targetRole")?.toLowerCase();
      const redir = params.get("redirect") || "";
      if (emailParam) {
        setEmail(emailParam);
        setAuthTab("email");
      }
      if (redir) setRedirectUrlParam(redir);
      if (targetRole === "customer" || targetRole === "worker") {
        setTargetRoleParam(targetRole);
        setSelectedRole(targetRole);
      }
    } catch {
      // Ignore query parse issues
    }
  }, []);

  useEffect(() => {
    if (authContextError) {
      setToastMessage(authContextError);
      setToastType("error");
      setShowToast(true);
    }
  }, [authContextError]);

  const completeAuthenticatedRouting = useCallback(
    async (
      signedInUser: {
        uid: string;
        displayName?: string | null;
        email?: string | null;
        phoneNumber?: string | null;
      },
      explicitMode?: AppRoleMode | null
    ) => {
      const desiredMode = explicitMode || targetRoleParam;
      if (desiredMode) {
        await unlockRoleForUser(signedInUser.uid, desiredMode, {
          name: signedInUser.displayName || "",
          email: signedInUser.email || "",
          phone: signedInUser.phoneNumber || "",
          category: desiredMode === "worker" ? "electrician" : undefined,
        });
        try {
          localStorage.setItem(`kaamigo_active_mode_${signedInUser.uid}`, desiredMode);
        } catch {
          // Ignore storage errors
        }
        window.location.href = getPostLoginRedirect(desiredMode, desiredMode);
        return;
      }

      const access = await resolveUserAccessState(signedInUser.uid);
      if (!access.rawRole && access.roles.length === 0) {
        window.location.href = "/role-select";
        return;
      }

      let storedMode: AppRoleMode | null = null;
      try {
        const raw = localStorage.getItem(`kaamigo_active_mode_${signedInUser.uid}`);
        if (raw === "worker" || raw === "customer") storedMode = raw;
      } catch {
        // Ignore
      }

      const finalMode =
        storedMode && access.roles.includes(storedMode) ? storedMode : access.activeMode;

      window.location.href = getPostLoginRedirect(access.rawRole, finalMode);
    },
    [targetRoleParam, getPostLoginRedirect]
  );

  useEffect(() => {
    if (!loading && user && !isSubmitted) {
      completeAuthenticatedRouting(user);
    }
  }, [user, loading, isSubmitted, completeAuthenticatedRouting]);

  const validate = useCallback(() => {
    const newErrors: Record<string, string> = {};
    if (!email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      newErrors.email = "Invalid email format";
    if (!password) newErrors.password = "Password is required";
    else if (password.length < 6)
      newErrors.password = "Password must be at least 6 characters";
    return newErrors;
  }, [email, password]);

  const isValid =
    email.trim() &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    password.length >= 6;
  const formErrors = validate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) return;

    setIsLoading(true);

    const { user: signedInUser, error } = await loginUser(email, password);

    if (error) {
      setIsLoading(false);
      setToastMessage(error.message);
      setToastType("error");
      setShowToast(true);
      setTimeout(() => setShowToast(false), 5000);
    } else {
      setIsLoading(false);
      setIsSubmitted(true);

      setTimeout(async () => {
        await completeAuthenticatedRouting(signedInUser, targetRoleParam || selectedRole);
      }, 1000);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && authTab === "email" && !isLoading) {
      handleSubmit(e);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    const res = await signInWithGoogleSmart(
      selectedRole,
      redirectUrlParam || (selectedRole === "worker" ? "/worker-dashboard" : "/")
    );
    if (res.redirected) {
      setToastMessage("Redirecting to Google Sign-In...");
      setToastType("success");
      setShowToast(true);
      return;
    }
    if (res.error || !res.user) {
      setIsLoading(false);
      setToastMessage(res.error?.message || "Google Sign-In failed.");
      setToastType("error");
      setShowToast(true);
      setTimeout(() => setShowToast(false), 6000);
      return;
    }

    setIsLoading(false);
    setIsSubmitted(true);
    setTimeout(async () => {
      await completeAuthenticatedRouting(res.user!, res.activeMode || selectedRole);
    }, 900);
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <div className="min-h-screen flex flex-col lg:flex-row">
        {/* Left Side - Illustration */}
        <div className="hidden lg:flex lg:w-1/2 relative bg-slate-900 border-r border-slate-800 overflow-hidden">
          <div className="relative z-10 flex flex-col justify-center px-12 max-w-lg">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mb-8 shadow-xs">
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>

              <h1 className="text-4xl lg:text-5xl font-bold font-heading text-white mb-4 leading-tight">
                Welcome Back
              </h1>

              <p className="text-lg text-slate-300 max-w-md mb-8 leading-relaxed">
                Use one mobile number or Gmail to hire trusted professionals or manage your Partner jobs.
              </p>

              <div className="space-y-4">
                {[
                  {
                    icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
                    text: "Single Mobile & Gmail Dual-Role Access",
                    color: "bg-emerald-950/80 border border-emerald-500/20",
                  },
                  {
                    icon: <Zap className="w-5 h-5 text-amber-400" />,
                    text: "Instant OTP & Zero-Commission Hiring",
                    color: "bg-amber-950/80 border border-amber-500/20",
                  },
                  {
                    icon: <Clock className="w-5 h-5 text-primary" />,
                    text: "Switch Customer ↔ Worker Modes Anytime",
                    color: "bg-primary-950/80 border border-primary-500/20",
                  },
                ].map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.15 }}
                    className="flex items-center gap-3 bg-slate-800/60 border border-slate-700/60 rounded-xl px-4 py-3"
                  >
                    <span
                      className={cn(
                        "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0",
                        item.color
                      )}
                    >
                      {item.icon}
                    </span>
                    <span className="text-sm text-slate-200">{item.text}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Right Side - Login Card */}
        <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-10 lg:py-0">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="w-full max-w-md"
            onKeyDown={handleKeyDown}
          >
            <div className="lg:hidden mb-6 text-center">
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mx-auto mb-3 shadow-xs">
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold font-heading text-[#0F172A]">Welcome Back</h1>
              <p className="text-slate-600 text-sm mt-1">
                Sign in with Mobile OTP, Google, or Email
              </p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8"
            >
              <h2 className="text-2xl font-bold font-heading text-[#0F172A] mb-1">
                Sign In
              </h2>
              <p className="text-slate-600 text-sm mb-5">
                Choose how you want to continue on Kaamigo
              </p>

              {/* Top Role Intent Toggle */}
              <div className="grid grid-cols-2 gap-2.5 mb-5" role="group" aria-label="Choose Role Mode">
                <button
                  type="button"
                  onClick={() => setSelectedRole("customer")}
                  className={cn(
                    "flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer",
                    selectedRole === "customer"
                      ? "bg-orange-50 border-orange-500 text-orange-700 shadow-2xs"
                      : "bg-[#F8FAFC] border-slate-200 text-slate-600 hover:border-slate-300"
                  )}
                >
                  <Users className="w-4 h-4" />
                  <span>Continue as Customer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRole("worker")}
                  className={cn(
                    "flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer",
                    selectedRole === "worker"
                      ? "bg-orange-50 border-orange-500 text-orange-700 shadow-2xs"
                      : "bg-[#F8FAFC] border-slate-200 text-slate-600 hover:border-slate-300"
                  )}
                >
                  <Briefcase className="w-4 h-4" />
                  <span>Worker (Partner)</span>
                </button>
              </div>

              {/* Auth Method Tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 mb-5">
                <button
                  type="button"
                  onClick={() => setAuthTab("mobile")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    authTab === "mobile"
                      ? "bg-white text-orange-600 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Mobile OTP</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab("email")}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    authTab === "email"
                      ? "bg-white text-orange-600 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email &amp; Password</span>
                </button>
              </div>

              {authTab === "mobile" ? (
                <MobileOtpAuthBox
                  selectedRole={selectedRole}
                  redirectAfterCustomer={redirectUrlParam || "/"}
                  onSuccessRedirect={(mode) => {
                    setIsSubmitted(true);
                    setTimeout(() => {
                      window.location.href =
                        mode === "worker"
                          ? "/worker-dashboard"
                          : redirectUrlParam && redirectUrlParam.startsWith("/")
                            ? redirectUrlParam
                            : "/";
                    }, 900);
                  }}
                />
              ) : (
                <>
                  <form
                    onSubmit={handleSubmit}
                    className="space-y-4"
                    noValidate
                    autoComplete="on"
                  >
                    {/* Email */}
                    <div>
                      <label
                        htmlFor="email"
                        className="block text-sm font-medium text-[#0F172A] mb-1.5"
                      >
                        Email Address
                      </label>
                      <div className="relative group">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 transition-colors duration-200 group-focus-within:text-primary" />
                        <input
                          id="email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className={cn(
                            "w-full pl-11 pr-4 py-3 bg-[#F8FAFC] rounded-xl border transition-all duration-200 text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm",
                            formErrors.email
                              ? "border-danger focus:ring-danger/30 focus:border-danger"
                              : "border-slate-200 focus:border-primary"
                          )}
                          autoComplete="email"
                          aria-invalid={!!formErrors.email}
                          aria-describedby={formErrors.email ? "email-error" : undefined}
                        />
                      </div>
                      <AnimatePresence>
                        {formErrors.email && (
                          <motion.p
                            initial={{ opacity: 0, y: -4, height: 0 }}
                            animate={{ opacity: 1, y: 0, height: "auto" }}
                            exit={{ opacity: 0, y: -4, height: 0 }}
                            id="email-error"
                            className="text-danger text-xs mt-1.5 flex items-center gap-1 overflow-hidden"
                            role="alert"
                          >
                            <AlertCircle className="w-3 h-3 flex-shrink-0" />
                            {formErrors.email}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Password */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="password"
                          className="block text-sm font-medium text-[#0F172A]"
                        >
                          Password
                        </label>
                        <Link
                          href="/forgot-password"
                          className="text-xs text-primary hover:underline font-medium"
                        >
                          Forgot Password?
                        </Link>
                      </div>
                      <div className="relative group">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 transition-colors duration-200 group-focus-within:text-primary" />
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className={cn(
                            "w-full pl-11 pr-12 py-3 bg-[#F8FAFC] rounded-xl border transition-all duration-200 text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm",
                            formErrors.password
                              ? "border-danger focus:ring-danger/30 focus:border-danger"
                              : "border-slate-200 focus:border-primary"
                          )}
                          autoComplete="current-password"
                          aria-invalid={!!formErrors.password}
                          aria-describedby={formErrors.password ? "password-error" : undefined}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <AnimatePresence>
                        {formErrors.password && (
                          <motion.p
                            initial={{ opacity: 0, y: -4, height: 0 }}
                            animate={{ opacity: 1, y: 0, height: "auto" }}
                            exit={{ opacity: 0, y: -4, height: 0 }}
                            id="password-error"
                            className="text-danger text-xs mt-1.5 flex items-center gap-1 overflow-hidden"
                            role="alert"
                          >
                            <AlertCircle className="w-3 h-3 flex-shrink-0" />
                            {formErrors.password}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Remember Me */}
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/40"
                        />
                        <span className="text-sm text-slate-600">Remember Me</span>
                      </label>
                    </div>

                    {/* Submit */}
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold"
                      rightIcon={isLoading ? undefined : <ArrowRight className="w-4 h-4" />}
                      disabled={!isValid || isLoading}
                      isLoading={isLoading}
                    >
                      {isLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Signing In...
                        </span>
                      ) : (
                        "Login with Email"
                      )}
                    </Button>
                  </form>

                  {/* OR Divider */}
                  <div className="relative my-5">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="px-3 bg-white text-slate-400 text-xs font-medium">
                        OR
                      </span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full border-slate-300 hover:border-orange-400 text-[#0F172A] font-semibold"
                    leftIcon={<span className="text-base font-bold">G</span>}
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                  >
                    Continue with Google ({selectedRole === "worker" ? "Worker" : "Customer"})
                  </Button>
                </>
              )}

              {/* Bottom Links */}
              <div className="mt-6 text-center space-y-2">
                <p className="text-sm text-slate-600">
                  Don&apos;t have an account?{" "}
                  <Link
                    href="/register"
                    className="text-primary font-semibold hover:underline underline-offset-2"
                  >
                    Create Account
                  </Link>
                </p>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary transition-colors group"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Continue as Guest
                </Link>
              </div>
            </motion.div>

            {/* Trust Badges */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-6 flex items-center justify-center gap-4 text-slate-500"
            >
              <div className="flex items-center gap-1.5 text-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Secure Login</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-slate-300" />
              <div className="flex items-center gap-1.5 text-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Verified Platform</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: 20, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 20, x: "-50%" }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl border border-slate-200 bg-white text-sm max-w-md"
            role="alert"
          >
            {toastType === "error" ? (
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            )}
            <span className="text-slate-700">{toastMessage}</span>
            <button
              onClick={() => setShowToast(false)}
              className="ml-2 text-slate-400 hover:text-slate-700"
              aria-label="Close notification"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Overlay */}
      <AnimatePresence>
        {isSubmitted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl border border-slate-200 p-8 shadow-xl text-center max-w-sm mx-4"
            >
              <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-7 h-7 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold font-heading text-[#0F172A] mb-2">
                Login Successful
              </h3>
              <p className="text-slate-600 text-sm mb-4">
                Welcome back to Kaamigo!
              </p>
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                <motion.div
                  className="h-full bg-orange-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 1.2, ease: "easeInOut" }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-3">Redirecting...</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
