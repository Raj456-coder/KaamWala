"use client";

import { motion } from "framer-motion";
import { Shield, Zap, Lock, MapPin } from "lucide-react";
import { FEATURES } from "@/constants";

const iconMap: Record<string, React.ReactNode> = {
  ShieldCheck: <Shield className="w-8 h-8" />,
  Zap: <Zap className="w-8 h-8" />,
  Lock: <Lock className="w-8 h-8" />,
  MapPin: <MapPin className="w-8 h-8" />,
};

export default function FeaturesSection() {
  return (
    <section id="features" className="py-20 bg-white dark:bg-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-heading text-text mb-4">
            Why Choose{" "}
            <span className="text-primary">
              Kaamigo
            </span>
          </h2>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto">
            We make hiring local workers safe, fast, and hassle-free with our
            trusted platform and verified professionals.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.id}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className="group relative bg-white dark:bg-slate-900 rounded-xl p-6 border border-gray-200 dark:border-slate-800 hover:border-primary/50 hover:shadow-sm transition-all duration-200"
            >
              <div className="w-12 h-12 bg-primary-50 dark:bg-primary-950/60 text-primary border border-primary-200 dark:border-primary-800 rounded-lg flex items-center justify-center mb-5">
                {iconMap[feature.icon] || <Shield className="w-6 h-6" />}
              </div>
              <h3 className="text-lg font-bold text-text mb-2">
                {feature.title}
              </h3>
              <p className="text-sm text-text-secondary leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}



