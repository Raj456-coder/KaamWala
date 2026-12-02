import type { Metadata } from "next";
import Link from "next/link";
import LegalPageLayout, { type LegalTocItem } from "@/components/legal/LegalPageLayout";

export const metadata: Metadata = {
  title: "Service Delivery Policy - Kaamigo",
  description:
    "Digital delivery of contact unlocks, live booking confirmations, 4-digit Doorstep OTPs, and on-site local service execution on Kaamigo.",
};

const TOC: LegalTocItem[] = [
  { id: "digital-delivery", title: "1. Zero Physical Shipping" },
  { id: "delivery-timeline", title: "2. Instant Digital Timeline" },
  { id: "onsite-execution", title: "3. On-Site Work & ~5 km Zones" },
  { id: "otp-check", title: "4. 4-Digit Doorstep Verification" },
  { id: "delays-support", title: "5. Delays & Resolution" },
];

export default function ServiceDeliveryPage() {
  return (
    <LegalPageLayout
      title="Service Delivery Policy"
      subtitle="How Kaamigo fulfills digital contact unlocks, booking alerts, and on-site local worker visits in Mathura & supported areas."
      lastUpdated="December 1, 2026"
      summaryPoints={[
        "Zero Physical Shipping: Kaamigo sells no physical parcels or retail goods — everything purchased on Kaamigo is delivered electronically.",
        "Instant Digital Fulfillment: Verified worker contact unlocks, live booking locks, and 4-digit Doorstep OTPs appear immediately inside your dashboard upon confirmation.",
        "Physical home/shop repairs take place on-site at your doorstep by independent local Worker Partners within our active ~5 km matching radius (Mathura, UP and expansion zones).",
        "If an assigned worker gets delayed or fails to arrive, you can re-broadcast at no extra cost or request support within 24 hours.",
      ]}
      toc={TOC}
    >
      <section id="digital-delivery" className="scroll-mt-28 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          1. Nature of Services &amp; Zero Physical Shipping
        </h2>
        <p>
          <strong>Kaamigo</strong> is a purely digital hyperlocal service
          discovery marketplace. We do <strong>not</strong> manufacture, stock,
          sell, pack, or courier physical retail goods or hardware parcels.
        </p>
        <p>
          All online transactions paid directly to Kaamigo via Razorpay (in{" "}
          <strong>INR / ₹</strong>) pertain exclusively to{" "}
          <strong>digital platform access and booking services</strong>,
          including:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            Instant access to verified Worker Partner contact details (₹10
            contact unlock fee, where applicable).
          </li>
          <li>
            Real-time service broadcast dispatch to nearby online Workers and
            atomic booking lock confirmation.
          </li>
          <li>
            Generation of your booking-specific{" "}
            <strong>4-digit Doorstep Identity Verification OTP</strong>.
          </li>
          <li>
            Optional promotional Worker Partner visibility plans on the Kaamigo
            platform.
          </li>
        </ul>
      </section>

      <section id="delivery-timeline" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          2. Digital Fulfillment Timeline (Instant Activation)
        </h2>
        <p>
          Because digital platform access requires no courier transit, delivery
          is <strong>instantaneous</strong>:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Contact Unlocks &amp; Worker Plans:</strong> Activated
            immediately on-screen (typically within <strong>5–30 seconds</strong>)
            once Razorpay confirms payment capture.
          </li>
          <li>
            <strong>Live Job Broadcasts:</strong> Transmitted in real time via
            Firestore push alerts to matching online Workers within seconds of
            booking submission.
          </li>
          <li>
            <strong>Network Delay Buffer:</strong> In rare mobile network drops
            or bank webhook delays, confirmation completes automatically within
            up to <strong>5 minutes</strong>. If your money was debited and your
            screen did not update, please contact support immediately with your
            Razorpay Payment ID.
          </li>
        </ul>
      </section>

      <section id="onsite-execution" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          3. On-Site Physical Work Execution &amp; Service Areas
        </h2>
        <p>
          Actual physical services (such as Electrical work, Plumbing,
          Carpentry, AC Repair, Painting, and Household Cleaning) are fulfilled{" "}
          <strong>on-site at the Customer&apos;s doorstep or shop address</strong>{" "}
          by independent Worker Partners.
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Active Coverage:</strong> Primarily operating across{" "}
            <strong>Mathura, Uttar Pradesh, India</strong> and newly onboarded
            Tier-2/3 hyperlocal neighbourhoods where verified partners are active.
          </li>
          <li>
            <strong>~5 km Hyperlocal Radius:</strong> Our Geofire proximity engine
            matches online Workers within roughly a 5 km service zone to keep
            travel quick and local.
          </li>
          <li>
            <strong>Arrival Windows:</strong> Physical arrival times depend on
            real-time partner availability, distance, local traffic, weather,
            and the mutual slot confirmed with your accepted Worker Partner
            (typically within 30–90 minutes for urgent on-demand jobs).
          </li>
        </ul>
      </section>

      <section id="otp-check" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          4. Doorstep Arrival Verification (4-Digit OTP Handshake)
        </h2>
        <p>
          To ensure safe and authentic on-site delivery, every accepted booking
          uses Kaamigo&apos;s <strong>4-digit Doorstep OTP</strong> system:
        </p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>
            Your assigned Worker Partner sees the unique 4-digit OTP strictly on
            their Partner Dashboard.
          </li>
          <li>
            Upon arrival at your doorstep, ask the Worker to read out the 4-digit
            OTP and enter it on your Customer screen.
          </li>
          <li>
            Matching OTP confirms that the exact verified professional assigned
            to your booking has arrived, authorizing the start of on-site work.
          </li>
        </ol>
      </section>

      <section id="delays-support" className="scroll-mt-28 space-y-3 pt-6 border-t border-slate-100">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0F172A]">
          5. Service Delays, Non-Arrival &amp; Support Resolution
        </h2>
        <p>
          If an assigned Worker Partner gets delayed unexpectedly, cancels at
          the last moment, or cannot be reached after digital contact unlock:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            You may re-open a fresh booking broadcast on Kaamigo anytime with no
            platform penalty.
          </li>
          <li>
            If you paid a ₹10 digital unlock fee and the unlocked number failed
            to connect or the accepted Worker failed to show up, email{" "}
            <a
              href="mailto:growwithrajat456@gmail.com"
              className="text-[#F97316] hover:underline font-medium"
            >
              growwithrajat456@gmail.com
            </a>{" "}
            or call{" "}
            <a
              href="tel:+916396661099"
              className="text-[#0F172A] hover:text-[#F97316] font-semibold"
            >
              +91 6396661099
            </a>{" "}
            within 24 hours. Eligible cases qualify for a full refund under our{" "}
            <Link
              href="/refund-policy"
              className="text-[#F97316] hover:underline font-medium"
            >
              Refund &amp; Cancellation Policy
            </Link>
            .
          </li>
        </ul>
      </section>
    </LegalPageLayout>
  );
}
