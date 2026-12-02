"use client";

import Link from "next/link";
import { Smartphone, Download, ArrowRight, CheckCircle2 } from "lucide-react";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import Button from "@/components/ui/Button";

interface InstallAppBannerProps {
  variant?: "light" | "dark";
}

export default function InstallAppBanner({ variant = "light" }: InstallAppBannerProps) {
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();

  const isDark = variant === "dark";

  if (isDark) {
    return (
      <div className="mb-10 rounded-2xl border border-slate-800 bg-slate-800/60 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400 flex items-center justify-center flex-shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              Get Kaamigo on Android, iOS &amp; Web
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Book verified workers in seconds or manage Partner jobs on the go — install directly or get mobile apps.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
          {canInstall && !isInstalled && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              leftIcon={<Download className="w-4 h-4" />}
              onClick={() => promptInstall()}
              className="bg-orange-500 hover:bg-orange-600 text-white"
            >
              Install Web App
            </Button>
          )}
          <Link href="/download">
            <Button
              type="button"
              size="sm"
              variant="outline"
              rightIcon={<ArrowRight className="w-4 h-4 text-slate-900" />}
              className="bg-white hover:bg-slate-100 text-slate-900 border-white font-semibold shadow-xs"
            >
              Download Options
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section className="py-12 bg-[#F8FAFC] border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 border border-orange-200 flex items-center justify-center flex-shrink-0">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-orange-600 mb-1">
                3-Platform Access • Web, Android &amp; iOS
              </span>
              <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
                Get Kaamigo on Android, iOS &amp; Web
              </h2>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Switch effortlessly between Customer &amp; Worker modes from your phone. Install our lightweight PWA in 1 tap or access mobile download guides.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 flex-shrink-0">
            {isInstalled ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                Installed on Device
              </span>
            ) : canInstall ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                leftIcon={<Download className="w-4 h-4" />}
                onClick={() => promptInstall()}
                className="bg-orange-500 hover:bg-orange-600 text-white font-semibold"
              >
                Install Instant App
              </Button>
            ) : null}

            <Link href="/download">
              <Button
                type="button"
                variant={canInstall ? "outline" : "primary"}
                size="md"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className={
                  canInstall
                    ? "border-slate-300 text-[#0F172A] hover:border-orange-400"
                    : "bg-orange-500 hover:bg-orange-600 text-white font-semibold"
                }
              >
                Explore 3-Platform Downloads
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
