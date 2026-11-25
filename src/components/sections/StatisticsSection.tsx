"use client";

import { motion } from "framer-motion";
import { STATISTICS } from "@/constants";

export default function StatisticsSection() {
  return (
    <section className="py-14 bg-gray-50 dark:bg-slate-900/60 border-y border-gray-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {STATISTICS.map((stat, index) => (
            <motion.div
              key={stat.id}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className="text-center"
            >
              <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-primary mb-1">
                {stat.value}
              </div>
              <p className="text-text-secondary text-xs sm:text-sm font-semibold tracking-wide uppercase">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
