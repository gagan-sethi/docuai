"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import {
  Upload,
  ScanSearch,
  BrainCircuit,
  Table2,
  FileDown,
} from "lucide-react";
import SectionHeading from "@/components/SectionHeading";
import { WHATSAPP_LIVE } from "@/lib/siteConfig";

const steps = [
  {
    icon: Upload,
    step: "01",
    title: "Upload Documents",
    description:
      "Upload invoices, receipts, purchase orders, delivery notes, and financial documents.",
    detail: WHATSAPP_LIVE ? "PDF, JPG, PNG, WhatsApp" : "PDF, JPG, PNG",
  },
  {
    icon: ScanSearch,
    step: "02",
    title: "AI Extraction",
    description:
      "Invonix extracts key financial data automatically, including totals, VAT, parties, dates, and line items.",
    detail: "Fields, tables, totals",
  },
  {
    icon: BrainCircuit,
    step: "03",
    title: "Smart Classification",
    description:
      "Documents are categorized as sales invoices, expense invoices, receipts, purchase orders, and VAT documents.",
    detail: "Accounting-ready categories",
  },
  {
    icon: Table2,
    step: "04",
    title: "Review & Approve",
    description:
      "Verify extracted information, validate categories, and make edits if necessary before reporting.",
    detail: "Human approval built in",
  },
  {
    icon: FileDown,
    step: "05",
    title: "Export & Integrate",
    description:
      "Export to Excel or CSV, ready to import into QuickBooks, Xero or Zoho Books, and use the same data for dashboards, VAT, and reports.",
    detail: "Excel, CSV, integrations",
  },
];

function Step({ step, index, progress }: { step: (typeof steps)[number]; index: number; progress: MotionValue<number> }) {
  const reached = index / steps.length;
  const color = useTransform(progress, [reached, reached + 0.08], ["#7f9bcb", "#ffe14d"]);

  return (
    <li className="relative flex flex-col pb-10 pl-8 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-6 lg:pt-8">
      <div className="flex items-center justify-between">
        <motion.span style={{ color }} className="text-4xl font-extrabold tracking-[-0.03em] lg:text-5xl">
          {step.step}
        </motion.span>
        <step.icon strokeWidth={1.6} className="h-7 w-7 text-sky-300" />
      </div>
      <h3 className="mt-4 text-xl font-bold text-white lg:mt-8">{step.title}</h3>
      <p className="mt-2 leading-relaxed text-slate-300">{step.description}</p>
      <p className="mt-4 text-[15px] font-semibold text-sky-300 lg:mt-auto lg:pt-6">{step.detail}</p>
    </li>
  );
}

export default function HowItWorks() {
  const listRef = useRef<HTMLDivElement>(null);
  // The line fills, and the numbers light up, as the steps scroll through view.
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 0.85", "end 0.65"] });

  return (
    <section id="how-it-works" className="scroll-mt-16 bg-primary-dark py-16 lg:scroll-mt-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          split
          onDark
          label="How It Works"
          title={
            <>
              Automated Document Processing &amp; <span className="text-sky-300">Financial Insights</span>
            </>
          }
        >
          A clear approval workflow for turning financial documents into categorized data, exports, VAT reports, and
          business insights.
        </SectionHeading>

        <div ref={listRef} className="relative mt-12 lg:mt-16">
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-white/20 lg:hidden">
            <motion.div style={{ scaleY: scrollYProgress }} className="h-full origin-top bg-[#ffe14d]" />
          </div>
          <div aria-hidden="true" className="absolute inset-x-0 top-0 hidden h-0.5 bg-white/20 lg:block">
            <motion.div style={{ scaleX: scrollYProgress }} className="h-full origin-left bg-[#ffe14d]" />
          </div>
          <ol className="grid lg:grid-cols-5 lg:gap-x-4">
            {steps.map((step, i) => (
              <Step key={step.step} step={step} index={i} progress={scrollYProgress} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
