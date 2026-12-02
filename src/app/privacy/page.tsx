import type { Metadata } from "next";
import Link from "next/link";
import LegalPageLayout, { type LegalTocItem } from "@/components/legal/LegalPageLayout";

export const metadata: Metadata = {
  title: "Privacy Policy - Kaamigo",
  description:
    "How Kaamigo collects, uses, safeguards, and deletes personal data under India's IT Rules and DPDP Act, 2023, including PCI-DSS Razorpay security.",
};

const TOC: LegalTocItem[] = [
  { id: "overview", title: "1. Scope & Indian Compliance" },
  { id: "collection", title: "2. Data We Collect" },
  { id: "payments", title: "3. Payment Security (Razorpay)" },
  { id: "processors", title: "4. Third-Party Processors" },
  { id: "storage-retention", title: "5. Cookies, PWA & Retention" },
  { id: "your-rights", title: "6. Deletion & Data Rights" },
  { id: "security", title: "7. Security & Age Policy" },
];

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      subtitle="Transparent disclosure of what data Kaamigo collects, why we need it for hyperlocal service matching, and how you control it."
      lastUpdated="December 1, 2026"
      summaryPoints={[
        "We collect only what is needed to match you with nearby local workers: your name, phone/email, approximate ~5 km locality, and service search details.",
        "Zero Card or PIN Storage: All online platform fees are processed directly by PCI-DSS compliant Razorpay — Kaamigo never accesses or saves your card number, CVV, netbanking login, or UPI PIN.",
        "We never sell, rent, or trade your mobile number or home address to advertising networks or third-party telemarketers.",
        "You can delete your account and personal records anytime by emailing growwithrajat456@gmail.com (fulfilled within 7 working days).",
      ]}
      toc={TOC}
    >
      <section id="overview" className="scroll-mt-28 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          1. Scope &amp; Alignment with Indian Privacy Laws
        </h2>
        <p>
          <strong>Kaamigo</strong> (operated by <strong>Rajat Agrawal</strong>,
          Mathura, Uttar Pradesh, India) respects your privacy and handles your
          personal data strictly in accordance with the{" "}
          <strong>Information Technology Act, 2000</strong>, the{" "}
          <strong>Information Technology (Reasonable Security Practices and
          Procedures and Sensitive Personal Data or Information) Rules, 2011</strong>,
          and the core consent and transparency principles of India&apos;s{" "}
          <strong>Digital Personal Data Protection (DPDP) Act, 2023</strong>.
        </p>
        <p>
          This policy explains how we collect, process, store, and delete data
          across our web app, installable Progressive Web App (PWA), Customer Mode,
          and Worker Partner Mode.
        </p>
      </section>

      <section id="collection" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          2. Information We Collect &amp; Why We Collect It
        </h2>
        <p>
          We follow strict data minimization and collect only information
          required to deliver reliable hyperlocal service matching:
        </p>
        <ul className="list-disc pl-5 space-y-2.5">
          <li>
            <strong>Identity &amp; Authentication Data:</strong> Your name,
            mobile number, email address, Google profile basics (when signing in
            with Google), Dual-Role access status (<code>customer</code> /{" "}
            <code>worker</code>), and encrypted authentication tokens managed
            by Firebase Authentication.
          </li>
          <li>
            <strong>Hyperlocal Location Data (~5 km Service Radius):</strong>{" "}
            City, neighbourhood/locality, PIN code, and browser/device GPS
            coordinates (only when you permit location access) used strictly to
            discover available Worker Partners within approximately 5 km and show
            estimated distance.
          </li>
          <li>
            <strong>Vernacular Search &amp; Booking Context:</strong> Service
            requests written in English, Hindi, or Hinglish—including smart text
            parsed via the <strong>Google Gemini API</strong> to identify the
            right local skill category—plus booking timestamps and 4-digit
            Doorstep OTP verification status.
          </li>
          <li>
            <strong>Worker Partner Profile Information:</strong> Trade skill
            category (e.g., Electrician, Plumber, Carpenter), service locality,
            experience details, duty status (Online/Offline), job completion
            counts, and customer review ratings shown publicly on the marketplace.
          </li>
        </ul>
      </section>

      <section id="payments" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          3. Payment Processing &amp; Zero Card Storage (Razorpay PCI-DSS)
        </h2>
        <p>
          Any online platform charges (such as the transparent ₹10 verified
          contact unlock fee or optional Worker Partner plans, always billed in{" "}
          <strong>INR / ₹</strong>) are processed end-to-end by{" "}
          <strong>Razorpay Software Private Limited</strong>, a RBI-regulated,
          <strong> PCI-DSS Level 1 compliant</strong> payment gateway.
        </p>
        <div className="rounded-xl bg-orange-50/80 border border-orange-200 p-4 text-sm text-[#0F172A]">
          <strong>Important Payment Security Guarantee:</strong> Kaamigo{" "}
          <strong>never captures, transmits through our servers, or stores</strong>{" "}
          your credit/debit card numbers, expiry dates, CVV, netbanking
          credentials, or UPI PINs. We store only non-sensitive payment receipts
          (Razorpay Order ID, Payment ID, INR amount, payment status, and date)
          solely for order verification, accounting, and refund issuance.
        </div>
      </section>

      <section id="processors" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          4. When &amp; With Whom Information Is Shared
        </h2>
        <p>
          <strong>We do not sell your personal information.</strong> Data is
          shared strictly on a functional need-to-know basis:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Between Matched Customers &amp; Workers:</strong> Once a
            booking is accepted or a contact unlock is completed, relevant name,
            phone contact, and service locality details are shared solely so the
            service can be fulfilled.
          </li>
          <li>
            <strong>Firebase &amp; Google Cloud:</strong> Hosts authentication
            sessions and real-time Cloud Firestore booking/profile records.
          </li>
          <li>
            <strong>Google Gemini API:</strong> Processes search descriptions
            and vernacular queries into structured category matches (financial
            credentials and passwords are never sent to AI models).
          </li>
          <li>
            <strong>Razorpay:</strong> Processes encrypted INR checkout flows
            and source-account refunds.
          </li>
          <li>
            <strong>Vercel:</strong> Delivers our Next.js web application and
            maintains transient technical server logs for security monitoring.
          </li>
          <li>
            <strong>Legal &amp; Regulatory Obligations:</strong> Disclosed only
            if compelled by a valid court order, law enforcement directive, or
            statutory requirement under Indian law.
          </li>
        </ul>
      </section>

      <section id="storage-retention" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          5. Cookies, Browser Storage, PWA Cache &amp; Retention
        </h2>
        <p>
          Kaamigo uses minimal cookies and browser storage (such as{" "}
          <code>localStorage</code>) purely for essential functionality—such as
          keeping you signed in, preserving your Dual-Role switch state (
          <code>activeMode</code>), and remembering display preferences.
        </p>
        <p>
          When installed as a <strong>Progressive Web App (PWA)</strong>, our
          Service Worker caches static interface assets (such as icons, fonts,
          and app shells) to load smoothly on Tier-2/3 mobile networks. By
          design, we <strong>never cache</strong> dynamic API calls (
          <code>/api/*</code>), Firebase authentication endpoints, real-time
          Firestore streams, or Razorpay checkout pages.
        </p>
        <p>
          We retain your active account details only for as long as you maintain
          an account with Kaamigo, or for limited statutory periods required for
          payment audit logs, fraud prevention, and tax compliance.
        </p>
      </section>

      <section id="your-rights" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          6. Your Rights &amp; 7-Day Data Deletion Request
        </h2>
        <p>You have full control over your personal information on Kaamigo:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Access &amp; Correction:</strong> Edit your profile name,
            area, and worker trade skills directly inside your dashboard at any
            time.
          </li>
          <li>
            <strong>Location Control:</strong> Revoke or adjust GPS location
            permissions in your browser or mobile settings whenever you choose.
          </li>
          <li>
            <strong>Account &amp; Data Deletion:</strong> Email{" "}
            <a
              href="mailto:growwithrajat456@gmail.com"
              className="text-[#F97316] hover:underline font-medium"
            >
              growwithrajat456@gmail.com
            </a>{" "}
            or submit a request via our{" "}
            <Link href="/contact" className="text-[#F97316] hover:underline font-medium">
              Contact Support page
            </Link>{" "}
            mentioning your registered email or mobile number. Upon quick
            ownership verification, we permanently erase your personal profile
            within <strong>7 working days</strong> (retaining only non-erasable
            statutory tax/payment transaction logs where mandated by law).
          </li>
        </ul>
      </section>

      <section id="security" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          7. Security Safeguards &amp; Children&apos;s Privacy
        </h2>
        <p>
          We protect your data using HTTPS/TLS encryption in transit, strict
          Firebase access rules, atomic database transactions to prevent double
          bookings, and Doorstep 4-digit OTP checks so sensitive home addresses
          are shared responsibly.
        </p>
        <p>
          Kaamigo is intended strictly for adults aged{" "}
          <strong>18 years and older</strong>. We do not knowingly collect
          personal data from minors under 18. If a minor has submitted personal
          data without guardian consent, please alert our Grievance Officer at{" "}
          <a
            href="mailto:growwithrajat456@gmail.com"
            className="text-[#F97316] hover:underline font-medium"
          >
            growwithrajat456@gmail.com
          </a>{" "}
          for prompt deletion.
        </p>
      </section>
    </LegalPageLayout>
  );
}
