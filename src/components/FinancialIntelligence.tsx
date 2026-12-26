"use client";

import { motion } from "framer-motion";
import {
  BarChart3,
  Briefcase,
  Building2,
  DollarSign,
  Layers,
  Receipt,
  Sigma,
  Table2,
} from "lucide-react";
import SectionHeading from "@/components/SectionHeading";

const intelligenceFeatures = [
  { title: "Revenue Analysis", icon: BarChart3 },
  { title: "Expense Tracking", icon: Receipt },
  { title: "Profit & Loss Monitoring", icon: DollarSign },
  { title: "VAT Calculations", icon: Sigma },
  { title: "Supplier Insights", icon: Building2 },
  { title: "Expense Categorization", icon: Layers },
  { title: "Financial Trends", icon: Table2 },
  { title: "Business Performance Monitoring", icon: Briefcase },
];

/** Illustrative figures for the product mock-up, in AED to match the VAT framing. */
const dashboardRows = [
  { label: "Sales invoices", amount: 126480, delta: "+18%" },
  { label: "Expense invoices", amount: 47920, delta: "-6%" },
  { label: "VAT payable", amount: 3928, delta: "Due" },
  { label: "Net profit", amount: 78560, delta: "+24%" },
];

const largest = Math.max(...dashboardRows.map((row) => row.amount));

export default function FinancialIntelligence() {
  return (
    <section
      id="financial-intelligence"
      className="scroll-mt-16 overflow-hidden bg-primary-dark py-16 lg:scroll-mt-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <SectionHeading
            onDark
            label="Financial Intelligence"
            title={
              <>
                AI-Powered <span className="text-sky-300">Financial Intelligence</span>
              </>
            }
          >
            Go beyond OCR and gain real business insights. Invonix turns extracted financial documents into reports,
            calculations, categories, and performance signals your team can act on.
          </SectionHeading>

          <ul className="mt-8 grid border-t border-white/15 sm:grid-cols-2 sm:gap-x-8">
            {intelligenceFeatures.map((feature, i) => (
              <motion.li
                key={feature.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 border-b border-white/15 py-3.5 font-medium text-white"
              >
                <feature.icon strokeWidth={1.7} className="h-5 w-5 shrink-0 text-sky-300" />
                {feature.title}
              </motion.li>
            ))}
          </ul>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 48 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="min-w-0 overflow-hidden rounded-lg bg-white text-slate-900 shadow-2xl shadow-black/40"
        >
          <div className="flex items-end justify-between gap-4 border-b border-slate-200 px-5 py-5 sm:px-7">
            <div>
              <p className="text-sm font-semibold text-primary">Invonix Insights</p>
              <h3 className="mt-0.5 text-xl font-bold">Financial overview</h3>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold text-slate-700">Sample figures</p>
              <p className="text-slate-500">Not a real company</p>
            </div>
          </div>

          <ul className="px-5 sm:px-7">
            {dashboardRows.map((row, i) => (
              <li key={row.label} className="border-b border-slate-200 py-4 last:border-0">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="font-semibold">{row.label}</p>
                  <p className="text-lg font-bold tabular-nums">AED {row.amount.toLocaleString("en-US")}</p>
                </div>
                <div className="mt-0.5 flex justify-between gap-4 text-sm">
                  <p className="text-slate-500">AI categorized</p>
                  <p className="font-semibold text-primary">{row.delta}</p>
                </div>
                {/* Bar length is the row's share of the largest amount. */}
                <div className="mt-3 h-1.5 bg-slate-100" aria-hidden="true">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay: 0.25 + i * 0.12, ease: "easeOut" }}
                    style={{ width: `${(row.amount / largest) * 100}%` }}
                    className="h-full origin-left bg-primary"
                  />
                </div>
              </li>
            ))}
          </ul>

          <div className="bg-[#ffe14d] px-5 py-5 text-slate-900 sm:px-7">
            <p className="text-sm font-bold">AI recommendation</p>
            <p className="mt-1 leading-relaxed">Review top supplier spend and VAT variance before month-end approval.</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
