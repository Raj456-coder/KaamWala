"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import { motion } from "framer-motion";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import {
  Search,
  X,
  Sparkles,
  Zap,
  Wrench,
  Hammer,
  Paintbrush,
  Snowflake,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  Phone,
  User,
  Radio,
  Navigation,
  AlertCircle,
  IndianRupee,
  FileText,
} from "lucide-react";
import BookingWizardModal from "@/components/booking/BookingWizardModal";
import { CATEGORIZED_SERVICES, CategorizedService } from "@/lib/ai/multilingualParser";
import { CATEGORIES, getCategoryBySlug } from "@/lib/data/categories";
import { createBroadcastBooking, normalizeCategorySlug } from "@/services/bookingService";
import { useAuth } from "@/hooks/useAuth";

const QUICK_CATEGORIES = [
  { slug: "electrician", label: "Electrician (Bijli Mistri)", icon: Zap },
  { slug: "plumber", label: "Plumber (Nal Mistri)", icon: Wrench },
  { slug: "carpenter", label: "Carpenter (Badhai)", icon: Hammer },
  { slug: "ac-repair", label: "AC & Cooler Repair", icon: Snowflake },
  { slug: "painter", label: "Painter (Putty/Paint)", icon: Paintbrush },
  { slug: "house-maid", label: "House Maid (Safai)", icon: Sparkles },
];

