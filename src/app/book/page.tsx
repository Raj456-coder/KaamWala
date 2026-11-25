"use client";

import { useState, useMemo } from "react";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import { motion, AnimatePresence } from "framer-motion";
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
  Star,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Flame,
  Settings,
} from "lucide-react";
import BookingWizardModal from "@/components/booking/BookingWizardModal";
import { CATEGORIZED_SERVICES, CategorizedService } from "@/lib/ai/multilingualParser";
import { formatCurrency } from "@/lib/utils";

const QUICK_FILTERS = [
  { id: "all", label: "All Services (सभी)", icon: Sparkles },
  { id: "plumber", label: "Plumber (प्लंबर)", icon: Wrench },
  { id: "electrician", label: "Electrician (बिजली)", icon: Zap },
  { id: "carpenter", label: "Carpenter (बढ़ई)", icon: Hammer },
  { id: "cleaning", label: "Maid / Cleaning (सफाई)", icon: Sparkles },
  { id: "painter", label: "Painter (पेंटर)", icon: Paintbrush },
  { id: "appliance", label: "AC Repair (एसी)", icon: Snowflake },
];

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  plumber: Wrench,
  electrician: Zap,
  carpenter: Hammer,
  cleaning: Sparkles,
  painter: Paintbrush,
  appliance: Snowflake,
  repair: Settings,
  welder: Flame,
};

