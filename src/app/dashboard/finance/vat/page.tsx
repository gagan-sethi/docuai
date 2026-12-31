"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  FileSpreadsheet,
  Printer,
  FileText,
  Percent,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
import FinancialPeriodSelect from "@/components/dashboard/FinancialPeriodSelect";
import { useFinancialPeriod, withPeriod } from "@/lib/useFinancialPeriod";
import TopBar from "@/components/dashboard/TopBar";
import { apiUrl, downloadApiFile } from "@/lib/api";
import {
  formatMoney,
  type SupportedCurrency,
} from "@/lib/finance";
import {
  FeatureNotInPlanError,
  fetchFinancialReport,
  selectFinancialReport,
  type FinancialReport,
  type VatReturn,
} from "@/lib/financeApi";
import { formatShortDate } from "@/lib/dates";

export default function VatReportPage() {
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [report, setReport] = useState<FinancialReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrency>("AED");
  const [planMessage, setPlanMessage] = useState<string | null>(null);
  // R4-21: the same period as the Finance page, sent to the API and exports.
  const {
    period,
    setPeriod,
    customRange,
    setCustomRange,
    query: periodQuery,
    label: periodLabel,
    ready: periodReady,
  } = useFinancialPeriod();

  useEffect(() => {
    const sidebar = document.querySelector("aside");
    if (!sidebar) return;
    const observer = new ResizeObserver(() => setSidebarWidth(sidebar.offsetWidth));
    observer.observe(sidebar);
    const frame = requestAnimationFrame(() => setSidebarWidth(sidebar.offsetWidth));
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!periodReady) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        // view=vat adds the return boxes, and lets the API refuse a plan without VAT reports.
        const params = new URLSearchParams(periodQuery);
        params.set("view", "vat");
        const next = await fetchFinancialReport(params);
        if (!cancelled) {
          setReport(next);
          setPlanMessage(null);
        }
      } catch (error) {
        if (!cancelled && error instanceof FeatureNotInPlanError) setPlanMessage(error.message);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [periodQuery, periodReady]);

  const currencies = (report?.totalsByCurrency.map((row) => row.currency) ?? []);
  const effectiveCurrency = currencies.includes(selectedCurrency)
    ? selectedCurrency
    : currencies[0] || "AED";
  const { totals, monthly } = selectFinancialReport(report, effectiveCurrency);

  const incomeMonths = monthly.filter((m) => m.salesAmount || m.salesVat);
  const expenseMonths = monthly.filter((m) => m.expenseAmount || m.expenseVat);
  const notReclaimable = (report?.vatNotReclaimable ?? []).filter((row) => row.currency === effectiveCurrency);
  const vatWarnings = report?.vatWarnings ?? [];
  const exportUrl = (format: string) =>
    withPeriod(apiUrl(`/api/finance/export?format=${format}&type=vat&currency=${effectiveCurrency}`), periodQuery);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <div
        className="flex min-h-screen min-w-0 flex-col transition-all duration-200"
        style={{ marginLeft: sidebarWidth }}
      >
        <TopBar title="VAT Summary Report" />

        <main className="min-w-0 flex-1 space-y-6 p-3 sm:p-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard/finance"
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
                title="Back to financial dashboard"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div>
                <h1 className="text-xl font-bold text-slate-900">VAT Summary Report</h1>
                <p className="text-sm text-slate-500 mt-0.5">
                  {report?.company?.name || "All companies"} &middot; Currency{" "}
                  <span className="font-semibold">{totals.currency}</span>
                </p>
                <p className="mt-1 inline-flex rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                  Period: {periodLabel}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <FinancialPeriodSelect
                id="vat-period"
                period={period}
                onPeriodChange={setPeriod}
                customRange={customRange}
                onCustomRangeChange={setCustomRange}
              />
              {currencies.length > 0 && (
                <select
                  aria-label="Reporting currency"
                  value={effectiveCurrency}
                  onChange={(event) => setSelectedCurrency(event.target.value as SupportedCurrency)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
                >
                  {currencies.map((currency) => <option key={currency}>{currency}</option>)}
                </select>
              )}
              <button
                disabled={Boolean(planMessage)}
                onClick={() => void downloadApiFile(exportUrl("xlsx"))}
                className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Excel
              </button>
              <button
                disabled={Boolean(planMessage)}
                onClick={() => void downloadApiFile(exportUrl("csv"))}
                className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                CSV
              </button>
              <button
                disabled={Boolean(planMessage)}
                onClick={() => void downloadApiFile(exportUrl("pdf"))}
                className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                PDF
              </button>
            </div>
          </div>

          {planMessage ? (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6 text-center">
              <h2 className="text-base font-bold text-indigo-900">VAT reports are not in your plan</h2>
              <p className="mt-1 text-sm text-indigo-800">{planMessage}</p>
              <Link
                href="/dashboard/billing"
                className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
              >
                Compare plans
              </Link>
            </div>
          ) : loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* VAT INCOME */}
              <section className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <header className="px-5 py-3 border-b border-slate-100 bg-emerald-50/40 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-emerald-800">VAT Income</h2>
                    <p className="text-[11px] text-emerald-700/70">Sales invoices issued to customers</p>
                  </div>
                  <Percent className="w-4 h-4 text-emerald-600" />
                </header>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <Th>Month</Th>
                        <Th align="right">Sales Total</Th>
                        <Th align="right">VAT Collected</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {incomeMonths.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="text-center text-xs text-slate-400 py-6">
                            No sales invoices processed yet.
                          </td>
                        </tr>
                      ) : (
                        incomeMonths.map((m) => (
                          <tr key={m.month} className="hover:bg-slate-50/60">
                            <Td>{m.monthLabel}</Td>
                            <Td align="right" mono>{formatMoney(m.salesAmount, totals.currency)}</Td>
                            <Td align="right" mono>{formatMoney(m.salesVat, totals.currency)}</Td>
                          </tr>
                        ))
                      )}
                      <tr className="bg-emerald-50/60 font-bold">
                        <Td>Total</Td>
                        <Td align="right" mono>{formatMoney(totals.revenue, totals.currency)}</Td>
                        <Td align="right" mono>{formatMoney(totals.vatCollected, totals.currency)}</Td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              {/* VAT EXPENSES */}
              <section className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <header className="px-5 py-3 border-b border-slate-100 bg-rose-50/40 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-rose-800">VAT Expenses</h2>
                    <p className="text-[11px] text-rose-700/70">Expense invoices &amp; receipts paid to suppliers</p>
                  </div>
                  <Percent className="w-4 h-4 text-rose-600" />
                </header>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <Th>Month</Th>
                        <Th align="right">Expense Total (net)</Th>
                        <Th align="right">VAT Reclaimable</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {expenseMonths.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="text-center text-xs text-slate-400 py-6">
                            No expense invoices processed yet.
                          </td>
                        </tr>
                      ) : (
                        expenseMonths.map((m) => (
                          <tr key={m.month} className="hover:bg-slate-50/60">
                            <Td>{m.monthLabel}</Td>
                            <Td align="right" mono>{formatMoney(m.netExpenseAmount ?? m.expenseAmount, totals.currency)}</Td>
                            <Td align="right" mono>{formatMoney(m.expenseVat, totals.currency)}</Td>
                          </tr>
                        ))
                      )}
                      <tr className="bg-rose-50/60 font-bold">
                        <Td>Total</Td>
                        <Td align="right" mono>{formatMoney(totals.netExpenses ?? totals.expenses, totals.currency)}</Td>
                        <Td align="right" mono>{formatMoney(totals.vatPaid, totals.currency)}</Td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              {/* R4-04 / F-02: VAT that is not refundable, and rates to check */}
              {(notReclaimable.length > 0 || vatWarnings.length > 0) && (
                <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    <div className="min-w-0 flex-1 space-y-3">
                      {notReclaimable.length > 0 && (
                        <div>
                          <h2 className="text-sm font-bold text-amber-900">
                            VAT not reclaimable: {formatMoney(totals.vatNotReclaimable ?? 0, totals.currency)}
                          </h2>
                          <p className="text-xs text-amber-800/80">
                            Input VAT is only reclaimable when the supplier shows a valid UAE TRN (15 digits
                            starting 100). These amounts are left out of the refundable figure and counted as an expense instead.
                          </p>
                          <ul className="mt-2 space-y-1 text-xs text-amber-900">
                            {notReclaimable.map((row) => (
                              <li key={row.documentId} className="break-words">
                                <span className="font-semibold">{row.fileName}</span>:{" "}
                                {formatMoney(row.vatAmount, row.currency)} &mdash; {row.reason}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {vatWarnings.length > 0 && (
                        <div>
                          <h2 className="text-sm font-bold text-amber-900">Check these VAT rates before filing</h2>
                          <ul className="mt-1 space-y-1 text-xs text-amber-900">
                            {vatWarnings.map((row) => (
                              <li key={row.documentId} className="break-words">
                                <span className="font-semibold">{row.fileName}</span>: {row.warning}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {currencies.length > 1 && (
                <p className="text-sm text-slate-600">
                  Each currency is reported separately. Foreign currency VAT is not converted to AED, so convert it
                  before you file.
                </p>
              )}

              {/* FINAL VAT */}
              <section
                className={`rounded-2xl shadow-md overflow-hidden text-white ${
                  totals.vatPayable >= 0
                    ? "bg-gradient-to-r from-emerald-600 to-teal-700"
                    : "bg-gradient-to-r from-rose-600 to-red-700"
                }`}
              >
                <div className="p-6">
                  <p className="text-xs uppercase tracking-wider opacity-80 mb-3">
                    Final VAT Calculation &middot; {periodLabel}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div>
                      <p className="text-xs opacity-80">VAT Collected</p>
                      <p className="text-2xl font-bold tabular-nums">
                        {formatMoney(totals.vatCollected, totals.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs opacity-80">VAT Reclaimable</p>
                      <p className="text-2xl font-bold tabular-nums">
                        {formatMoney(totals.vatPaid, totals.currency)}
                      </p>
                    </div>
                    <div className="md:text-right border-t md:border-t-0 md:border-l border-white/30 md:pl-4 pt-3 md:pt-0">
                      <p className="text-xs opacity-80">
                        {totals.vatPayable >= 0 ? "Total VAT Payable" : "VAT Refundable"}
                      </p>
                      <p className="text-3xl font-extrabold tabular-nums">
                        {formatMoney(Math.abs(totals.vatPayable), totals.currency)}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {report?.vatReturn && <VatReturnTable vatReturn={report.vatReturn} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

const RETURN_SECTIONS = [
  { key: "sales", title: "VAT on sales and all other outputs" },
  { key: "expenses", title: "VAT on expenses and all other inputs" },
  { key: "net", title: "Net VAT due" },
] as const;

/** R3-16: the figures laid out in the boxes of the UAE VAT return. */
function VatReturnTable({ vatReturn }: { vatReturn: VatReturn }) {
  const { period, boxes, warnings } = vatReturn;
  const cell = (value: number | null, blank: string) => (value === null ? blank : formatMoney(value, "AED"));
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-sm font-bold text-slate-900">VAT return figures (VAT 201)</h2>
        <p className="mt-1 text-xs text-slate-500">
          {vatReturn.company || "No single company"} &middot; TRN {vatReturn.trn || "not recorded"} &middot;{" "}
          {period.from && period.to
            ? `${formatShortDate(period.from)} to ${formatShortDate(period.to)}`
            : "No filing period chosen"}
          {period.dueDate && <> &middot; Return due by {formatShortDate(period.dueDate)}</>}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Draft figures in AED from your approved documents. Have your accountant check them before you file.
        </p>
      </header>
      {warnings.length > 0 && (
        <ul className="list-disc space-y-1 border-b border-amber-100 bg-amber-50/60 py-3 pl-9 pr-5 text-xs text-amber-900">
          {warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50">
            <tr>
              <Th>Box</Th>
              <Th>Description</Th>
              <Th align="right">Amount</Th>
              <Th align="right">VAT</Th>
            </tr>
          </thead>
          {RETURN_SECTIONS.map(({ key, title }) => (
            <tbody key={key} className="divide-y divide-slate-50">
              <tr className="bg-slate-50/70">
                <td colSpan={4} className="px-4 py-2 text-xs font-bold text-slate-600">{title}</td>
              </tr>
              {boxes.filter((row) => row.section === key).map((row) => {
                const unknown = row.amount === null && row.vat === null;
                const total = ["8", "11", "14"].includes(row.box);
                return (
                  <tr key={row.box} className={total ? "font-bold" : undefined}>
                    <Td>{row.box}</Td>
                    <Td>
                      {row.label}
                      {row.note && <span className="block text-xs font-normal text-slate-500">{row.note}</span>}
                    </Td>
                    <Td align="right" mono>{cell(row.amount, unknown ? "Enter" : "")}</Td>
                    <Td align="right" mono>{cell(row.vat, "")}</Td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}

function Th({ children, align = "left" }: { children: React.ReactNode; align?: "left" | "right" }) {
  return (
    <th
      className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  align = "left",
  mono,
}: {
  children: React.ReactNode;
  align?: "left" | "right";
  mono?: boolean;
}) {
  return (
    <td
      className={`px-4 py-2.5 text-sm text-slate-700 ${
        align === "right" ? "text-right" : "text-left"
      } ${mono ? "tabular-nums" : ""}`}
    >
      {children}
    </td>
  );
}
