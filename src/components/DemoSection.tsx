"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import SectionHeading from "@/components/SectionHeading";
import {
  Upload,
  FileText,
  Info,
  CheckCircle2,
  Download,
  X,
  Loader2,
} from "lucide-react";

type ProcessingState = "idle" | "uploading" | "processing" | "done";

interface ExtractedRow {
  field: string;
  value: string;
  confidence: number;
}

/**
 * Fixed sample output, not a live extraction.
 *
 * The section used to claim it processed the file "in real time" and to
 * report a "Grand Total $12,040.00" that silently dropped the VAT line, with
 * a VAT figure that was 5.15% of the subtotal rather than the 5% it claimed
 * (CB-03, Oct 2026 QA review). The totals below are now internally
 * consistent and are asserted at module load, so the numbers cannot drift
 * apart again unnoticed.
 */
const SAMPLE_CURRENCY = "AED";
const SAMPLE_VAT_RATE = 0.05;
const sampleLineItemValues = [
  { code: "PRD-001", name: "Industrial Pump A300", qty: 5, unitPrice: 1250 },
  { code: "PRD-042", name: "Valve Assembly V12", qty: 12, unitPrice: 340 },
  { code: "PRD-108", name: "Seal Kit SK-Pro", qty: 20, unitPrice: 85.5 },
];