export default function RapidoBookingPage() {
  const router = useRouter();
  const { user, profile } = useAuth();

  // Quick Broadcast Form State
  const [selectedSlug, setSelectedSlug] = useState<string>("electrician");
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [address, setAddress] = useState<string>("");
  const [landmark, setLandmark] = useState<string>("");
  const [city, setCity] = useState<string>("Mathura");
  const [description, setDescription] = useState<string>("");
  const [estimatedPrice, setEstimatedPrice] = useState<number>(149);
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [detectingGps, setDetectingGps] = useState<boolean>(false);
  const [submittingBroadcast, setSubmittingBroadcast] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Browse & Wizard Modal State (preserved)
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(false);
  const [activeServiceForWizard, setActiveServiceForWizard] = useState<CategorizedService | null>(null);

  // Read optional `?category=` query param cleanly on client mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const params = new URLSearchParams(window.location.search);
        const catParam = params.get("category");
        if (catParam) {
          const slug = normalizeCategorySlug(catParam);
          const found = getCategoryBySlug(slug);
          if (found) {
            setSelectedSlug(found.slug);
            setEstimatedPrice(found.startingPrice);
          }
        }
      } catch {
        // Ignore URL parsing errors
      }
    }
  }, []);

  // Sync user defaults cleanly without overwriting typed edits
  useEffect(() => {
    if (profile?.name || user?.displayName) {
      setCustomerName((prev) => prev || profile?.name || user?.displayName || "");
    }
    if (profile?.phone || user?.phoneNumber) {
      setCustomerPhone((prev) => prev || profile?.phone || user?.phoneNumber || "");
    }
    if (profile?.city) {
      setCity((prev) => (prev === "Mathura" && profile?.city ? profile.city : prev));
    }
  }, [profile?.name, profile?.phone, profile?.city, user?.displayName, user?.phoneNumber]);

  const selectedCategoryObj = useMemo(
    () => getCategoryBySlug(selectedSlug) || CATEGORIES[0],
    [selectedSlug]
  );

  const handleCategoryChange = (slug: string) => {
    setSelectedSlug(slug);
    const meta = getCategoryBySlug(slug);
    if (meta) {
      setEstimatedPrice(meta.startingPrice);
    }
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setFormError("Geolocation is not supported by your browser.");
      return;
    }

    setDetectingGps(true);
    setFormError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoordinates({ latitude, longitude });
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          if (res.ok) {
            const data = await res.json();
            if (data.display_name) {
              setAddress(data.display_name.slice(0, 90));
            }
            const detectedCity = data.address?.city || data.address?.town || data.address?.suburb;
            if (detectedCity) setCity(detectedCity);
          }
        } catch {
          setAddress(`Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`);
        } finally {
          setDetectingGps(false);
        }
      },
      () => {
        setDetectingGps(false);
        setFormError("Could not detect GPS. Please type your address manually (e.g., Holi Gate, Mathura).");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleBroadcastSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent("/book?category=" + selectedSlug)}`);
      return;
    }

    if (!customerName.trim()) {
      setFormError("Please enter your name.");
      return;
    }
    if (!customerPhone.trim() || customerPhone.replace(/\D/g, "").length < 10) {
      setFormError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!address.trim()) {
      setFormError("Please enter your address or locality (e.g., Holi Gate, Mathura).");
      return;
    }

    setSubmittingBroadcast(true);
    const problemText = description.trim() || `Need verified ${selectedCategoryObj.name}`;
    const { bookingId, error } = await createBroadcastBooking({
      customerId: user.uid,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      category: selectedSlug,
      categoryLabel: selectedCategoryObj.name,
      address: address.trim(),
      city: city.trim() || "Mathura",
      landmark: landmark.trim(),
      problemDescription: problemText,
      description: problemText,
      estimatedPrice: Number(estimatedPrice) || selectedCategoryObj.startingPrice,
      coordinates,
    });

    if (error || !bookingId) {
      setSubmittingBroadcast(false);
      setFormError(error || "Could not create broadcast request. Please try again.");
      return;
    }

    // Immediately redirect customer to live tracking & OTP security screen
    router.push(`/bookings/${bookingId}`);
  };

  const filteredServices = useMemo(() => {
    return CATEGORIZED_SERVICES.filter((service) => {
      const q = searchQuery.toLowerCase().trim();
      return (
        !q ||
        service.name.toLowerCase().includes(q) ||
        service.hindiName.toLowerCase().includes(q) ||
        service.description.en.toLowerCase().includes(q)
      );
    });
  }, [searchQuery]);

  const handleOpenScheduledWizard = (service: CategorizedService) => {
    setActiveServiceForWizard(service);
    setIsWizardOpen(true);
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between text-[#0F172A]">
      <div>
        <Navbar />

        <div className="pt-24 pb-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            {/* Hero Header */}
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-orange-50 text-orange-600 border border-orange-200 shadow-2xs">
                <Radio className="w-3.5 h-3.5 text-orange-500 animate-pulse" />
                <span>Live Nearby Worker Dispatch</span>
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                <span className="text-slate-600 font-semibold">Protected with Doorstep OTP</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black font-heading text-slate-900 tracking-tight">
                Book a Verified <span className="text-orange-500">Local Pro</span> Now
              </h1>
              <p className="text-base text-slate-600 max-w-2xl mx-auto">
                Broadcast your job instantly to online workers nearby in Mathura. Verify the worker&apos;s
                4-digit Kaamigo OTP at your doorstep before entry.
              </p>
            </div>

            {/* ============================================================ */}
            {/* INSTANT BROADCAST BOOKING CARD */}
            {/* ============================================================ */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Zap className="w-5 h-5 text-white" />
                  <h2 className="font-extrabold text-lg">Instant Broadcast Request</h2>
                </div>
                <span className="text-xs font-semibold bg-white/20 px-3 py-1 rounded-full self-start sm:self-auto">
                  Selected: {selectedCategoryObj.name} ({selectedCategoryObj.localName})
                </span>
              </div>

              <form onSubmit={handleBroadcastSubmit} className="p-6 sm:p-8 space-y-6">
                {!user && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-amber-900">
                    <span className="font-medium">
                      Please log in first so your real-time booking &amp; doorstep OTP can be tracked securely.
                    </span>
                    <Link
                      href={`/login?redirect=${encodeURIComponent("/book?category=" + selectedSlug)}`}
                      className="px-4 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs whitespace-nowrap text-center"
                    >
                      Log In to Book
                    </Link>
                  </div>
                )}

                {/* Quick Skill Selector Pills */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    1. Choose Service Category *
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_CATEGORIES.map((item) => {
                      const Icon = item.icon;
                      const active = selectedSlug === item.slug;
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => handleCategoryChange(item.slug)}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                            active
                              ? "bg-orange-500 text-white border-orange-500 shadow-sm shadow-orange-500/20"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}

                    <select
                      value={selectedSlug}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                      aria-label="All categories dropdown"
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 focus:outline-none focus:border-orange-500"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.slug} value={cat.slug}>
                          {cat.name} ({cat.localName}) — Starts ₹{cat.startingPrice}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Customer Info Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Your Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        required
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Mobile Number *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                        required
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                      />
                    </div>
                  </div>
                </div>

                {/* Address & Location Row */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700">
                      Service Address / Location *
                    </label>
                    <button
                      type="button"
                      onClick={handleDetectLocation}
                      disabled={detectingGps}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      {detectingGps ? "Detecting GPS..." : "Use Live GPS"}
                    </button>
                  </div>

                  <div className="relative">
                    <MapPin className="w-4 h-4 text-orange-500 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. House 42, Holi Gate, Mathura"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Landmark (Optional)
                      </label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="Near PNB Bank / Crossing"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Mathura"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Estimated Rate (₹)
                      </label>
                      <div className="relative">
                        <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="number"
                          min={50}
                          value={estimatedPrice}
                          onChange={(e) => setEstimatedPrice(Number(e.target.value) || 0)}
                          className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs sm:text-sm font-bold text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Problem Description */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Problem Description (What needs fixing?)
                  </label>
                  <div className="relative">
                    <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g. Main switchboard sparking and ceiling fan regulator not working..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm text-slate-900 focus:bg-white focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>
                </div>

                {formError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>
                      Direct payment to worker upon completion. Doorstep 4-digit OTP identity check included.
                    </span>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    isLoading={submittingBroadcast}
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                    className="bg-orange-500 hover:bg-orange-600 text-white font-bold shadow-md shadow-orange-500/25 whitespace-nowrap"
                  >
                    {submittingBroadcast ? "Broadcasting..." : "Broadcast & Find Worker"}
                  </Button>
                </div>
              </form>
            </div>

            {/* ============================================================ */}
            {/* SCHEDULED SERVICE PACKAGES (PRESERVED WIZARD OPTION) */}
            {/* ============================================================ */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold font-heading text-slate-900">
                    Or Schedule a Timed Service Slot
                  </h2>
                  <p className="text-xs text-slate-500">
                    Choose a specific arrival window &amp; inspect rate cards
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter service cards..."
                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredServices.map((service) => (
                  <motion.div
                    key={service.id}
                    whileHover={{ y: -2 }}
                    className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-orange-300 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="font-bold text-slate-900 text-base">{service.name}</span>
                        <Badge variant="primary" size="sm">
                          {service.hourlyRange}
                        </Badge>
                      </div>
                      <p className="text-xs font-semibold text-emerald-700 mb-1.5">
                        {service.hindiName}
                      </p>
                      <p className="text-xs text-slate-500 line-clamp-2 mb-4">
                        {service.description.en}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          handleCategoryChange(service.id);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-600 text-xs font-bold transition-colors cursor-pointer"
                      >
                        Broadcast Now
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenScheduledWizard(service)}
                        className="py-1.5 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Schedule
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />

      {isWizardOpen && (
        <BookingWizardModal
          isOpen={isWizardOpen}
          onClose={() => setIsWizardOpen(false)}
          preselectedService={activeServiceForWizard}
        />
      )}
    </main>
  );
}
