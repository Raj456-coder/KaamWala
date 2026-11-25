"use client";

import { motion } from "framer-motion";
import { ArrowRight, Star, Shield, Clock, Users } from "lucide-react";
import Button from "@/components/ui/Button";
import { useRouter } from "next/navigation";

export default function Hero() {
  const router = useRouter();

  return (
    <section
      id="home"
      className="relative min-h-[90vh] flex items-center justify-center overflow-hidden pt-20 bg-white dark:bg-slate-950"
    >
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,#f9731608_0%,transparent_100%)]" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center lg:text-left"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-primary-50 dark:bg-primary-950/60 rounded-md border border-primary-200 dark:border-primary-800/60 mb-6"
            >
              <Shield className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-primary">
                100% Verified Local Professionals
              </span>
            </motion.div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-heading text-text leading-[1.1] tracking-tight mb-6">
              Find{" "}
              <span className="text-primary">
                Trusted Local Workers
              </span>{" "}
              Near You
            </h1>

            <p className="text-base sm:text-lg text-text-secondary max-w-2xl mx-auto lg:mx-0 mb-8 leading-relaxed">
              Connect with skilled professionals for all your home and business
              needs. Electricians, plumbers, painters, carpenters and more —
              all verified, local, and ready to help.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start mb-10">
              <Button
                size="lg"
                onClick={() => router.push("/search")}
                rightIcon={<ArrowRight className="w-5 h-5" />}
              >
                Search Workers
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => router.push("/become-worker")}
              >
                Become a Worker
              </Button>
            </div>

            <div className="flex items-center justify-center lg:justify-start gap-4 pt-4 border-t border-gray-100 dark:border-slate-800">
              <div className="flex -space-x-2.5">
                {["RK", "AM", "VS", "PS"].map((initials, i) => (
                  <div
                    key={i}
                    className="w-9 h-9 rounded-full bg-gray-100 dark:bg-slate-800 border-2 border-white dark:border-slate-900 flex items-center justify-center text-text-secondary text-xs font-bold shadow-xs"
                  >
                    {initials}
                  </div>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1 mb-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-3.5 h-3.5 text-warning fill-warning"
                    />
                  ))}
                  <span className="text-xs font-bold text-text ml-1">4.9/5</span>
                </div>
                <p className="text-xs text-text-secondary">
                  Trusted by 5,000+ satisfied homeowners
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative hidden lg:block"
          >
            {/* Structured SaaS Showcase Card */}
            <div className="relative bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs max-w-md mx-auto space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-semibold text-text">Live Dispatch Network</span>
                </div>
                <span className="text-[11px] font-medium text-text-muted">Mathura Region</span>
              </div>

              {/* Showcase items */}
              <div className="bg-white dark:bg-slate-800/90 rounded-xl border border-gray-200 dark:border-slate-700/80 p-4 shadow-xs flex items-center gap-3.5">
                <div className="w-11 h-11 bg-primary-50 dark:bg-primary-950/80 text-primary rounded-lg flex items-center justify-center border border-primary-200 dark:border-primary-800 flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-text truncate">Verified Professionals</p>
                    <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                      ID Checked
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">Electricians, Plumbers & Technicians ready now</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800/90 rounded-xl border border-gray-200 dark:border-slate-700/80 p-4 shadow-xs flex items-center gap-3.5">
                <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 rounded-lg flex items-center justify-center border border-emerald-200 dark:border-emerald-800 flex-shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-text truncate">Fast Local Dispatch</p>
                    <span className="text-[10px] font-semibold text-primary bg-primary-50 dark:bg-primary-950/50 px-2 py-0.5 rounded border border-primary-200 dark:border-primary-800">
                      Avg 2 Mins
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">Instant booking with transparent ₹10 platform fee</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-800/90 rounded-xl border border-gray-200 dark:border-slate-700/80 p-4 shadow-xs flex items-center gap-3.5">
                <div className="w-11 h-11 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 rounded-lg flex items-center justify-center border border-gray-200 dark:border-slate-600 flex-shrink-0">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-text truncate">Direct Cash / UPI</p>
                    <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      Zero Commission
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">Pay the worker directly after satisfaction</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
