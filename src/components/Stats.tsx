"use client";

import { motion } from "framer-motion";
import {
  FileSpreadsheet,
  Layers,
  Receipt,
  ScanLine,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import SectionHeading from "@/components/SectionHeading";

/**
 * This section used to animate counters up to "500+ businesses",
 * "50,000+ documents processed" and "90%+ OCR accuracy". None of those
 * figures could be substantiated from the platform's own data, so they were
 * a launch blocker (CB-01, Oct 2026 QA review) and have been replaced with
 * statements that are true of the product as built.
 *
 * Do not reintroduce a usage counter here unless it reads a live figure from
 * the API, or the number is one the business can evidence on request.
 */
const capabilities = [
  {
    icon: Receipt,
    title: "Four document types",
    description:
      "Sales invoices, expense invoices, purchase orders and receipts, each classified with a confidence score.",
  },
  {
    icon: ScanLine,
    title: "PDFs, scans and photos",
    description:
      "Printed documents, scans and phone photos. Handwriting is accepted too, but it is harder to read, so check every field.",
  },
  {
    icon: UserCheck,
    title: "Review before anything counts",
    description:
      "Extractions are proposals. Nothing enters your reports until someone in your workspace approves it.",
  },
  {
    icon: Layers,
    title: "Batch to one report",
    description:
      "Merge a month of documents from different suppliers into a single export with unified columns.",
  },
  {
    icon: FileSpreadsheet,
    title: "VAT-ready output",
    description:
      "Subtotal, tax rate, VAT amount and TRN captured per document, with a VAT report you can reconcile.",
  },
  {
    icon: ShieldCheck,
    title: "Private by default",
    description:
      "Files are stored privately and served through short-lived signed links. We do not train models on your data.",
  },
];

export default function Stats() {
  return (
    <section className="bg-white py-16 lg:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-6 lg:grid-cols-[5fr_7fr] lg:gap-20 lg:px-8">
        <div>
          <SectionHeading
            className="lg:sticky lg:top-32"
            label="What Invonix Does"
            title="Built for the way finance documents actually arrive"
          >
            Mixed formats, mixed suppliers, mixed currencies — captured, checked by a person, and exported in a shape
            your accountant can use.
          </SectionHeading>
        </div>

        <ul className="border-t border-slate-200">
          {capabilities.map((item) => (
            <motion.li
              key={item.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="group grid grid-cols-[auto_1fr] gap-x-5 border-b border-slate-200 py-6"
            >
              <item.icon strokeWidth={1.6} className="mt-0.5 h-7 w-7 text-primary" />
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  <span className="highlight-sweep group-hover:[background-size:100%_100%]">{item.title}</span>
                </h3>
                <p className="mt-1.5 leading-relaxed text-slate-600">{item.description}</p>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
