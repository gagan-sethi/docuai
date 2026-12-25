"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Pricing from "@/components/Pricing";
import PlanComparison from "@/components/PlanComparison";
import { PRIMARY_CTA_LABEL, TRIAL_STRIP } from "@/lib/siteConfig";
import { isSignedIn } from "@/lib/api";

export default function PricingPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  useEffect(() => {
    setIsLoggedIn(isSignedIn());
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Plan cards, from /api/plan/list */}
      <Pricing />

      {/* Comparison table, generated from the same plan data (CB-10) */}
      <PlanComparison />

      {/* Bottom CTA */}
      <section className="bg-primary py-16 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-balance text-4xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl">
              Ready to automate finance operations?
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-white/90">
              Turn your invoices and receipts into reviewed, accounting-ready
              data, with VAT visibility you can reconcile.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href={isLoggedIn ? "/dashboard/billing?managePlan=true" : "/signup"}
                className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-md bg-white px-7 text-base font-semibold text-primary-dark transition-colors hover:bg-[#ffe14d] sm:w-auto"
              >
                {PRIMARY_CTA_LABEL}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex w-full items-center justify-center gap-2 h-14 rounded-md border border-white/50 px-7 text-base font-semibold text-white transition-colors hover:border-white hover:bg-white/10 sm:w-auto"
              >
                Talk to Sales
              </Link>
            </div>
            <p className="mt-6 text-[15px] font-medium text-white/90">{TRIAL_STRIP}</p>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
