"use client";

import { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Users,
  Briefcase,
  CheckCircle2,
  Search,
  Calendar,
  Settings,
  UserPlus,
  Bell,
  Star,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import {
  updateUserProfile,
  unlockRoleForUser,
  resolveUserAccessState,
} from "@/services/authService";
import { UserRole } from "@/types/firestore";

type Role = "customer" | "worker" | null;

export default function RoleSelectPage() {
  const { user, loading, role, roles, activeMode, refreshRole } = useAuth();
  const [selectedRole, setSelectedRole] = useState<Role>(null);
  const [isVerifyingRole, setIsVerifyingRole] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const verifyAndRedirect = async () => {
      if (loading) return;

      if (!user) {
        window.location.href = "/login";
        return;
      }

      const params =
        typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const addRoleParam = params?.get("addRole")?.toLowerCase();
      if (addRoleParam === "customer" || addRoleParam === "worker") {
        setSelectedRole(addRoleParam);
        if (isMounted) setIsVerifyingRole(false);
        return;
      }

      if (role || roles.length > 0) {
        const destination =
          role === "admin"
            ? "/admin"
            : activeMode === "worker"
              ? "/worker-dashboard"
              : "/customer-dashboard";
        window.location.href = destination;
        return;
      }

      try {
        const access = await resolveUserAccessState(user.uid);
        if (!isMounted) return;

        if (access.rawRole || access.roles.length > 0) {
          await refreshRole();
          const destination =
            access.rawRole === "admin"
              ? "/admin"
              : access.activeMode === "worker"
                ? "/worker-dashboard"
                : "/customer-dashboard";
          window.location.href = destination;
          return;
        }
      } catch (err) {
        console.error("[RoleSelect] Failed to verify role:", err);
      }

      if (isMounted) {
        setIsVerifyingRole(false);
      }
    };

    verifyAndRedirect();

    return () => {
      isMounted = false;
    };
  }, [user, loading, role, roles.length, activeMode, refreshRole]);

  const handleContinue = useCallback(async () => {
    if (!selectedRole || !user) return;
    setIsLoading(true);
    setError(null);

    const targetRole: "customer" | "worker" = selectedRole;
    const { error: saveError } = await unlockRoleForUser(user.uid, targetRole, {
      name: user.displayName || "",
      email: user.email || "",
      phone: user.phoneNumber || "",
    });

    if (saveError) {
      const fallbackRes = await updateUserProfile(user.uid, { role: targetRole as UserRole });
      if (fallbackRes.error) {
        console.error("[RoleSelect] Failed to save role:", fallbackRes.error);
        setError(fallbackRes.error.message || "Could not save your role. Please try again.");
        setIsLoading(false);
        return;
      }
    }

    try {
      localStorage.setItem(`kaamigo_active_mode_${user.uid}`, targetRole);
    } catch {
      // Ignore storage failures
    }

    await refreshRole();

    const destination = targetRole === "customer" ? "/customer-dashboard" : "/worker-dashboard";
    window.location.href = destination;
  }, [selectedRole, user, refreshRole]);

  if (loading || isVerifyingRole) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
          <p className="text-text-secondary text-sm font-medium">
            Checking your profile and permissions...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface">
      <div className="min-h-screen flex flex-col lg:flex-row">
        {/* Left Side */}
        <div className="hidden lg:flex lg:w-1/2 relative bg-slate-900 border-r border-slate-800 overflow-hidden">
          <div className="relative z-10 flex flex-col justify-center px-12 max-w-lg">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mb-8 shadow-xs">
                <Users className="w-6 h-6 text-white" />
              </div>

              <h1 className="text-4xl lg:text-5xl font-bold font-heading text-white mb-4 leading-tight">
                Choose Your Role
              </h1>

              <p className="text-lg text-slate-300 max-w-md mb-8 leading-relaxed">
                Select how you want to use Kaamigo and we&apos;ll tailor
                your experience.
              </p>

              <div className="space-y-4">
                {[
                  {
                    icon: <Search className="w-5 h-5 text-primary" />,
                    text: "Find and hire verified workers",
                    color: "bg-primary-950/80 border border-primary-500/20",
                  },
                  {
                    icon: <Calendar className="w-5 h-5 text-emerald-400" />,
                    text: "Manage bookings and payments",
                    color: "bg-emerald-950/80 border border-emerald-500/20",
                  },
                  {
                    icon: <ShieldCheck className="w-5 h-5 text-amber-400" />,
                    text: "Secure and trusted platform",
                    color: "bg-amber-950/80 border border-amber-500/20",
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

        {/* Right Side */}
        <div className="flex-1 flex items-center justify-center px-4 sm:px-8 py-12 lg:py-0">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="w-full max-w-3xl"
          >
            <div className="lg:hidden mb-6 text-center">
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mx-auto mb-3 shadow-xs">
                <Users className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold font-heading text-text">
                Choose Your Role
              </h1>
              <p className="text-text-secondary text-sm mt-1.5">
                Select how you want to use Kaamigo
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Customer Card */}
              <motion.div
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setSelectedRole("customer")}
                className={cn(
                  "relative cursor-pointer rounded-xl border p-6 sm:p-7 transition-all duration-200",
                  selectedRole === "customer"
                    ? "border-primary bg-primary-50/40 dark:bg-primary-950/30 shadow-sm"
                    : "border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary/40 hover:shadow-sm"
                )}
                role="button"
                tabIndex={0}
                aria-pressed={selectedRole === "customer"}
                aria-label="Select Customer role"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedRole("customer");
                  }
                }}
              >
                {selectedRole === "customer" && (
                  <div className="absolute top-4 right-4">
                    <div className="w-7 h-7 bg-primary rounded-full flex items-center justify-center shadow-xs">
                      <CheckCircle2 className="w-4 h-4 text-white" />
                    </div>
                  </div>
                )}

                <div
                  className={cn(
                    "w-12 h-12 rounded-lg flex items-center justify-center mb-5 transition-all duration-200",
                    selectedRole === "customer"
                      ? "bg-primary text-white"
                      : "bg-primary-50 text-primary dark:bg-primary-950/60 border border-primary-100 dark:border-primary-900"
                  )}
                >
                  <Users className="w-6 h-6" />
                </div>

                <h3 className="text-lg font-bold font-heading text-text mb-1.5">
                  Customer
                </h3>
                <p className="text-text-secondary text-sm mb-5">
                  I want to hire trusted workers.
                </p>

                <div className="space-y-2.5">
                  {[
                    { icon: <Search className="w-4 h-4" />, text: "Find verified workers" },
                    { icon: <Calendar className="w-4 h-4" />, text: "Book services" },
                    { icon: <Settings className="w-4 h-4" />, text: "Manage bookings" },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2.5 text-sm"
                    >
                      <span
                        className={cn(
                          "w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 text-xs",
                          selectedRole === "customer"
                            ? "bg-primary/10 text-primary"
                            : "bg-gray-100 text-text-muted dark:bg-slate-800"
                        )}
                      >
                        {item.icon}
                      </span>
                      <span
                        className={cn(
                          "transition-colors duration-200",
                          selectedRole === "customer"
                            ? "text-text font-medium"
                            : "text-text-secondary"
                        )}
                      >
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Worker Card */}
              <motion.div
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setSelectedRole("worker")}
                className={cn(
                  "relative cursor-pointer rounded-xl border p-6 sm:p-7 transition-all duration-200",
                  selectedRole === "worker"
                    ? "border-primary bg-primary-50/40 dark:bg-primary-950/30 shadow-sm"
                    : "border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary/40 hover:shadow-sm"
                )}
                role="button"
                tabIndex={0}
                aria-pressed={selectedRole === "worker"}
                aria-label="Select Worker role"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedRole("worker");
                  }
                }}
              >
                {selectedRole === "worker" && (
                  <div className="absolute top-4 right-4">
                    <div className="w-7 h-7 bg-primary rounded-full flex items-center justify-center shadow-xs">
                      <CheckCircle2 className="w-4 h-4 text-white" />
                    </div>
                  </div>
                )}

                <div
                  className={cn(
                    "w-12 h-12 rounded-lg flex items-center justify-center mb-5 transition-all duration-200",
                    selectedRole === "worker"
                      ? "bg-primary text-white"
                      : "bg-primary-50 text-primary dark:bg-primary-950/60 border border-primary-100 dark:border-primary-900"
                  )}
                >
                  <Briefcase className="w-6 h-6" />
                </div>

                <h3 className="text-lg font-bold font-heading text-text mb-1.5">
                  Worker
                </h3>
                <p className="text-text-secondary text-sm mb-5">
                  I want to earn by providing professional services.
                </p>

                <div className="space-y-2.5">
                  {[
                    { icon: <UserPlus className="w-4 h-4" />, text: "Create your profile" },
                    { icon: <Bell className="w-4 h-4" />, text: "Receive hiring requests" },
                    { icon: <Star className="w-4 h-4" />, text: "Manage jobs" },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2.5 text-sm"
                    >
                      <span
                        className={cn(
                          "w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 text-xs",
                          selectedRole === "worker"
                            ? "bg-primary/10 text-primary"
                            : "bg-gray-100 text-text-muted dark:bg-slate-800"
                        )}
                      >
                        {item.icon}
                      </span>
                      <span
                        className={cn(
                          "transition-colors duration-200",
                          selectedRole === "worker"
                            ? "text-text font-medium"
                            : "text-text-secondary"
                        )}
                      >
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>

            {error && (
              <div className="mt-6 flex items-center gap-2 rounded-xl bg-danger/10 border border-danger/20 text-danger px-4 py-3 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            {/* Continue Button */}
            <div className="mt-8">
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                rightIcon={
                  isLoading
                    ? undefined
                    : <ArrowRight className="w-4 h-4" />
                }
                disabled={!selectedRole || isLoading}
                isLoading={isLoading}
                onClick={handleContinue}
              >
                {isLoading
                  ? "Setting up..."
                  : "Continue" +
                  (selectedRole === "customer"
                    ? " as Customer"
                    : selectedRole === "worker"
                      ? " as Worker"
                      : "")}
              </Button>
            </div>

            {/* Bottom Link */}
            <div className="mt-4 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-primary transition-colors duration-200 group"
              >
                <span className="group-hover:-translate-x-0.5 transition-transform duration-200 inline-flex">
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
                Already have an account? Login
              </Link>
            </div>
          </motion.div>
        </div>
      </div>

      <style>{`
        *:focus-visible {
          outline: 2px solid rgba(249, 115, 22, 0.5);
          outline-offset: 2px;
          border-radius: 4px;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </main>
  );
}