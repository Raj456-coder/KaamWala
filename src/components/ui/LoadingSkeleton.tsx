import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
  animate?: boolean;
}

export function Skeleton({ className, animate = true }: SkeletonProps) {
  return (
    <div
      className={cn(
        "bg-slate-200 dark:bg-slate-700 rounded-lg",
        animate && "animate-pulse",
        className
      )}
    />
  );
}

export function WorkerCardSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs p-5 sm:p-6 animate-pulse">
      <div className="flex items-start gap-4">
        <Skeleton className="w-14 h-14 rounded-xl flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-32 rounded-md" />
          <Skeleton className="h-4 w-20 rounded-md" />
          <div className="flex gap-1.5">
            <Skeleton className="h-4 w-12 rounded-md" />
            <Skeleton className="h-4 w-10 rounded-md" />
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <Skeleton className="h-3.5 w-full rounded-md" />
        <Skeleton className="h-3.5 w-4/5 rounded-md" />
      </div>

      <div className="mt-4 flex items-center justify-between pt-4 border-t border-gray-100 dark:border-slate-800">
        <Skeleton className="h-6 w-16 rounded-md" />
        <Skeleton className="h-4 w-20 rounded-md" />
      </div>

      <div className="mt-4 flex gap-2">
        <Skeleton className="h-9 flex-1 rounded-lg" />
        <Skeleton className="h-9 flex-1 rounded-lg" />
      </div>
    </div>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden animate-pulse">
      <Skeleton className="h-36 w-full" />
      <div className="p-4 space-y-2">
        <Skeleton className="h-4 w-3/4 rounded-md" />
        <Skeleton className="h-3.5 w-1/2 rounded-md" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      {/* Header skeleton */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-24 rounded-md" />
        <Skeleton className="h-8 w-64 rounded-lg" />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex justify-between items-center">
              <Skeleton className="h-3 w-20 rounded-md" />
              <Skeleton className="w-8 h-8 rounded-lg" />
            </div>
            <Skeleton className="h-7 w-16 rounded-md" />
            <Skeleton className="h-3 w-28 rounded-md" />
          </div>
        ))}
      </div>

      {/* Main Content Skeleton */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
          <Skeleton className="h-6 w-40 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function WorkerProfileSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <Skeleton className="h-64 w-full rounded-xl" />

      <div className="flex items-start gap-6">
        <Skeleton className="w-32 h-32 sm:w-40 sm:h-40 rounded-xl flex-shrink-0" />

        <div className="flex-1 space-y-3">
          <Skeleton className="h-8 w-48 rounded-lg" />
          <Skeleton className="h-6 w-32 rounded-lg" />
          <div className="flex gap-4">
            <Skeleton className="h-5 w-20 rounded-md" />
            <Skeleton className="h-5 w-24 rounded-md" />
            <Skeleton className="h-5 w-28 rounded-md" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-3/4 rounded-md" />
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>

      <div className="space-y-4">
        <Skeleton className="h-6 w-32 rounded-lg" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-7 w-16 rounded-md" />
          <Skeleton className="h-7 w-20 rounded-md" />
          <Skeleton className="h-7 w-12 rounded-md" />
        </div>
      </div>
    </div>
  );
}
