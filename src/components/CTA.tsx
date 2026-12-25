"use client";

import { motion } from "framer-motion";
import { ArrowRight, MessageCircle, Upload } from "lucide-react";
import Link from "next/link";
import {
  PRIMARY_CTA_LABEL,
  TRIAL_STRIP,
  WHATSAPP_LIVE,
} from "@/lib/siteConfig";

const secondaryButton =
  "inline-flex h-14 items-center justify-center gap-2 rounded-md border border-white/50 px-7 text-base font-semibold text-white transition-colors hover:border-white hover:bg-white/10";

export default function CTA() {
  return (
    <section className="bg-primary py-16 text-white lg:py-24">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8"
      >
        <p className="text-lg font-semibold">Ready to get started?</p>
        <h2 className="mt-3 max-w-5xl text-balance text-4xl font-extrabold leading-[1.1] tracking-[-0.035em] sm:text-5xl lg:text-7xl">
          Automate finance work. Unlock{" "}
          <motion.span
            initial={{ backgroundSize: "0% 100%", color: "#ffffff" }}
            whileInView={{ backgroundSize: "100% 100%", color: "#0f172a" }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 0.7, delay: 0.35, ease: "easeInOut" }}
            className="highlight-sweep"
          >
            financial intelligence.
          </motion.span>
        </h2>

        <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16">
          <p className="max-w-2xl text-lg leading-relaxed text-white/90">
            Turn invoices, receipts, purchase orders, and VAT documents into structured accounting data, exports,
            dashboards, and actionable insights.
          </p>
          <div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="group inline-flex h-14 items-center justify-center gap-2 rounded-md bg-white px-7 text-base font-semibold text-primary-dark transition-colors hover:bg-[#ffe14d]"
              >
                <Upload className="h-5 w-5" />
                {PRIMARY_CTA_LABEL}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              {WHATSAPP_LIVE ? (
                <a href="#whatsapp" className={secondaryButton}>
                  <MessageCircle className="h-5 w-5" />
                  Try WhatsApp Processing
                </a>
              ) : (
                <Link href="/contact" className={secondaryButton}>
                  Talk to Sales
                </Link>
              )}
            </div>
            <p className="mt-4 text-[15px] font-medium text-white/90">{TRIAL_STRIP}</p>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
