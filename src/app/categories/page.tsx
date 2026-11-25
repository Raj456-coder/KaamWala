"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import {
  CATEGORIES,
  CATEGORY_GROUPS,
  CategoryGroup,
  CategoryItem,
  filterCategories,
} from "@/lib/data/categories";
import { getCategories, searchWorkers } from "@/services/firestoreService";
import {
  Zap,
  Wrench,
  Hammer,
  Snowflake,
  Droplets,
  Tv,
  Sparkles,
  UtensilsCrossed,
  ShieldCheck,
  Paintbrush,
  HardHat,
  Flame,
  Truck,
  Trees,
  Car,
  Wifi,
  Search,
  X,
  ArrowRight,
  Shield,
  PhoneCall,
  CheckCircle2,
  Clock,
  Sparkle,
  HelpCircle,
  LucideIcon,
} from "lucide-react";

// Mapping Lucide icons for high-demand local service categories
const ICON_MAP: Record<string, LucideIcon> = {
  Zap,
  Wrench,
  Hammer,
  Snowflake,
  Droplets,
  Tv,
  Sparkles,
  UtensilsCrossed,
  ShieldCheck,
  Paintbrush,
  HardHat,
  Flame,
  Truck,
  Trees,
  Car,
  Wifi,
};

function renderCategoryIcon(iconName: string) {
  const IconComponent = ICON_MAP[iconName] || Wrench;
  return <IconComponent className="w-5 h-5" />;
}

