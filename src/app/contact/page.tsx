import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import {
  Building2,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import ContactForm from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact Us - Kaamigo",
  description:
    "Official customer support, grievance redressal, and operating contact details for Kaamigo in Mathura, Uttar Pradesh, India.",
};

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#0F172A] overflow-x-clip flex flex-col">
      <Navbar />

      <div className="pt-24 pb-16 flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-orange-700 mb-3">
              <ShieldCheck className="w-3.5 h-3.5 text-orange-600" />
              Official Support &amp; Grievance Desk
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-heading text-[#0F172A] mb-3 tracking-tight">
              Contact Us
            </h1>
            <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
              Need help with a live booking, ₹10 unlock refund, OTP issue, or Worker Partner onboarding? Reach our Mathura support team directly.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            {/* Left Column: Verified Business & Grievance Details */}
            <aside className="lg:col-span-2 space-y-5">
              <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-5">
                <div>
                  <h2 className="text-lg font-bold font-heading text-[#0F172A]">
                    Kaamigo Support Information
                  </h2>
                  <p className="text-sm text-[#475569] mt-1">
                    Verified merchant &amp; grievance contact records.
                  </p>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#0F172A]">
                        Operating Entity &amp; Grievance Officer
                      </p>
                      <p className="text-[#475569]">
                        Kaamigo (Operated by <strong>Rajat Agrawal</strong>)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#0F172A]">
                        Registered Office / Operations
                      </p>
                      <p className="text-[#475569]">
                        Mathura, Uttar Pradesh, India
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#0F172A]">
                        Phone &amp; WhatsApp Helpline
                      </p>
                      <a
                        href="tel:+916396661099"
                        className="font-semibold text-[#F97316] hover:text-[#EA580C] transition-colors"
                      >
                        +91 6396661099
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A]">
                        Official Email
                      </p>
                      <a
                        href="mailto:growwithrajat456@gmail.com"
                        className="font-semibold text-[#F97316] hover:text-[#EA580C] transition-colors break-all"
                      >
                        growwithrajat456@gmail.com
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#0F172A]">
                        Support Hours
                      </p>
                      <p className="text-[#475569]">
                        Monday to Saturday, 9:00 AM – 7:00 PM IST
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Compliance Policies Box */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                  <FileText className="w-4 h-4 text-[#F97316]" />
                  <span>Policies &amp; Legal Transparency</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 text-sm">
                  <Link
                    href="/terms"
                    className="px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-[#475569] hover:text-orange-700 hover:border-orange-200 hover:bg-orange-50 transition-colors"
                  >
                    Terms of Service
                  </Link>
                  <Link
                    href="/privacy"
                    className="px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-[#475569] hover:text-orange-700 hover:border-orange-200 hover:bg-orange-50 transition-colors"
                  >
                    Privacy Policy
                  </Link>
                  <Link
                    href="/refund-policy"
                    className="px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-[#475569] hover:text-orange-700 hover:border-orange-200 hover:bg-orange-50 transition-colors"
                  >
                    Refund &amp; Cancellation Policy
                  </Link>
                  <Link
                    href="/service-delivery"
                    className="px-3 py-2 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-[#475569] hover:text-orange-700 hover:border-orange-200 hover:bg-orange-50 transition-colors"
                  >
                    Service Delivery Policy
                  </Link>
                </div>
              </div>
            </aside>

            {/* Right Column: Interactive Email Support Form */}
            <div className="lg:col-span-3 bg-white rounded-2xl p-6 sm:p-10 border border-slate-200 shadow-xs">
              <div className="flex items-center gap-3 mb-6 pb-5 border-b border-slate-100">
                <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center text-orange-600 shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-[#0F172A]">
                    Send Us a Message
                  </h2>
                  <p className="text-sm text-[#475569]">
                    We acknowledge support &amp; refund queries within 24–48 hours.
                  </p>
                </div>
              </div>
              <ContactForm />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-auto">
        <Footer />
      </div>
    </main>
  );
}
