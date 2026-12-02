"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Smartphone,
  Download,
  CheckCircle2,
  Share,
  PlusSquare,
  Globe,
  ShieldCheck,
  Zap,
  ArrowRight,
  X,
  Compass,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import Button from "@/components/ui/Button";
import { usePwaInstall } from "@/hooks/usePwaInstall";

const PLAY_STORE_URL = (process.env.NEXT_PUBLIC_PLAY_STORE_URL || "").trim();
const APP_STORE_URL = (process.env.NEXT_PUBLIC_APP_STORE_URL || "").trim();

export default function DownloadHubPage() {
  const { canInstall, isIos, isAndroid, isInstalled, promptInstall } = usePwaInstall();
  const [fallbackModal, setFallbackModal] = useState<"android" | "ios" | "web" | null>(null);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  const handleInstallWebApp = async () => {
    setInstallFeedback(null);
    const result = await promptInstall();
    if (result === "accepted") {
      setInstallFeedback("Kaamigo has been installed on your device!");
      setFallbackModal(null);
    } else if (result === "unavailable") {
      setFallbackModal("web");
    }
  };

  const handleAndroidClick = () => {
    if (PLAY_STORE_URL) {
      window.open(PLAY_STORE_URL, "_blank", "noopener,noreferrer");
      return;
    }
    setFallbackModal("android");
  };

  const handleIosClick = () => {
    if (APP_STORE_URL) {
      window.open(APP_STORE_URL, "_blank", "noopener,noreferrer");
      return;
    }
    setFallbackModal("ios");
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar />

      {/* Hero Section */}
      <section className="pt-28 pb-12 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200 text-xs font-bold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            3-Platform Access Hub • Android, iOS &amp; Web
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-heading text-[#0F172A] tracking-tight mb-4">
            Get <span className="text-orange-500">Kaamigo</span> on Every Device
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Use one account for both hiring verified workers and accepting Partner jobs. Install on Android, add to your iPhone Home Screen, or launch straight from your browser.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Single Account Customer + Worker Sync
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 font-medium">
              <Zap className="w-4 h-4 text-orange-500" />
              Real-Time Job Broadcast &amp; Doorstep OTP
            </span>
          </div>

          {installFeedback && (
            <div className="mt-6 max-w-md mx-auto p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{installFeedback}</span>
            </div>
          )}
        </div>
      </section>

      {/* 3-Platform Cards Grid */}
      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 1. Android App (Google Play) */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-7 flex flex-col justify-between hover:border-orange-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {isAndroid ? "Recommended for You" : "Android 8.0+"}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold font-heading text-[#0F172A] mb-2">
                  Android App (Google Play)
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  Full-screen Kaamigo experience with instant partner broadcast sound chimes, doorstep OTP safety checks, and offline fallback.
                </p>

                {/* Google Play Styled Badge */}
                <button
                  type="button"
                  onClick={handleAndroidClick}
                  className="w-full rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white px-4 py-3 flex items-center justify-between transition-colors cursor-pointer mb-4"
                >
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-base">
                      ▶
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-slate-300">
                        {PLAY_STORE_URL ? "Get it on" : "Play Store / Instant App"}
                      </span>
                      <span className="block text-sm font-bold leading-tight">
                        Google Play
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300" />
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-slate-300 hover:border-orange-400 text-[#0F172A] font-semibold"
                  onClick={handleAndroidClick}
                >
                  {PLAY_STORE_URL ? "Open Google Play Store" : "Android Install / Play Store Guide"}
                </Button>
              </div>
            </motion.div>

            {/* 2. iOS App (Apple App Store + Safari Visual Guide) */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-7 flex flex-col justify-between hover:border-orange-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-[#0F172A] flex items-center justify-center">
                    <Compass className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    {isIos ? "iPhone / iPad Detected" : "iOS Safari Ready"}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold font-heading text-[#0F172A] mb-2">
                  iOS App (Apple App Store)
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Install Kaamigo directly onto your iPhone Home Screen in 10 seconds with Safari, or open our Apple App Store listing.
                </p>

                {/* Apple App Store Styled Badge */}
                <button
                  type="button"
                  onClick={handleIosClick}
                  className="w-full rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white px-4 py-3 flex items-center justify-between transition-colors cursor-pointer mb-4"
                >
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center font-black text-base">
                      
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-slate-300">
                        {APP_STORE_URL ? "Download on the" : "App Store / iOS Web App"}
                      </span>
                      <span className="block text-sm font-bold leading-tight">
                        App Store
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300" />
                </button>

                {/* Step-by-step iOS Safari Visual Guide */}
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 space-y-2 text-xs text-slate-700 mb-4">
                  <p className="font-bold text-[#0F172A]">Instant Install on iPhone (Safari):</p>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 font-bold flex items-center justify-center flex-shrink-0">
                      1
                    </span>
                    <span>Open <strong>Kaamigo</strong> in Safari on your iPhone.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 font-bold flex items-center justify-center flex-shrink-0">
                      2
                    </span>
                    <span className="flex items-center gap-1 flex-wrap">
                      Tap the <strong>Share</strong> icon (<Share className="w-3.5 h-3.5 inline text-orange-600" />) at the bottom bar.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 font-bold flex items-center justify-center flex-shrink-0">
                      3
                    </span>
                    <span className="flex items-center gap-1 flex-wrap">
                      Select <PlusSquare className="w-3.5 h-3.5 inline text-orange-600" /> <strong>Add to Home Screen</strong>.
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-slate-300 hover:border-orange-400 text-[#0F172A] font-semibold"
                  onClick={handleIosClick}
                >
                  {APP_STORE_URL ? "Open Apple App Store" : "View Full iOS Install Guide"}
                </Button>
              </div>
            </motion.div>

            {/* 3. Direct Web App (PWA 1-Click Install) */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl border-2 border-orange-400 shadow-sm p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
                    <Globe className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-orange-600 border border-orange-200">
                    Fastest • No App Store Needed
                  </span>
                </div>

                <h2 className="text-xl font-extrabold font-heading text-[#0F172A] mb-2">
                  Direct Web App (Install Now)
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  Install Kaamigo straight from your browser in 1 click. Runs in standalone full-screen mode with &lt;2MB footprint and instant updates.
                </p>

                <div className="rounded-xl bg-orange-50/70 border border-orange-200 p-4 space-y-2 text-xs text-slate-700 mb-5">
                  <div className="flex items-center gap-2 font-bold text-[#0F172A]">
                    <CheckCircle2 className="w-4 h-4 text-orange-600 flex-shrink-0" />
                    <span>Works on Android Chrome, Edge &amp; Desktop</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>One-tap Customer &harr; Worker Mode Switcher</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>Live service worker &amp; instant startup splash</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                {isInstalled ? (
                  <div className="w-full py-3 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-bold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    Kaamigo Web App Already Installed
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    leftIcon={<Download className="w-4 h-4" />}
                    onClick={handleInstallWebApp}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/20"
                  >
                    {canInstall ? "Install Kaamigo App Now" : "Install from Browser"}
                  </Button>
                )}
                <Link
                  href="/book"
                  className="block text-center text-xs font-semibold text-slate-500 hover:text-orange-600 transition-colors"
                >
                  Or continue using website directly →
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Fallback Modal when Store URL or Native Prompt is unavailable */}
      <AnimatePresence>
        {fallbackModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setFallbackModal(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 sm:p-7 shadow-xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                    {fallbackModal === "android"
                      ? "Android App / Play Store"
                      : fallbackModal === "ios"
                        ? "iOS App / Safari Install"
                        : "Browser App Install"}
                  </span>
                  <h3 className="text-xl font-extrabold font-heading text-[#0F172A] mt-0.5">
                    {fallbackModal === "android"
                      ? "Coming to Play Store — Install Instant App Now"
                      : fallbackModal === "ios"
                        ? "Add Kaamigo to Your iPhone Home Screen"
                        : "Install Kaamigo Directly from Browser"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFallbackModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {fallbackModal === "android" && (
                <div className="space-y-3 text-sm text-slate-600">
                  <p>
                    Our public Play Store listing URL is not linked yet, but you can install the exact full-screen Android Web App right now without waiting:
                  </p>
                  <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-700">
                    <li>Tap <strong>Install Instant App Now</strong> below (or open Chrome menu <strong>⋮</strong>).</li>
                    <li>Select <strong>Install app</strong> / <strong>Add to Home screen</strong>.</li>
                    <li>Launch Kaamigo directly from your Android app drawer!</li>
                  </ol>
                </div>
              )}

              {fallbackModal === "ios" && (
                <div className="space-y-3 text-sm text-slate-600">
                  <p>
                    Our Apple App Store URL is being finalized. Add Kaamigo straight to your iOS Home Screen today via Safari:
                  </p>
                  <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-700">
                    <li>Open this page in <strong>Safari</strong> on iPhone/iPad.</li>
                    <li>Tap the <strong>Share</strong> icon (square with upward arrow).</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</li>
                  </ol>
                </div>
              )}

              {fallbackModal === "web" && (
                <div className="space-y-3 text-sm text-slate-600">
                  <p>
                    Your browser hasn&apos;t fired an automatic install prompt yet (this is normal on iOS Safari or if already installed). To install manually:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700">
                    <li><strong>Chrome / Edge (Desktop):</strong> Click the install icon in the address bar or Menu → <em>Save and share / Apps → Install Kaamigo</em>.</li>
                    <li><strong>Android Chrome:</strong> Tap <strong>⋮</strong> Menu → <strong>Install app</strong>.</li>
                    <li><strong>iPhone Safari:</strong> Tap <strong>Share ↑</strong> → <strong>Add to Home Screen</strong>.</li>
                  </ul>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                {canInstall && !isInstalled && (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={handleInstallWebApp}
                    leftIcon={<Download className="w-4 h-4" />}
                    className="flex-1 bg-orange-500 hover:bg-orange-600 text-white font-semibold"
                  >
                    Install Instant App Now
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFallbackModal(null)}
                  className="flex-1 border-slate-300 text-[#0F172A]"
                >
                  Got It
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </main>
  );
}
