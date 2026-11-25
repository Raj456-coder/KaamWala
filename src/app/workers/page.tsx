"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Navbar from "@/components/sections/Navbar";
import Footer from "@/components/sections/Footer";
import WorkerCard from "@/components/workers/WorkerCard";
import { WorkerCardSkeleton } from "@/components/ui/LoadingSkeleton";
import { QueryDocumentSnapshot } from "firebase/firestore";
import { searchWorkers, mapWorkerDocsToProfiles } from "@/services/firestoreService";
import { WorkerProfile } from "@/types";
import Button from "@/components/ui/Button";
import { Loader2, AlertCircle, RefreshCw } from "lucide-react";

export default function WorkersPage() {
  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasFetched, setHasFetched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const cursorRef = useRef<QueryDocumentSnapshot | null>(null);

  const loadInitialWorkers = useCallback(async () => {
    setLoading(true);
    setError(null);
    cursorRef.current = null;

    try {
      let { workers: fetchedWorkers, hasMore: more, lastDoc, error: queryError } = await searchWorkers({
        limit: 12,
        sortBy: "rating",
      });

      // If Firestore client is still initializing on mount, retry once after a short delay
      if (queryError === "Firestore is not available.") {
        await new Promise((resolve) => setTimeout(resolve, 500));
        const retryResult = await searchWorkers({
          limit: 12,
          sortBy: "rating",
        });
        fetchedWorkers = retryResult.workers;
        more = retryResult.hasMore;
        lastDoc = retryResult.lastDoc;
        queryError = retryResult.error;
      }

      if (queryError) {
        setError(queryError);
        setWorkers([]);
        setHasMore(false);
      } else {
        const profiles = mapWorkerDocsToProfiles(fetchedWorkers);
        setWorkers(profiles);
        cursorRef.current = lastDoc;
        setHasMore(more);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load workers";
      setError(msg);
      setWorkers([]);
    } finally {
      setLoading(false);
      setHasFetched(true);
    }
  }, []);

  // Task 1: Ensure useEffect executes on initial component mount
  useEffect(() => {
    void loadInitialWorkers();
  }, [loadInitialWorkers]);

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore || !cursorRef.current) return;
    setLoadingMore(true);

    const { workers: fetchedWorkers, hasMore: more, lastDoc, error: moreError } = await searchWorkers({
      limit: 12,
      cursor: cursorRef.current,
      sortBy: "rating",
    });

    if (!moreError && fetchedWorkers.length > 0) {
      const profiles = mapWorkerDocsToProfiles(fetchedWorkers);
      setWorkers((prev) => [...prev, ...profiles]);
      cursorRef.current = lastDoc;
      setHasMore(more);
    } else {
      setHasMore(false);
    }
    setLoadingMore(false);
  };

  return (
    <main className="min-h-screen bg-surface">
      <Navbar />
      <div className="pt-24 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold font-heading text-text mb-2">All Workers</h1>
            <p className="text-text-secondary">Browse our verified professionals in Mathura</p>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 9 }).map((_, i) => (
                <WorkerCardSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm p-8 max-w-md mx-auto">
              <AlertCircle className="w-12 h-12 text-danger mx-auto mb-4" />
              <h3 className="text-xl font-bold font-heading text-text mb-2">Unable to load workers</h3>
              <p className="text-text-secondary text-sm mb-6">{error}</p>
              <Button
                variant="primary"
                onClick={() => void loadInitialWorkers()}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Retry Loading
              </Button>
            </div>
          ) : hasFetched && workers.length === 0 ? (
            <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm p-8 max-w-md mx-auto">
              <AlertCircle className="w-12 h-12 text-text-muted mx-auto mb-4" />
              <h3 className="text-xl font-bold font-heading text-text mb-2">Koi worker uplabdh nahi hai</h3>
              <p className="text-text-secondary text-sm">No workers available at the moment. Please check back later.</p>
            </div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {workers.map((worker, index) => (
                  <WorkerCard key={worker.id} worker={worker} index={index} />
                ))}
              </div>

              {hasMore && (
                <div className="mt-8 text-center">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    leftIcon={loadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : undefined}
                  >
                    {loadingMore ? "Loading..." : "Load More"}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <Footer />
    </main>
  );
}
