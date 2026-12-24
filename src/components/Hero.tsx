"use client";

import { motion } from "framer-motion";
import { Building2, Briefcase, Package, HardHat, ShoppingCart, Factory } from "lucide-react";
import InvoiceStory from "@/components/InvoiceStory";

/**
 * Capability facts only. The previous "500+ businesses / 50,000+ documents /
 * 90%+ accuracy" figures could not be substantiated against the platform's
 * own data and were a launch blocker (CB-01, Oct 2026 QA review). Anything
 * added here must be verifiable from the product itself.
 */
const capabilityProof = [
  { title: "4 document types", detail: "Invoices, receipts, POs, VAT records" },
  { title: "AED + multi-currency", detail: "TRN, tax rate and VAT captured" },
  { title: "Excel & CSV export", detail: "Ready for QuickBooks, Xero, Zoho" },
];

const trustedIndustries = [
  {
    name: "Trading Companies",
    detail: "Supplier bills and VAT",
    icon: Building2,
    color: "#1457c9",
  },
  {
    name: "Logistics Companies",
    detail: "Receipts and delivery notes",
    icon: Package,
    color: "#06b6d4",
  },
  {
    name: "Accounting Firms",
    detail: "Client books and exports",
    icon: Briefcase,
    color: "#0f766e",
  },
  {
    name: "Construction Companies",
    detail: "Project costs and invoices",
    icon: HardHat,
    color: "#f97316",
  },
  {
    name: "Retail Businesses",
    detail: "Daily receipts and expenses",
    icon: ShoppingCart,
    color: "#db2777",
  },
  {
    name: "Manufacturing Companies",
    detail: "Purchasing and spend",
    icon: Factory,
    color: "#475569",
  },
];

export default function Hero() {
  return (
    <>
      <InvoiceStory />
      <section className="relative overflow-hidden bg-[linear-gradient(180deg,#ffffff_0%,#f5fbfb_100%)] py-14 lg:py-20">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="grid gap-8 lg:grid-cols-[0.76fr_1.24fr] lg:items-center">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-primary">
                Built For
              </p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                Finance teams across the UAE, GCC &amp; Africa
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
                Built for teams that manage invoices, receipts, purchase
                documents, VAT records, and client exports at regional scale.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {capabilityProof.map((item) => (
                  <span
                    key={item.title}
                    className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700"
                  >
                    {item.title}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {trustedIndustries.map((industry, i) => (
                <motion.div
                  key={industry.name}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 + i * 0.06 }}
                  className="group flex items-center gap-3 rounded-lg border border-slate-200 bg-white/85 px-4 py-4 shadow-sm shadow-slate-200/40 transition-all hover:-translate-y-0.5 hover:border-primary/20 hover:bg-white hover:shadow-lg hover:shadow-slate-200/60"
                >
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md transition-transform group-hover:scale-105"
                    style={{ backgroundColor: `${industry.color}14` }}
                  >
                    <industry.icon
                      className="h-5 w-5"
                      style={{ color: industry.color }}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900">
                      {industry.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {industry.detail}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
        </div>
      </section>
    </>
  );
}
