"use client";

import { motion } from "framer-motion";
import { Building2, Briefcase, Check, Package, HardHat, ShoppingCart, Factory } from "lucide-react";
import InvoiceStory from "@/components/InvoiceStory";
import SectionHeading from "@/components/SectionHeading";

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
  },
  {
    name: "Logistics Companies",
    detail: "Receipts and delivery notes",
    icon: Package,
  },
  {
    name: "Accounting Firms",
    detail: "Client books and exports",
    icon: Briefcase,
  },
  {
    name: "Construction Companies",
    detail: "Project costs and invoices",
    icon: HardHat,
  },
  {
    name: "Retail Businesses",
    detail: "Daily receipts and expenses",
    icon: ShoppingCart,
  },
  {
    name: "Manufacturing Companies",
    detail: "Purchasing and spend",
    icon: Factory,
  },
];

export default function Hero() {
  return (
    <>
      <InvoiceStory />
      <section className="bg-slate-50 py-14 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-6 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-16 lg:px-8">
          <div>
            <SectionHeading label="Built For" title={<>Finance teams across the UAE, GCC &amp; Africa</>}>
              Built for teams that manage invoices, receipts, purchase documents, VAT records, and client exports at
              regional scale.
            </SectionHeading>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
              {capabilityProof.map((item) => (
                <li key={item.title} className="flex items-center gap-1.5 text-[15px] font-semibold text-slate-900">
                  <Check strokeWidth={2.5} className="h-4 w-4 text-emerald-600" />
                  {item.title}
                </li>
              ))}
            </ul>
          </div>

          <motion.ul
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="grid grid-cols-2 border-l border-t border-slate-200 bg-white sm:grid-cols-3"
          >
            {trustedIndustries.map((industry) => (
              <li
                key={industry.name}
                className="group border-b border-r border-slate-200 p-4 transition-colors duration-300 hover:border-primary-dark hover:bg-primary-dark sm:p-6"
              >
                <industry.icon
                  strokeWidth={1.6}
                  className="h-7 w-7 text-primary transition-colors duration-300 group-hover:text-[#ffe14d]"
                />
                <p className="mt-5 font-bold leading-snug text-slate-900 transition-colors duration-300 group-hover:text-white">
                  {industry.name}
                </p>
                <p className="mt-1 text-[15px] leading-snug text-slate-600 transition-colors duration-300 group-hover:text-slate-200">
                  {industry.detail}
                </p>
              </li>
            ))}
          </motion.ul>
        </div>
      </section>
    </>
  );
}
