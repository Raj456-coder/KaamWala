"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Download, X, Share, PlusSquare, CheckCircle2, Smartphone } from "lucide-react";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import Button from "@/components/ui/Button";

const DISMISS_KEY = "kaamigo_pwa_banner_dismissed_at";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export default function PwaProvider() {
  const pathname = usePathname();
  const { canInstall, isIos, isStandalone, isInstalled, promptInstall } = usePwaInstall();

  const [dismissed, setDismissed] = useState(true);
  const [readyToShow, setReadyToShow] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  // Register fault-tolerant Service Worker in production & check for updates
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    let isMounted = true;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        if (!isMounted) return;
        registration.update().catch(() => {});
        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              newWorker.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });
      })
      .catch(() => {
        // Silent fail when SW unavailable
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Check 7-day dismiss cooldown cleanly on client
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(DISMISS_KEY);
      if (raw) {
        const ts = Number(raw);
        if (!Number.isNaN(ts) && Date.now() - ts < SEVEN_DAYS_MS) {
          setDismissed(true);
          return;
        }
      }
      setDismissed(false);
    } catch {
      setDismissed(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setReadyToShow(true), 1800);
    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage error
    }
  };

  const handleInstallClick = async () => {
    if (isIos && !canInstall) {
      setShowIosGuide(true);
      return;
    }
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      handleDismiss();
    } else if (outcome === "unavailable" && isIos) {
      setShowIosGuide(true);
    }
  };

  const shouldDisplayBanner =
    readyToShow &&
    !dismissed &&
    !isStandalone &&
    !isInstalled &&
    pathname !== "/download" &&
    (canInstall || isIos);

  return (
    <>
      <AnimatePresence>
        {shouldDisplayBanner && (
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 28 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-40"
            role="region"
            aria-label="Install Kaamigo App"
          >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center flex-shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-extrabold text-[#0F172A] leading-tight">
                  Install Kaamigo App
                </p>
                <p className="text-xs text-slate-600 mt-0.5 truncate">
                  {isIos
                    ? "Add to iPhone Home Screen in 3 taps"
                    : "Fast 1-tap booking & partner alerts"}
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={handleInstallClick}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                  className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-3 py-1.5"
                >
                  Install
                </Button>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  aria-label="Dismiss install banner for 7 days"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* iOS Safari 3-Step Visual Install Sheet */}
      <AnimatePresence>
        {showIosGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
            onClick={() => setShowIosGuide(false)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                    iPhone &amp; iPad • Safari Install
                  </span>
                  <h3 className="text-lg font-extrabold text-[#0F172A] mt-0.5">
                    Add Kaamigo to Home Screen
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIosGuide(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  aria-label="Close iOS install instructions"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 text-sm text-slate-700">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 font-bold text-xs flex items-center justify-center flex-shrink-0">
                    1
                  </span>
                  <span className="flex items-center gap-1.5 flex-wrap">
                    Tap <Share className="w-4 h-4 text-orange-600 inline" /> <strong>Share</strong> icon at bottom of Safari
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 font-bold text-xs flex items-center justify-center flex-shrink-0">
                    2
                  </span>
                  <span className="flex items-center gap-1.5 flex-wrap">
                    Scroll &amp; tap <PlusSquare className="w-4 h-4 text-orange-600 inline" /> <strong>Add to Home Screen</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 font-bold text-xs flex items-center justify-center flex-shrink-0">
                    3
                  </span>
                  <span className="flex items-center gap-1.5 flex-wrap">
                    Tap <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" /> <strong>Add</strong> in the top-right corner
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setShowIosGuide(false);
                  handleDismiss();
                }}
                className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold"
              >
                Got It
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