export default function RapidoBookingPage() {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(false);
  const [activeServiceForWizard, setActiveServiceForWizard] = useState<CategorizedService | null>(null);

  // Filter services by search query and category tab
  const filteredServices = useMemo(() => {
    return CATEGORIZED_SERVICES.filter((service) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        service.name.toLowerCase().includes(q) ||
        service.hindiName.toLowerCase().includes(q) ||
        service.description.en.toLowerCase().includes(q) ||
        service.description.hi.includes(q) ||
        service.id.toLowerCase().includes(q);

      const matchesFilter =
        selectedFilter === "all" ||
        service.id.toLowerCase().includes(selectedFilter) ||
        service.name.toLowerCase().includes(selectedFilter);

      return matchesSearch && matchesFilter;
    });
  }, [searchQuery, selectedFilter]);

  const handleSelectService = (service: CategorizedService) => {
    setActiveServiceForWizard(service);
    setIsWizardOpen(true);
  };

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between">
      <div>
        <Navbar />

        <div className="pt-24 pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Header: Rapido-style Hero Section */}
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-primary-50 dark:bg-primary-950/60 text-primary border border-primary/20 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                <span>Rapido-Fast Service Matchmaking</span>
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span className="text-text-muted font-normal">3 Free Bookings for All Users</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black font-heading text-slate-900 dark:text-white tracking-tight">
                What service do you need today?
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-400">
                Book verified local professionals in Mathura. Pinned pickup location on map, real-time dispatch, and 4-digit OTP security.
              </p>
            </div>

            {/* Prominent Search Bar */}
            <div className="max-w-2xl mx-auto">
              <div className="relative flex items-center bg-white dark:bg-slate-900 rounded-xl p-2 shadow-sm border border-gray-200 dark:border-slate-800 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                <div className="w-10 h-10 rounded-lg bg-primary-50 dark:bg-primary-950/60 flex items-center justify-center text-primary flex-shrink-0 ml-1">
                  <Search className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search service, plumber, electrician, maid, AC repair..."
                  className="w-full px-4 py-2 bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 text-sm sm:text-base font-medium focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 mr-2"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
                <Button
                  variant="primary"
                  className="rounded-2xl px-5 text-sm font-bold shadow-md shadow-primary/20 hidden sm:inline-flex"
                  onClick={() => {
                    if (filteredServices.length > 0) {
                      handleSelectService(filteredServices[0]);
                    }
                  }}
                >
                  Book Instant
                </Button>
              </div>

              {/* Popular Search Suggestions */}
              <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1 scrollbar-none text-xs text-slate-500 dark:text-slate-400 justify-center">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Popular:</span>
                {["Plumber", "Electrician", "AC Repair", "Cleaning", "Painter"].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setSearchQuery(term)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-primary/40 hover:text-primary transition-colors whitespace-nowrap"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Category Filter Pills */}
            <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none justify-start sm:justify-center">
              {QUICK_FILTERS.map((tab) => {
                const Icon = tab.icon;
                const isActive = selectedFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedFilter(tab.id)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold border-2 transition-all flex items-center gap-2 flex-shrink-0 shadow-sm ${
                      isActive
                        ? "border-primary bg-primary text-white shadow-primary/25 scale-105"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-primary/40"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? "text-amber-300" : "text-primary"}`} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Service Categories Grid (Rapido Aggregator Cards) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold font-heading text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Available Services</span>
                  <Badge variant="primary" size="sm">
                    {filteredServices.length} Ready
                  </Badge>
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Select a service to choose location & time
                </span>
              </div>

              {filteredServices.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-xl p-10 text-center border border-gray-200 dark:border-slate-800 shadow-sm space-y-3">
                  <div className="w-12 h-12 rounded-lg bg-primary-50 dark:bg-primary-950/60 text-primary flex items-center justify-center mx-auto">
                    <Search className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold font-heading text-slate-900 dark:text-white">
                    No services found for &quot;{searchQuery}&quot;
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Try searching for another keyword or reset the filter to &quot;All Services&quot;.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedFilter("all");
                    }}
                  >
                    View All Services
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {filteredServices.map((service, index) => {
                    const IconComponent =
                      CATEGORY_ICONS[service.id.toLowerCase()] ||
                      CATEGORY_ICONS[service.name.toLowerCase()] ||
                      Wrench;

                    return (
                      <motion.div
                        key={service.id}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.04 }}
                        whileHover={{ y: -2 }}
                        onClick={() => handleSelectService(service)}
                        className="group bg-white dark:bg-slate-900 rounded-xl p-5 border border-gray-200 dark:border-slate-800 hover:border-primary/50 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                      >
                        <div>
                          {/* Card Top: Icon & Tier Badge */}
                          <div className="flex items-start justify-between gap-3 mb-4">
                            <div className="w-11 h-11 rounded-lg bg-primary-50 dark:bg-primary-950/60 text-primary border border-primary-200 dark:border-primary-900 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                              <IconComponent className="w-5 h-5" />
                            </div>

                            <Badge
                              variant={
                                service.tier === "skilled"
                                  ? "primary"
                                  : service.tier === "semi-skilled"
                                  ? "warning"
                                  : "neutral"
                              }
                              size="sm"
                              className="capitalize text-[10px] font-bold"
                            >
                              {service.tierLabel?.en || `${service.tier} Tier`}
                            </Badge>
                          </div>

                          {/* Card Content: Title & Hindi Title */}
                          <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-primary transition-colors flex items-center justify-between">
                            <span>{service.name}</span>
                          </h3>
                          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                            {service.hindiName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                            {service.description.en}
                          </p>
                        </div>

                        {/* Card Bottom: Starting Price & Book Button */}
                        <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                              Base Rate
                            </span>
                            <span className="font-extrabold text-slate-900 dark:text-white text-base">
                              {service.hourlyRange}
                            </span>
                          </div>

                          <Button
                            size="sm"
                            variant="primary"
                            rightIcon={<ChevronRight className="w-4 h-4" />}
                            className="bg-primary hover:bg-primary-700 text-white font-bold text-xs rounded-xl shadow-sm"
                          >
                            Book
                          </Button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Feature Highlights: Rapido Journey Trust Badges */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">3 Free Bookings</h4>
                  <p className="text-slate-500 dark:text-slate-400">₹0 platform fee on your first 3 bookings</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-gray-200 dark:border-slate-800 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary-50 dark:bg-primary-950/70 text-primary flex items-center justify-center flex-shrink-0 border border-primary-200 dark:border-primary-800">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Pin Address On Map</h4>
                  <p className="text-slate-500 dark:text-slate-400">Mapbox location pinning during Step 3</p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Live Radar Matching</h4>
                  <p className="text-slate-500 dark:text-slate-400">Real-time 5km dispatch screen after booking</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />

      {/* Booking Wizard Modal: Conditionally renders map ONLY on Step 3, followed by Post-Booking Radar on Step 5 */}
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
