import type { Metadata } from "next";
import Link from "next/link";
import LegalPageLayout, { type LegalTocItem } from "@/components/legal/LegalPageLayout";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy - Kaamigo",
  description:
    "Clear refund, booking cancellation, and Razorpay 5–7 business day settlement rules for Customers and Worker Partners on Kaamigo.",
};

const TOC: LegalTocItem[] = [
  { id: "booking-cancellation", title: "1. Live Booking Cancellation" },
  { id: "unlock-fee", title: "2. ₹10 Unlock Fee Refunds" },
  { id: "worker-plans", title: "3. Worker Visibility Plans" },
  { id: "worker-wages", title: "4. Direct Worker Wages" },
  { id: "refund-timeline", title: "5. Settlement Timeline" },
  { id: "how-to-request", title: "6. How to Request a Refund" },
];

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout
      title="Refund & Cancellation Policy"
      subtitle="Fair, human-friendly rules for live job cancellations, ₹10 contact unlock refunds, and Razorpay settlement timelines."
      lastUpdated="December 1, 2026"
      summaryPoints={[
        "Cancel anytime for free (₹0 fee) while your booking is still in 'searching' state before a nearby worker accepts.",
        "Platform/contact unlock fees (₹10 via Razorpay) are 100% refunded within 24 hours if you hit a gateway glitch, duplicate charge, or a dead/unreachable worker phone number.",
        "Kaamigo never collects worker labour wages (0% commission) — any offline Cash or direct UPI labour payments are settled directly with the worker.",
        "Approved refunds are initiated within 2 business days and credited back within 5–7 business days via Razorpay.",
      ]}
      toc={TOC}
    >
      <section id="booking-cancellation" className="scroll-mt-28 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          1. Live Booking Cancellation Rules
        </h2>
        <p>
          We understand home repair plans can change unexpectedly. Our live
          dispatch system keeps booking cancellations simple and penalty-free:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Free Cancellation During Searching:</strong> You may cancel
            any live booking request completely free of charge (<strong>₹0
            cancellation fee</strong>) at any point while its status is{" "}
            <code>searching</code> before a Worker Partner locks the job.
          </li>
          <li>
            <strong>Cancellation After Worker Acceptance:</strong> Once an
            independent Worker Partner accepts your request and prepares to
            travel, please cancel immediately from your Dashboard and inform
            the Worker courteously by phone so they can accept other nearby
            jobs without wasted travel time.
          </li>
        </ul>
      </section>

      <section id="unlock-fee" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          2. Platform &amp; Contact Unlock Fee (₹10) — Refund Policy
        </h2>
        <p>
          Because a verified Worker Partner&apos;s contact information and
          priority booking slot are delivered digitally and instantaneously upon
          checkout, the transparent <strong>₹10 platform unlock fee</strong>{" "}
          (paid via Razorpay in INR) is generally non-refundable once the
          contact details have been revealed.
        </p>
        <p>
          However, we offer a <strong>100% No-Hassle Refund Guarantee</strong>{" "}
          when you report an issue within <strong>24 hours</strong> of payment
          under any of the following genuine scenarios:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Payment Gateway Glitch:</strong> Your bank/UPI account was
            debited via Razorpay, but the contact unlock or booking status did
            not activate on your screen.
          </li>
          <li>
            <strong>Duplicate Charge:</strong> You were accidentally charged
            more than once for the same unlock or single booking request.
          </li>
          <li>
            <strong>Dead or Unreachable Worker Number:</strong> The unlocked
            worker contact number is invalid, out of service, permanently
            switched off, or non-responsive across reasonable retry attempts.
          </li>
          <li>
            <strong>Verified Worker No-Show:</strong> An assigned Worker accepted
            your job after payment unlock but failed to arrive or respond within
            the agreed window and no replacement worker accepted your request.
          </li>
        </ul>
      </section>

      <section id="worker-plans" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          3. Optional Worker Visibility Plans &amp; Subscriptions
        </h2>
        <p>
          Core Worker Partner registration and earning labour wages on Kaamigo
          carry <strong>0% commission</strong>. Where Worker Partners choose to
          purchase optional promotional visibility plans, verification badges,
          or priority listing packs in INR via Razorpay:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            Active plan periods cannot be partially refunded mid-cycle once
            promotional visibility has commenced, unless required under
            applicable consumer law.
          </li>
          <li>
            Duplicate billing or failed plan activation despite INR payment
            debit is eligible for a <strong>100% refund</strong> upon
            verification.
          </li>
          <li>
            If recurring auto-renewal applies to a plan, you may cancel anytime
            before the next billing date so no further charges are taken.
          </li>
        </ul>
      </section>

      <section id="worker-wages" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          4. Direct Worker Wages Disclaimer (Zero-Commission Model)
        </h2>
        <p>
          Kaamigo operates strictly as a zero-commission discovery platform.
          We do <strong>not</strong> hold, intermediate, or collect the
          worker&apos;s actual repair/labour fees or spare-part costs — Customers
          pay the Worker directly via Cash or personal UPI after inspecting work
          at the doorstep.
        </p>
        <p>
          Accordingly, Kaamigo cannot process automated Razorpay refunds for
          offline cash or direct UPI transfers made personally to an independent
          Worker. However, our support team will assist in good faith to mediate
          pricing or workmanship misunderstandings and take strict account action
          against misbehaving partners.
        </p>
      </section>

      <section id="refund-timeline" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          5. Refund Processing &amp; Bank Settlement Timeline
        </h2>
        <div className="rounded-xl bg-orange-50/90 border border-orange-200 p-5 text-[#0F172A] shadow-xs">
          <p className="font-bold leading-relaxed">
            Approved refunds are initiated within 2 business days and credited
            back to the original payment method (UPI, Card, or Bank Account)
            within 5–7 business days via Razorpay, depending on your bank&apos;s
            processing cycle.
          </p>
        </div>
        <p>
          We do not issue platform refunds in cash or to third-party bank
          accounts — every Razorpay refund returns strictly to the source payment
          instrument used during checkout. Public holidays and bank clearing
          windows may affect exact reflection times by 1–2 days.
        </p>
      </section>

      <section id="how-to-request" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          6. How to Request a Refund
        </h2>
        <p>
          To request an eligible refund or report a failed/duplicate Razorpay
          transaction, reach out within <strong>24–48 hours</strong> using any
          of the channels below:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Email:</strong>{" "}
            <a
              href="mailto:growwithrajat456@gmail.com"
              className="text-[#F97316] hover:underline font-medium"
            >
              growwithrajat456@gmail.com
            </a>{" "}
            with subject <code>Refund Request - [Your Mobile Number]</code>
          </li>
          <li>
            <strong>Phone / WhatsApp Support:</strong>{" "}
            <a
              href="tel:+916396661099"
              className="text-[#0F172A] hover:text-[#F97316] font-semibold"
            >
              +91 6396661099
            </a>{" "}
            (Monday to Saturday, 9:00 AM – 7:00 PM IST)
          </li>
          <li>
            <strong>Online Form:</strong> Submit details directly via our{" "}
            <Link href="/contact" className="text-[#F97316] hover:underline font-medium">
              Contact Us page
            </Link>
            .
          </li>
        </ul>
        <p className="text-sm text-slate-600">
          Please include your <strong>Registered Name</strong>,{" "}
          <strong>Mobile Number</strong>, <strong>Razorpay Payment ID</strong>{" "}
          (e.g., <code>pay_...</code>) or UPI Reference ID, and a brief note so
          we can verify and trigger your refund quickly.
        </p>
      </section>
    </LegalPageLayout>
  );
}