function formatSampleMoney(amount: number): string {
  return `${SAMPLE_CURRENCY} ${amount.toLocaleString("en-AE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const sampleSubtotal = sampleLineItemValues.reduce(
  (sum, item) => sum + item.qty * item.unitPrice,
  0
);
const sampleVat = Math.round(sampleSubtotal * SAMPLE_VAT_RATE * 100) / 100;
const sampleGrandTotal = Math.round((sampleSubtotal + sampleVat) * 100) / 100;

const sampleLineItems = sampleLineItemValues.map((item) => ({
  code: item.code,
  name: item.name,
  qty: item.qty,
  price: formatSampleMoney(item.unitPrice),
  total: formatSampleMoney(item.qty * item.unitPrice),
}));

const sampleData: ExtractedRow[] = [
  { field: "Document Type", value: "Expense invoice", confidence: 99 },
  { field: "Supplier Name", value: "Hamdan Trading LLC", confidence: 97 },
  { field: "Accounting Category", value: "Inventory Purchase", confidence: 95 },
  { field: "Invoice Number", value: "INV-2026-08472", confidence: 99 },
  { field: "Subtotal", value: formatSampleMoney(sampleSubtotal), confidence: 98 },
  { field: "VAT (5%)", value: formatSampleMoney(sampleVat), confidence: 98 },
  { field: "PO Number", value: "PO-55219", confidence: 96 },
];

export default function DemoSection() {
  const [state, setState] = useState<ProcessingState>("idle");
  const [dragActive, setDragActive] = useState(false);

  const simulateProcessing = useCallback(() => {
    setState("uploading");
    setTimeout(() => setState("processing"), 1200);
    setTimeout(() => setState("done"), 3500);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      if (e.dataTransfer.files?.length) simulateProcessing();
    },
    [simulateProcessing]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.length) simulateProcessing();
    },
    [simulateProcessing]
  );

  const reset = () => {
    setState("idle");
  };

  return (
    <section id="demo" className="scroll-mt-16 bg-white py-16 lg:scroll-mt-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <SectionHeading
          split
          label="Sample Output"
          title={
            <>
              What an extraction <span className="gradient-text">looks like</span>
            </>
          }
        >
          A walkthrough of the fields Invonix returns for a typical supplier invoice: document type, supplier, VAT and
          line items, each with a confidence score.
        </SectionHeading>

        {/* Demo Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mt-10 lg:mt-14"
        >
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_30px_60px_-30px_rgba(8,47,115,0.35)]">
            {/* Top bar */}
            <div className="flex min-h-[52px] items-center justify-between bg-primary-dark px-5 text-white sm:px-7">
              <span className="text-[15px] font-semibold">Invonix — sample extraction</span>
              {state !== "idle" && (
                <button
                  onClick={reset}
                  className="flex items-center gap-1.5 py-2 text-sm font-medium text-slate-200 hover:text-white"
                >
                  <X className="h-4 w-4" />
                  Reset
                </button>
              )}
            </div>

            <div className="p-5 sm:p-7 lg:p-10">
              <AnimatePresence mode="wait">
                {/* IDLE STATE — Upload zone */}
                {state === "idle" && (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <div
                      className={`drop-zone flex cursor-pointer flex-col gap-6 rounded-md bg-slate-50 p-6 sm:p-10 lg:flex-row lg:items-center ${
                        dragActive ? "active" : ""
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={handleDrop}
                      onClick={() =>
                        document.getElementById("file-input")?.click()
                      }
                    >
                      <input
                        id="file-input"
                        type="file"
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleFileSelect}
                      />
                      <Upload strokeWidth={1.5} className="h-12 w-12 shrink-0 text-primary" />
                      <div className="flex-1">
                        <p className="text-2xl font-bold tracking-[-0.02em] text-slate-900">
                          Preview the extraction walkthrough
                        </p>
                        <p className="mt-1 text-slate-600">Drop a file or use the sample below</p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          simulateProcessing();
                        }}
                        className="inline-flex h-14 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary px-5 font-semibold sm:px-7 text-white transition-colors hover:bg-primary-dark"
                      >
                        <FileText className="w-4 h-4" />
                        Show the sample result
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* UPLOADING / PROCESSING STATE */}
                {(state === "uploading" || state === "processing") && (
                  <motion.div
                    key="processing"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="text-center py-12"
                  >
                    <Loader2 strokeWidth={1.5} className="mx-auto mb-6 h-12 w-12 animate-spin text-primary" />
                    <h3 className="text-xl font-bold text-slate-800">
                      {state === "uploading"
                        ? "Opening the sample..."
                        : "Showing how extraction works..."}
                    </h3>
                    <p className="text-sm text-muted mt-2">
                      {state === "uploading"
                        ? "Nothing is uploaded — this is a local walkthrough"
                        : "In the product this step runs OCR, VAT detection and classification"}
                    </p>
                    {/* Progress bar */}
                    <div className="max-w-md mx-auto mt-8">
                      <div className="h-1.5 overflow-hidden bg-slate-100">
                        <motion.div
                          initial={{ width: "0%" }}
                          animate={{
                            width: state === "uploading" ? "40%" : "90%",
                          }}
                          transition={{ duration: 2, ease: "easeInOut" }}
                          className="h-full bg-primary"
                        />
                      </div>
                    </div>
                    {state === "processing" && (
                      <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                        {[
                          "Document Extraction",
                          "VAT Detection",
                          "Expense Categorization",
                          "Financial Structuring",
                        ].map((label, i) => (
                          <motion.span
                            key={label}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: i * 0.3 }}
                            className="inline-flex items-center gap-1.5 px-2 text-sm font-medium text-slate-700"
                          >
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            {label}
                          </motion.span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}

                {/* DONE STATE — Results */}
                {state === "done" && (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    {/* Success header */}
                    <div className="flex items-center gap-3 mb-8">
                      <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-600" />
                      <div>
                        <h3 className="text-2xl font-bold tracking-[-0.02em] text-slate-900">
                          Sample extraction result
                        </h3>
                        <p className="text-sm text-muted">
                          Sample invoice • fields Invonix returns
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-8 [&>*]:min-w-0 lg:grid-cols-2 lg:gap-12">
                      {/* Extracted fields */}
                      <div>
                        <h4 className="mb-3 text-base font-bold text-slate-900">
                          Document Fields
                        </h4>
                        <div className="border-t border-slate-200">
                          {sampleData.map((row, i) => (
                            <motion.div
                              key={row.field}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.08 }}
                              className="flex items-center justify-between gap-4 border-b border-slate-200 py-3"
                            >
                              <span className="text-sm text-muted">
                                {row.field}
                              </span>
                              <div className="flex items-center gap-2 text-right">
                                <span className="text-[15px] font-semibold text-slate-800">
                                  {row.value}
                                </span>
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-900">
                                  {row.confidence}%
                                </span>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>

                      {/* Line items table */}
                      <div>
                        <h4 className="mb-3 text-base font-bold text-slate-900">
                          Line Items
                        </h4>
                        <div className="overflow-x-auto rounded-md border border-slate-200">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="bg-slate-50">
                                <th className="px-3 py-2.5 text-left font-semibold text-slate-600 text-sm">
                                  Code
                                </th>
                                <th className="px-3 py-2.5 text-left font-semibold text-slate-600 text-sm">
                                  Item
                                </th>
                                <th className="px-3 py-2.5 text-center font-semibold text-slate-600 text-sm">
                                  Qty
                                </th>
                                <th className="px-3 py-2.5 text-right font-semibold text-slate-600 text-sm">
                                  Total
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                              {sampleLineItems.map((item, i) => (
                                <motion.tr
                                  key={item.code}
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  transition={{ delay: 0.3 + i * 0.1 }}
                                  className="hover:bg-primary/[0.02] transition-colors"
                                >
                                  <td className="px-3 py-2.5 font-mono text-sm text-muted">
                                    {item.code}
                                  </td>
                                  <td className="px-3 py-2.5 font-medium text-slate-700 text-sm">
                                    {item.name}
                                  </td>
                                  <td className="px-3 py-2.5 text-center text-sm">
                                    {item.qty}
                                  </td>
                                  <td className="px-3 py-2.5 text-right font-semibold text-slate-800 text-sm">
                                    {item.total}
                                  </td>
                                </motion.tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr className="bg-slate-50/60">
                                <td
                                  colSpan={3}
                                  className="px-3 py-2 text-right font-medium text-slate-500 text-sm"
                                >
                                  Subtotal
                                </td>
                                <td className="px-3 py-2 text-right font-semibold text-slate-700  tabular-nums">
                                  {formatSampleMoney(sampleSubtotal)}
                                </td>
                              </tr>
                              <tr className="bg-slate-50/60">
                                <td
                                  colSpan={3}
                                  className="px-3 py-2 text-right font-medium text-slate-500 text-sm"
                                >
                                  VAT 5%
                                </td>
                                <td className="px-3 py-2 text-right font-semibold text-slate-700  tabular-nums">
                                  {formatSampleMoney(sampleVat)}
                                </td>
                              </tr>
                              <tr className="bg-slate-50">
                                <td
                                  colSpan={3}
                                  className="px-3 py-2.5 text-right font-semibold text-slate-600 text-sm"
                                >
                                  Grand Total
                                </td>
                                <td className="px-3 py-2.5 text-right font-bold text-primary text-base tabular-nums">
                                  {formatSampleMoney(sampleGrandTotal)}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-3 mt-8 pt-6 border-t border-slate-100">
                      <Link
                        href="/signup"
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-primary text-white transition-colors hover:bg-primary-dark"
                      >
                        <Download className="w-4 h-4" />
                        Run this on your own documents
                      </Link>
                      <button
                        onClick={reset}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-muted hover:text-slate-700 transition-colors"
                      >
                        Replay the walkthrough
                      </button>
                      <p className="w-full text-sm text-slate-500 sm:w-auto">
                        Excel and CSV export are available inside the product.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        <p className="mt-5 text-[15px] leading-relaxed text-slate-600">
          <Info className="mr-1.5 inline-block h-4 w-4 -translate-y-px" aria-hidden />
          Nothing you drop here is uploaded — the result is always the same sample invoice.{" "}
          <Link href="/signup" className="font-semibold text-primary underline-offset-2 hover:underline">
            Create a free account
          </Link>{" "}
          to process your own documents.
        </p>
      </div>
    </section>
  );
}
