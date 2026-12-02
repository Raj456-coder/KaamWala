"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  ChevronRight,
  FileText,
  Info,
  Mail,
  MapPin,
  Phone,
  Printer,
  ShieldCheck,
  Clock,
  UserCheck,
} from "lucide-react";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";

export interface LegalTocItem {
  id: string;
  title: string;
}

interface LegalPageLayoutProps {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
  summaryTitle?: string;
  summaryPoints: string[];
  toc: LegalTocItem[];
  children: React.ReactNode;
}

const LEGAL_NAV_ITEMS = [
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Refund & Cancellation", href: "/refund-policy" },
  { label: "Service Delivery Policy", href: "/service-delivery" },
  { label: "Contact Us", href: "/contact" },
];

export default function LegalPageLayout({
  title,
  subtitle,
  lastUpdated = "December 1, 2026",
  summaryTitle = "At a Glance (Plain English Summary)",
  summaryPoints,
  toc,
  children,
}: LegalPageLayoutProps) {
  const pathname = usePathname();

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] overflow-x-clip flex flex-col">
      <div className="print:hidden">
        <Navbar />
      </div>

      {/* Editorial Legal Header */}
      <header className="bg-white border-b border-slate-200 pt-24 pb-10 print:pt-6 print:pb-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb + Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-sm text-[#475569]"
            >
              <Link
                href="/"
                className="hover:text-[#F97316] transition-colors font-medium"
              >
                Home
              </Link>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-slate-500">Legal</span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-semibold text-[#0F172A] truncate max-w-[220px] sm:max-w-none">
                {title}
              </span>
            </nav>

            <div className="flex items-center gap-2.5 print:hidden">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-[#475569] hover:text-[#0F172A] hover:border-slate-300 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Home</span>
              </Link>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-orange-200 bg-orange-50 text-sm font-semibold text-orange-600 hover:bg-orange-100 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Policy</span>
              </button>
            </div>
          </div>

          {/* Title & Meta Badges */}
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-orange-700">
                <CalendarClock className="w-3.5 h-3.5 text-orange-600" />
                Last Updated: {lastUpdated}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-[#475569]">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                Mathura, Uttar Pradesh, India
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-[#475569]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Indian Compliance &amp; INR (₹)
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight text-[#0F172A] mb-3">
              {title}
            </h1>
            {subtitle && (
              <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          {/* Policy Cross-Navigation Strip */}
          <div className="mt-7 pt-5 border-t border-slate-100 flex flex-wrap gap-2 print:hidden">
            {LEGAL_NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors border ${
                    isActive
                      ? "bg-[#F97316] text-white border-[#F97316] shadow-xs"
                      : "bg-white text-[#475569] border-slate-200 hover:border-orange-300 hover:text-orange-600"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content + Sticky Sidebar */}
      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 flex-1 print:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-8 lg:gap-10 items-start">
          {/* Desktop Sticky Table of Contents */}
          <aside className="hidden lg:block lg:sticky lg:top-24 space-y-5 print:hidden">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3.5">
                <FileText className="w-4 h-4 text-[#F97316]" />
                <span>Table of Contents</span>
              </div>
              <nav aria-label="Table of Contents" className="space-y-1">
                {toc.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="block px-3 py-2 rounded-xl text-sm font-medium text-[#475569] hover:text-orange-700 hover:bg-orange-50 transition-colors leading-snug"
                  >
                    {item.title}
                  </a>
                ))}
                <a
                  href="#grievance-officer"
                  className="block px-3 py-2 rounded-xl text-sm font-medium text-[#475569] hover:text-orange-700 hover:bg-orange-50 transition-colors leading-snug"
                >
                  Grievance &amp; Support
                </a>
              </nav>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Need Quick Help?
              </p>
              <p className="text-xs text-[#475569] leading-relaxed mb-3">
                Questions about bookings, refunds, OTP safety, or worker payouts?
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center w-full px-3.5 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors"
              >
                Contact Kaamigo Support
              </Link>
            </div>
          </aside>

          {/* Readable Policy Column */}
          <div className="max-w-3xl w-full space-y-8">
            {/* Mobile Compact Table of Contents */}
            <details className="lg:hidden bg-white rounded-2xl border border-slate-200 p-4 shadow-xs print:hidden">
              <summary className="flex items-center justify-between cursor-pointer text-sm font-semibold text-[#0F172A] select-none">
                <span className="inline-flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#F97316]" />
                  Jump to Section
                </span>
                <span className="text-xs font-medium text-[#F97316]">
                  {toc.length + 1} sections
                </span>
              </summary>
              <nav aria-label="Mobile Table of Contents" className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {toc.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="px-2.5 py-1.5 rounded-lg text-sm text-[#475569] hover:bg-orange-50 hover:text-orange-700 transition-colors"
                  >
                    {item.title}
                  </a>
                ))}
                <a
                  href="#grievance-officer"
                  className="px-2.5 py-1.5 rounded-lg text-sm text-[#475569] hover:bg-orange-50 hover:text-orange-700 transition-colors"
                >
                  Grievance &amp; Support
                </a>
              </nav>
            </details>

            {/* At a Glance (Plain English Summary) Callout */}
            <section
              aria-label="Summary in Plain English"
              className="bg-orange-50/90 border border-orange-200 rounded-2xl p-6 sm:p-7 shadow-xs"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Info className="w-5 h-5" />
                </div>
                <div className="space-y-3 min-w-0">
                  <h2 className="text-lg font-bold font-heading text-[#0F172A]">
                    {summaryTitle}
                  </h2>
                  <ul className="space-y-2 text-sm sm:text-[15px] text-[#0F172A]/90 leading-relaxed">
                    {summaryPoints.map((point, index) => (
                      <li key={index} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F97316] mt-2 shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Main Policy Sections */}
            <article className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs space-y-8 text-[15px] sm:text-base text-[#475569] leading-relaxed">
              {children}
            </article>

            {/* Standardized Grievance Redressal & Official Support Box */}
            <section
              id="grievance-officer"
              className="scroll-mt-28 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold font-heading text-[#0F172A]">
                      Grievance Redressal &amp; Official Support
                    </h2>
                    <p className="text-xs sm:text-sm text-[#475569]">
                      In accordance with India&apos;s IT Rules &amp; Consumer Protection guidelines
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                  48-Hour Acknowledgement SLA
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Grievance Officer &amp; Founder
                  </p>
                  <p className="font-bold text-[#0F172A]">Rajat Agrawal</p>
                  <p className="text-xs text-[#475569]">
                    Operating Entity: Kaamigo (Mathura, UP)
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Official Support Email
                  </p>
                  <a
                    href="mailto:growwithrajat456@gmail.com"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#F97316] hover:text-[#EA580C] break-all"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>growwithrajat456@gmail.com</span>
                  </a>
                  <p className="text-xs text-[#475569]">
                    For privacy, refund, OTP disputes &amp; legal notices
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Phone / WhatsApp Support
                  </p>
                  <a
                    href="tel:+916396661099"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] hover:text-[#F97316]"
                  >
                    <Phone className="w-4 h-4 text-[#F97316] shrink-0" />
                    <span>+91 6396661099</span>
                  </a>
                  <p className="text-xs text-[#475569]">
                    Direct customer &amp; worker partner helpline
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Support Hours &amp; Location
                  </p>
                  <p className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                    <Clock className="w-4 h-4 text-[#F97316] shrink-0" />
                    <span>Mon – Sat, 9:00 AM – 7:00 PM IST</span>
                  </p>
                  <p className="text-xs text-[#475569]">
                    Mathura, Uttar Pradesh, India
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 print:hidden">
                <p className="text-xs text-[#475569]">
                  We acknowledge all formal complaints within 48 hours and aim to resolve them within 15 working days.
                </p>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>Open Contact Support Form</span>
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>

      <div className="mt-auto print:hidden">
        <Footer />
      </div>
    </main>
  );
}
