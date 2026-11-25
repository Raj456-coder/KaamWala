"use client";

import { motion } from "framer-motion";
import { Mail } from "lucide-react";
import Button from "@/components/ui/Button";

export default function Newsletter() {
  return (
    <section className="py-20 bg-surface">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-white dark:bg-slate-900 rounded-xl p-8 sm:p-10 border border-gray-200 dark:border-slate-800 shadow-xs text-center"
        >
          <div className="w-12 h-12 bg-primary-50 dark:bg-primary-950/60 text-primary border border-primary-200 dark:border-primary-800 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Mail className="w-6 h-6 text-primary" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-heading text-text mb-3">
            Stay Updated
          </h2>
          <p className="text-sm sm:text-base text-text-secondary max-w-xl mx-auto mb-6">
            Subscribe to our newsletter and get the latest updates on new
            services, verified worker availability, and exclusive local offers.
          </p>

          <form className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <input
              type="email"
              placeholder="Enter your email"
              required
              className="flex-1 px-4 py-2.5 bg-gray-50 dark:bg-slate-950 rounded-lg border border-gray-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-all text-sm text-text placeholder:text-text-muted"
            />
            <Button type="submit" size="md" className="whitespace-nowrap">
              Subscribe
            </Button>
          </form>

          <p className="text-xs text-text-muted mt-4">
            No spam, unsubscribe at any time.
          </p>
          
        </motion.div>
      </div>
    </section>
  );
}