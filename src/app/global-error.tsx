"use client";

import { useEffect } from "react";
import { RefreshCw, AlertOctagon } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global root layout error caught:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center p-8 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-gray-200 dark:border-slate-800">
          <div className="w-16 h-16 bg-red-50 dark:bg-red-950/40 rounded-xl flex items-center justify-center mx-auto mb-6 border border-red-200 dark:border-red-900/50">
            <AlertOctagon className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Application Error</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            A critical error occurred while rendering the application. Please try refreshing the page.
          </p>
          <button
            onClick={() => reset()}
            className="w-full py-3 px-6 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-xs active:scale-95"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
