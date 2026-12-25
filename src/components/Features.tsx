"use client";

import { motion } from "framer-motion";
import SectionHeading from "@/components/SectionHeading";
import { WHATSAPP_LIVE } from "@/lib/siteConfig";
import {
  ScanText,
  BrainCircuit,
  FileSpreadsheet,
  Smartphone,
  Shield,
  CreditCard,
  Layers,
  BarChart3,
  Building2,
} from "lucide-react";

const allFeatures = [
  {
    icon: ScanText,
    title: "AI Document Extraction",
    description:
      "Automatically extract data from invoices, receipts, purchase orders, quotations, and financial documents.",
  },
  {
    icon: Smartphone,
    title: "WhatsApp Processing",
    description:
      "Send invoices and receipts directly via WhatsApp and receive structured financial data back in the portal.",
  },
  {
    icon: BrainCircuit,
    title: "Smart Document Understanding",
    description:
      "AI automatically identifies document types, suppliers, customers, VAT fields, payment terms, and accounting categories.",
  },
  {
    icon: BarChart3,
    title: "Financial Dashboard",
    description:
      "Monitor revenue, expenses, profit, VAT payable, and document activity in real time.",
  },
  {
    icon: Layers,
    title: "Batch Processing",
    description:
      "Upload a batch in one go and export unified reports for VAT, reconciliation, and month-end close.",
  },
  {
    icon: FileSpreadsheet,
    title: "Excel & CSV Export",
    description:
      "Download accounting-ready reports as Excel or CSV, with columns shaped for spreadsheets and accounting imports.",
  },
  {
    icon: Building2,
    title: "Multi-Company Management",
    description:
      "Manage multiple companies, branches, or client entities from a single secure account.",
  },
  {
    icon: Shield,
    title: "Enterprise Security",
    description:
      "Role-based access, encrypted storage, and secure cloud infrastructure for sensitive finance data.",
  },
  {
    icon: CreditCard,
    title: "Subscription & Billing Management",
    description:
      "Manage plans, usage limits, billing, and team access as your document volume grows.",
  },
];

/*
 * CB-09: WhatsApp intake is not live, and the surfaces in the portal are
 * hidden behind WHATSAPP_LIVE. This card was a static array entry, so the
 * homepage went on advertising it. A feature the product cannot deliver is
 * not listed until the number is configured.
 */
const features = WHATSAPP_LIVE
  ? allFeatures
  : allFeatures.filter((feature) => feature.title !== "WhatsApp Processing");

export default function Features() {
  return (
    <section id="features" className="scroll-mt-16 bg-white py-16 lg:scroll-mt-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          split
          label="Platform Features"
          title={
            <>
              Everything You Need to Automate <span className="gradient-text">Financial Operations</span>
            </>
          }
        >
          Invonix connects document extraction, expense workflows, VAT reporting, analytics, and secure collaboration
          in one finance automation platform.
        </SectionHeading>

        <motion.ul
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className={`mt-10 grid border-l border-t border-slate-200 sm:grid-cols-2 lg:mt-14 ${
            features.length % 4 === 0 ? "lg:grid-cols-4" : "lg:grid-cols-3"
          }`}
        >
          {features.map((feature) => (
            <li
              key={feature.title}
              className="group border-b border-r border-slate-200 p-6 transition-colors duration-300 hover:border-primary-dark hover:bg-primary-dark lg:p-7"
            >
              <feature.icon
                strokeWidth={1.6}
                className="h-8 w-8 text-primary transition-colors duration-300 group-hover:text-[#ffe14d]"
              />
              <h3 className="mt-6 text-lg font-bold leading-snug text-slate-900 transition-colors duration-300 group-hover:text-white lg:mt-10">
                {feature.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600 transition-colors duration-300 group-hover:text-slate-200">
                {feature.description}
              </p>
            </li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
