import type { Metadata } from "next";
import Link from "next/link";
import LegalPageLayout, { type LegalTocItem } from "@/components/legal/LegalPageLayout";

export const metadata: Metadata = {
  title: "Terms of Service - Kaamigo",
  description:
    "Official Terms of Service governing Customers and Worker Partners on Kaamigo, a hyperlocal zero-commission service marketplace in Mathura, Uttar Pradesh, India.",
};

const TOC: LegalTocItem[] = [
  { id: "acceptance", title: "1. Acceptance & Eligibility" },
  { id: "intermediary", title: "2. Intermediary Role" },
  { id: "dual-role", title: "3. Dual-Role Accounts & Fraud" },
  { id: "pricing", title: "4. Pricing & Zero Commission" },
  { id: "otp-protocol", title: "5. Booking & Doorstep OTP" },
  { id: "conduct", title: "6. Prohibited Conduct" },
  { id: "liability", title: "7. Disclaimers & Liability" },
  { id: "termination", title: "8. Suspension & Closure" },
  { id: "governing-law", title: "9. Law & Mathura Jurisdiction" },
];

export default function TermsPage() {
  return (
    <LegalPageLayout
      title="Terms of Service"
      subtitle="Clear, fair rules governing Customers and independent Worker Partners using the Kaamigo website and installable app."
      lastUpdated="December 1, 2026"
      summaryPoints={[
        "Kaamigo is a digital discovery and booking intermediary connecting customers with nearby independent workers — workers are independent professionals, not Kaamigo employees.",
        "Zero Commission on Labour: Kaamigo takes 0% cut from a worker's hard-earned wages. Customers may pay a transparent ₹10 platform/contact unlock fee via Razorpay (where applicable) and pay service wages directly to the worker.",
        "Always confirm identity at the doorstep: ask your assigned worker for their 4-digit Doorstep OTP before starting any job.",
        "Single-account Dual-Role mode lets you switch between Customer and Worker Partner profiles, but self-booking or fake OTP cycling is strictly prohibited.",
      ]}
      toc={TOC}
    >
      <section id="acceptance" className="scroll-mt-28 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          1. Acceptance of Terms &amp; Legal Eligibility
        </h2>
        <p>
          Welcome to <strong>Kaamigo</strong>, a hyperlocal service discovery and
          booking platform operated by <strong>Rajat Agrawal</strong> with its
          primary operations in <strong>Mathura, Uttar Pradesh, India</strong>.
          By accessing our website, Progressive Web App (PWA), booking a local
          service, or registering as a Worker Partner, you agree to be legally
          bound by these Terms of Service alongside our{" "}
          <Link href="/privacy" className="text-[#F97316] hover:underline font-medium">
            Privacy Policy
          </Link>
          ,{" "}
          <Link href="/refund-policy" className="text-[#F97316] hover:underline font-medium">
            Refund &amp; Cancellation Policy
          </Link>
          , and{" "}
          <Link href="/service-delivery" className="text-[#F97316] hover:underline font-medium">
            Service Delivery Policy
          </Link>
          .
        </p>
        <p>
          To create an account or transact on Kaamigo, you must be at least{" "}
          <strong>18 years of age</strong> and legally competent to enter into
          a binding contract under the <strong>Indian Contract Act, 1872</strong>.
          If you register on behalf of a shop, household, or establishment, you
          confirm that you hold full authority to accept these terms.
        </p>
      </section>

      <section id="intermediary" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          2. Platform Role &amp; Intermediary Status (IT Act, 2000)
        </h2>
        <p>
          Kaamigo operates strictly as an online technology marketplace and
          &ldquo;Intermediary&rdquo; within the meaning of the{" "}
          <strong>Information Technology Act, 2000</strong> and applicable Indian
          digital commerce guidelines. Our role is limited to helping Customers
          discover skilled tradespeople nearby (such as electricians, plumbers,
          carpenters, AC technicians, painters, and domestic helpers) and
          coordinating real-time job broadcasts.
        </p>
        <p>
          All Worker Partners listed on Kaamigo are <strong>independent service
          professionals</strong>. Nothing in these Terms creates an employment,
          partnership, joint venture, agency, or franchise relationship between
          Kaamigo and any Worker Partner. Service execution, workmanship, pricing
          estimates for extra spare parts, and statutory compliance rest between
          the Customer and the independent Worker.
        </p>
      </section>

      <section id="dual-role" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          3. User Accounts, Dual-Role Access &amp; Anti-Fraud Policy
        </h2>
        <p>
          You must provide accurate, truthful details including your valid Indian
          mobile number or Google email, locality, and (for Worker Partners)
          authentic skill categories and service areas. You are solely responsible
          for safeguarding OTPs, passwords, and active sessions on your device.
        </p>
        <p>
          Kaamigo supports a unified <strong>Dual-Role Account System</strong>,
          allowing a single verified mobile number or email account to switch
          seamlessly between <strong>Customer Mode</strong> and{" "}
          <strong>Worker Partner Mode</strong>. As a strict integrity safeguard:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>No Self-Booking:</strong> A user in Customer Mode is strictly
            prohibited from accepting their own live booking broadcast in Worker
            Partner Mode or booking any household/colleague account solely to
            manipulate ratings, stats, or rewards.
          </li>
          <li>
            <strong>No Fake OTP Cycling:</strong> Generating, guessing, or
            confirming Doorstep OTPs without physical arrival and genuine work
            verification is treated as platform fraud.
          </li>
          <li>
            Violation of Dual-Role integrity triggers immediate account freeze or
            permanent removal without notice.
          </li>
        </ul>
      </section>

      <section id="pricing" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          4. Pricing (INR), ₹10 Unlock Fee &amp; Zero-Commission Model
        </h2>
        <p>
          All monetary amounts displayed on Kaamigo are denominated strictly in{" "}
          <strong>Indian Rupees (INR / ₹)</strong>.
        </p>
        <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-4 sm:p-5 space-y-2.5 text-sm">
          <p className="font-semibold text-[#0F172A]">
            How Money Flows on Kaamigo (100% Transparent):
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>0% Commission on Worker Wages:</strong> Kaamigo does not
              deduct any commission percentage from a Worker Partner&apos;s
              labour charges. Workers keep 100% of the wage agreed directly with
              the Customer.
            </li>
            <li>
              <strong>Platform / Contact Unlock Fee (₹10):</strong> Where
              applicable, Customers pay a small, transparent{" "}
              <strong>₹10 platform unlock fee</strong> (or Workers subscribe to
              optional visibility plans) via <strong>Razorpay</strong> using UPI,
              Debit/Credit Cards, Wallets, or Netbanking to access verified
              worker contact details and live booking priority.
            </li>
            <li>
              <strong>Direct Wage Settlement:</strong> Inspection, spare-part
              purchases, and final labour charges are agreed upon mutually before
              work starts and paid directly by the Customer to the Worker via
              Cash or personal UPI after job inspection.
            </li>
          </ul>
        </div>
      </section>

      <section id="otp-protocol" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          5. Live Job Broadcast &amp; Doorstep 4-Digit OTP Safety Protocol
        </h2>
        <p>
          When a Customer requests an on-demand service, Kaamigo broadcasts the
          request in real time to available online Worker Partners matching that
          trade category within the nearby service radius (~5 km). Once the
          first eligible Worker accepts the request, the assignment is locked
          atomically to avoid double bookings.
        </p>
        <p>
          To protect households and eliminate impersonation, Kaamigo enforces a
          mandatory <strong>Anti-Fake Doorstep 4-Digit OTP Protocol</strong>:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            A unique <strong>4-digit Doorstep OTP</strong> is generated for the
            booking and displayed <strong>exclusively on the assigned Worker&apos;s
            Partner Dashboard</strong>.
          </li>
          <li>
            When the Worker reaches your doorstep, ask the Worker for their
            4-digit OTP and enter it into your Customer verification screen to
            confirm identity before granting home entry or starting repairs.
          </li>
          <li>
            Do not permit unknown individuals claiming to be from Kaamigo inside
            your premises if they cannot provide the matching 4-digit OTP and
            verified Partner profile.
          </li>
        </ul>
      </section>

      <section id="conduct" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          6. Prohibited Conduct &amp; Acceptable Use
        </h2>
        <p>Both Customers and Worker Partners agree not to:</p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            Post false bookings, prank service requests, abusive language,
            harassment, intimidation, or unsafe working conditions.
          </li>
          <li>
            Scrape, harvest, copy, or resell phone numbers, addresses, or profile
            lists from Kaamigo for unsolicited telemarketing or spam.
          </li>
          <li>
            Attempt to reverse-engineer, bypass security checks, tamper with
            Razorpay checkout flows, or initiate fraudulent chargebacks after
            receiving verified contact details or completed work.
          </li>
          <li>
            Use Kaamigo to request or render any service that violates applicable
            laws of India or municipal regulations.
          </li>
        </ul>
      </section>

      <section id="liability" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          7. Disclaimers, Safe Harbor &amp; Limitation of Liability
        </h2>
        <p>
          While Kaamigo encourages identity checks, OTP confirmation, and
          community ratings, Kaamigo does not employ Workers and does not
          guarantee uninterrupted uptime, workman warranties on spare parts, or
          absence of disputes during physical home visits. Customers should keep
          valuables secured and supervise on-site work appropriately.
        </p>
        <p>
          To the maximum extent permitted by Indian law, the platform is
          provided on an &ldquo;as-is&rdquo; and &ldquo;as-available&rdquo; basis.
          Kaamigo and its operator (Rajat Agrawal) shall not be liable for
          indirect, incidental, or consequential damages arising from offline
          interactions. In any verified claim directly attributable to the
          platform, Kaamigo&apos;s aggregate financial liability shall not exceed
          the platform fees (in INR) actually received by Kaamigo from you for
          the specific transaction during the preceding three (3) months.
        </p>
      </section>

      <section id="termination" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          8. Account Suspension, Termination &amp; Updates
        </h2>
        <p>
          We may temporarily restrict or permanently terminate any account if we
          detect safety complaints, verified payment disputes, OTP abuse, fake
          reviews, or repeated booking no-shows. You may discontinue using
          Kaamigo at any time or request full account deletion by writing to{" "}
          <a
            href="mailto:growwithrajat456@gmail.com"
            className="text-[#F97316] hover:underline font-medium"
          >
            growwithrajat456@gmail.com
          </a>
          .
        </p>
        <p>
          We may update these Terms from time to time to reflect regulatory
          updates, new features, or fee revisions. Updated versions take effect
          immediately upon posting with the revised &ldquo;Last Updated&rdquo;
          date above.
        </p>
      </section>

      <section id="governing-law" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          9. Governing Law &amp; Exclusive Jurisdiction
        </h2>
        <p>
          These Terms of Service are governed by and construed strictly in
          accordance with the laws of <strong>India</strong>. Before initiating
          formal legal action, users agree to first notify our Grievance Officer
          so we can attempt good-faith resolution within 15 working days. Any
          unresolved dispute arising out of or in connection with Kaamigo shall
          be subject to the <strong>exclusive jurisdiction of the competent
          courts located in Mathura, Uttar Pradesh, India</strong>.
        </p>
      </section>
    </LegalPageLayout>
  );
}