export default function CategoriesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string>("All");
  const [workerCounts, setWorkerCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Smart Firestore Integration with Zero-Empty Fallback
  useEffect(() => {
    let isMounted = true;

    async function loadCategoryData() {
      try {
        // Fetch live workers to compute real verified counts per category
        const { workers, error: workerErr } = await searchWorkers({ limit: 100 });

        if (!workerErr && Array.isArray(workers) && workers.length > 0 && isMounted) {
          const counts: Record<string, number> = {};

          workers.forEach((w) => {
            const rawCat = (w.category || "").toLowerCase().trim();
            const rawSlug = (w.categorySlug || "").toLowerCase().trim();
            const rawProf = (w.professionalInfo?.category || "").toLowerCase().trim();

            CATEGORIES.forEach((cat) => {
              const catSlug = cat.slug.toLowerCase();
              const catName = cat.name.toLowerCase();

              const isMatch =
                rawSlug === catSlug ||
                rawCat === catSlug ||
                rawProf === catSlug ||
                rawCat === catName ||
                rawCat.includes(catSlug) ||
                (catSlug === "house-maid" && (rawCat.includes("maid") || rawCat.includes("bai"))) ||
                (catSlug === "cook" && (rawCat.includes("cook") || rawCat.includes("rasoiya"))) ||
                (catSlug === "cleaning" && rawCat.includes("cleaner")) ||
                (catSlug === "ac-repair" && rawCat.includes("ac")) ||
                (catSlug === "ro-repair" && rawCat.includes("ro"));

              if (isMatch) {
                counts[cat.slug] = (counts[cat.slug] || 0) + 1;
              }
            });
          });

          setWorkerCounts(counts);
        }
      } catch (err) {
        console.warn("[CategoriesPage] Notice loading live worker data:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadCategoryData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter categories client-side across English & Hinglish vernacular keywords
  const filteredCategories = useMemo(() => {
    return filterCategories(CATEGORIES, searchQuery, selectedGroup);
  }, [searchQuery, selectedGroup]);

  // Compute counts for tab badges
  const groupCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: CATEGORIES.length,
      Popular: CATEGORIES.filter((c) => c.isPopular).length,
    };
    CATEGORY_GROUPS.forEach((g) => {
      counts[g] = CATEGORIES.filter((c) => c.group === g).length;
    });
    return counts;
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-between selection:bg-orange-100 selection:text-orange-900">
      <Navbar />

      <div className="pt-24 pb-16 flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* ============================================================ */}
          {/* 1. Header & Vernacular Search Bar */}
          {/* ============================================================ */}
          <div className="text-center max-w-3xl mx-auto mb-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-orange-50 text-orange-600 border border-orange-200/70 mb-3 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              <span>Hyperlocal Services in Mathura</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-slate-900 tracking-tight mb-3">
              All <span className="text-orange-500">Categories</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Choose from 16+ verified local service categories in Mathura. Instant direct contact
              with 0% platform commission on worker wages.
            </p>

            {/* Vernacular-Friendly Search Bar */}
            <div className="mt-8 max-w-2xl mx-auto relative">
              <div className="relative flex items-center bg-white rounded-2xl border border-slate-200/90 shadow-sm focus-within:border-orange-500 focus-within:ring-3 focus-within:ring-orange-500/15 transition-all">
                <div className="pl-4.5 pr-2 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-5 h-5 text-slate-400" />
                </div>

                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search services in English or Hinglish... e.g., Plumber, Bijli, AC, Bai"
                  className="w-full py-3.5 pr-10 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 bg-transparent border-0 focus:outline-none focus:ring-0"
                  aria-label="Search service categories"
                />

                {searchQuery.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3.5 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Active Search Summary */}
              {searchQuery.trim().length > 0 && (
                <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 px-2">
                  <span>
                    Found <strong className="text-slate-900 font-semibold">{filteredCategories.length}</strong> matching categories for &ldquo;{searchQuery}&rdquo;
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedGroup("All");
                    }}
                    className="text-orange-600 hover:text-orange-700 font-semibold"
                  >
                    Reset Filter
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* ============================================================ */}
          {/* 2. Group Filter Tabs */}
          {/* ============================================================ */}
          <div className="mb-8">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none sm:justify-center">
              {["All", "Popular", ...CATEGORY_GROUPS].map((groupName) => {
                const isActive = selectedGroup === groupName;
                const count = groupCounts[groupName] || 0;

                return (
                  <button
                    key={groupName}
                    type="button"
                    onClick={() => setSelectedGroup(groupName)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                      isActive
                        ? "bg-orange-500 text-white shadow-sm shadow-orange-500/25 border border-orange-500"
                        : "bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-slate-200/90 shadow-2xs"
                    }`}
                  >
                    {groupName === "Popular" && (
                      <Flame className={`w-3.5 h-3.5 ${isActive ? "text-amber-200 fill-amber-200" : "text-orange-500 fill-orange-500"}`} />
                    )}
                    <span>{groupName}</span>
                    <span
                      className={`text-[11px] font-bold px-1.5 py-0.2 rounded-full ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ============================================================ */}
          {/* 3. Responsive Category Grid */}
          {/* ============================================================ */}
          {filteredCategories.length === 0 ? (
            /* Friendly Empty State for vernacular search */
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center max-w-lg mx-auto shadow-2xs">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center mx-auto mb-4">
                <HelpCircle className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">
                No services matched &ldquo;{searchQuery}&rdquo;
              </h3>
              <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                Try searching using terms like <span className="font-semibold text-slate-700">Bijli, Nal, Safai, AC, Cook, Mistri</span>, or browse all categories.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedGroup("All");
                  }}
                  className="px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 transition-colors shadow-xs"
                >
                  View All 16 Categories
                </button>
                <Link
                  href="/contact"
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-sm font-semibold transition-colors"
                >
                  Request Custom Service
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredCategories.map((category) => {
                const count = workerCounts[category.slug] || 0;

                return (
                  <Link
                    key={category.id}
                    href={`/search?category=${encodeURIComponent(category.slug)}`}
                    className="group bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs hover:shadow-xl hover:shadow-orange-500/5 hover:border-orange-300 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between h-full relative"
                  >
                    <div>
                      {/* Top Row: Icon + Badge */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 border border-orange-200/60 flex items-center justify-center group-hover:scale-105 group-hover:bg-orange-500 group-hover:text-white group-hover:border-orange-500 transition-all duration-200 shadow-2xs flex-shrink-0">
                          {renderCategoryIcon(category.iconName)}
                        </div>

                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          {category.isPopular && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80 shadow-2xs">
                              <Flame className="w-3 h-3 text-orange-500 fill-orange-500" />
                              Popular
                            </span>
                          )}

                          {count > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              {count} Verified {count === 1 ? "Pro" : "Pros"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100/90 text-slate-600 border border-slate-200/60">
                              <Sparkles className="w-3 h-3 text-orange-500" />
                              Mathura Verified
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Title & Vernacular Name */}
                      <div className="mb-2">
                        <h2 className="text-lg font-bold text-slate-900 group-hover:text-orange-600 transition-colors leading-snug">
                          {category.name}
                        </h2>
                        <p className="text-xs font-semibold text-slate-500 tracking-wide mt-0.5">
                          {category.localName}
                        </p>
                      </div>

                      {/* 1-Line Description */}
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-3">
                        {category.description}
                      </p>

                      {/* Sub-services tags */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {category.subServices.map((sub, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100/90 text-slate-600 border border-slate-200/60"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Footer Row */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-auto">
                      <div className="text-xs font-semibold text-slate-700">
                        {category.group === "Daily Help" && category.startingPrice >= 1000 ? (
                          <>
                            Starts <span className="text-slate-900 font-bold">₹{category.startingPrice.toLocaleString("en-IN")}</span>
                            <span className="text-[10px] text-slate-400 font-normal">/mo</span>
                          </>
                        ) : (
                          <>
                            Starts <span className="text-slate-900 font-bold">₹{category.startingPrice}</span>
                          </>
                        )}
                      </div>

                      <div className="text-xs font-bold text-orange-600 group-hover:text-orange-700 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                        <span>Find Workers</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* ============================================================ */}
          {/* 4. Trust & Custom Request Strip (Bottom) */}
          {/* ============================================================ */}
          <div className="mt-16 bg-gradient-to-r from-orange-50 via-amber-50/70 to-orange-50 border border-orange-200/80 rounded-2xl p-6 sm:p-8 shadow-2xs">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="space-y-2 text-center lg:text-left">
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1.5 text-xs sm:text-sm font-bold text-orange-950">
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-orange-600" />
                    <span>0% Commission for Workers</span>
                  </div>
                  <span className="hidden sm:inline text-orange-300">•</span>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Verified Local Pros</span>
                  </div>
                  <span className="hidden sm:inline text-orange-300">•</span>
                  <div className="flex items-center gap-1.5">
                    <PhoneCall className="w-4 h-4 text-orange-600" />
                    <span>Direct Call Unlock at ₹10</span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
                  Looking for a specialized artisan, industrial welder, or bulk construction labor in Mathura?
                  Our local operations desk will connect you with verified pros directly.
                </p>
              </div>

              <div className="flex-shrink-0">
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm shadow-orange-600/20 hover:shadow-md transition-all duration-150"
                >
                  <span>Request a Custom Service</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
