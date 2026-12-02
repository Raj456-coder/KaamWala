"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/sections/Navbar";
import Hero from "@/components/sections/Hero";
import SearchBar from "@/components/sections/SearchBar";
import CategoryCards from "@/components/sections/CategoryCards";
import FeaturesSection from "@/components/sections/FeaturesSection";
import StatisticsSection from "@/components/sections/StatisticsSection";
import HowItWorks from "@/components/sections/HowItWorks";
import Testimonials from "@/components/sections/Testimonials";
import Newsletter from "@/components/sections/Newsletter";
import FAQ from "@/components/sections/FAQ";
import CTASection from "@/components/sections/CTASection";
import Footer from "@/components/sections/Footer";
import InstallAppBanner from "@/components/pwa/InstallAppBanner";
import RecommendationCards from "@/components/home/RecommendationCards";
import WorkerCard from "@/components/workers/WorkerCard";
import { WorkerCardSkeleton } from "@/components/ui/LoadingSkeleton";
import { getFeaturedWorkers, mapWorkerDocsToProfiles, searchNearbyWorkers } from "@/services/firestoreService";
import { WorkerProfile } from "@/types";
import { useLocation } from "@/hooks/useLocation";
import { useAuth } from "@/hooks/useAuth";
import Button from "@/components/ui/Button";
import { MapPin, AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function Home() {
  const router = useRouter();
  const { user, activeMode, isWorker, loading: authLoading } = useAuth();
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [nearbyWorkers, setNearbyWorkers] = useState<WorkerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const { location, status, error: locationError, detectLocation } = useLocation();

  const isWorkerUser = Boolean(user && (activeMode === "worker" || isWorker));

  // Partner Mode Redirect: Only auto-redirect when user's activeMode is 'worker'
  useEffect(() => {
    if (!authLoading && user && isWorkerUser) {
      router.replace("/worker-dashboard");
    }
  }, [authLoading, user, isWorkerUser, router]);

  useEffect(() => {
    if (isWorkerUser) return;
    let active = true;
    const fetchWorkers = async () => {
      setLoading(true);
      const { workers: fetchedWorkers, error } = await getFeaturedWorkers(6);
      if (active) {
        if (!error && fetchedWorkers.length > 0) {
          const profiles = mapWorkerDocsToProfiles(fetchedWorkers);
          setWorkers(profiles);
        } else {
          setWorkers([]);
        }
        setLoading(false);
      }
    };

    fetchWorkers();
    return () => {
      active = false;
    };
  }, [isWorkerUser]);

  useEffect(() => {
    if (isWorkerUser) return;
    const fetchNearby = async () => {
      if (!location) return;
      setNearbyLoading(true);
      try {
        const { workers: nearby, error } = await searchNearbyWorkers({
          latitude: location.latitude,
          longitude: location.longitude,
          radiusKm: 10,
          verifiedOnly: true,
          isAvailable: true,
          sortBy: "distance",
          limit: 6,
        });

        if (!error && nearby.length > 0) {
          const profiles = nearby.map((w) =>
            mapWorkerDocsToProfiles([w], { latitude: location.latitude, longitude: location.longitude })[0]
          );
          setNearbyWorkers(profiles);
        }
      } catch {
        // silent
      } finally {
        setNearbyLoading(false);
      }
    };

    fetchNearby();
  }, [location, isWorkerUser]);

  const handleFindNearby = async () => {
    await detectLocation();
  };

  // Show clean Partner Mode loading overlay while checking/redirecting logged-in Worker
  if ((authLoading && user) || (!authLoading && user && isWorkerUser)) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 max-w-sm w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 border border-orange-200 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold font-heading text-slate-900">
              Kaamigo Partner Mode
            </h2>
            <p className="text-xs text-slate-500">
              Opening your Partner Duty Dashboard...
            </p>
          </div>
          <Loader2 className="w-6 h-6 text-orange-500 animate-spin mx-auto" />
        </div>
      </main>
    );
  }

  const displayNearby = nearbyWorkers.length > 0 ? nearbyWorkers : workers;

  return (
    <main className="min-h-screen overflow-x-clip">
      <Navbar />
      <Hero />
      <SearchBar />

      {status === "idle" && (
        <section className="py-8 bg-white dark:bg-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-primary-50 dark:bg-primary-950/60 border border-primary-200 dark:border-primary-800 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-text mb-1">Find trusted workers near you</h3>
                <p className="text-sm text-text-secondary">
                  {locationError || "Enable location access to discover workers closest to you."}
                </p>
              </div>
              <div className="flex gap-2.5">
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<MapPin className="w-4 h-4" />}
                  onClick={handleFindNearby}
                >
                  Use My Location
                </Button>
                <Link href="/search">
                  <Button variant="outline" size="sm">Choose Manually</Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {status === "denied" && (
        <section className="py-8 bg-white dark:bg-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-warning/10 border border-warning/20 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-text mb-1">Location access is unavailable</h3>
                <p className="text-sm text-text-secondary">
                  Please select your city/area manually to find workers.
                </p>
              </div>
              <Link href="/search">
                <Button variant="outline" size="sm">Choose Location Manually</Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {status === "granted" && (
        <section className="py-8 bg-white dark:bg-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold font-heading text-text">
                  Nearby{" "}
                  <span className="text-primary">
                    Experts
                  </span>
                </h2>
                <p className="text-text-secondary mt-1">
                  {nearbyLoading
                    ? "Finding workers near you..."
                    : `Showing verified workers near you${nearbyWorkers.length > 0 ? ` (${nearbyWorkers.length} found)` : ""}`}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="py-20 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-12">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold font-heading text-text mb-4">
                {status === "granted" ? "Nearby" : "Featured"}{" "}
                <span className="text-primary">
                  Workers
                </span>
              </h2>
              <p className="text-lg text-text-secondary max-w-2xl">
                {status === "granted"
                  ? "Verified professionals available near you, ready to help with your next project."
                  : "Top-rated professionals available near you, ready to help with your next project."}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading || nearbyLoading ? (
              <>
                <WorkerCardSkeleton />
                <WorkerCardSkeleton />
                <WorkerCardSkeleton />
              </>
            ) : displayNearby.length > 0 ? (
              displayNearby.map((worker, index) => (
                <WorkerCard key={worker.id} worker={worker} index={index} />
              ))
            ) : (
              <div className="col-span-3 text-center py-12">
                <AlertCircle className="w-12 h-12 text-text-muted mx-auto mb-4" />
                <p className="text-text-secondary mb-4">
                  {status === "granted"
                    ? "No verified workers found near you yet."
                    : "No featured workers available at the moment."}
                </p>
                <Link href="/search">
                  <Button variant="outline">Browse All Workers</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <CategoryCards />
      <RecommendationCards />
      <HowItWorks />
      <StatisticsSection />
      <FeaturesSection />
      <Testimonials />
      <Newsletter />
      <FAQ />
      <CTASection />
      <InstallAppBanner />
      <Footer />
    </main>
  );
}
