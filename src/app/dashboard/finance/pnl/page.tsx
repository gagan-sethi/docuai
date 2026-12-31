"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  TrendingDown,
  Wallet,
  Package,
  Scale,
} from "lucide-react";
import Sidebar from "@/components/dashboard/Sidebar";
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
} from "@/lib/financeApi";
import FinancialPeriodSelect from "@/components/dashboard/FinancialPeriodSelect";
import { useFinancialPeriod, withPeriod } from "@/lib/useFinancialPeriod";

export default function PnlReportPage() {
  const [sidebarWidth, setSidebarWidth] = useState(260);
  const [report, setReport] = useState<FinancialReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrency>("AED");
  const [planMessage, setPlanMessage] = useState<string | null>(null);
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
        // R4-06: view=pnl lets the API refuse a plan without the P&L feature.
        const params = new URLSearchParams(periodQuery);
        params.set("view", "pnl");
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
  const { totals, monthly, categories } = selectFinancialReport(report, effectiveCurrency);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <div
        className="flex min-h-screen min-w-0 flex-col transition-all duration-200"
        style={{ marginLeft: sidebarWidth }}
      >
        <TopBar title="Profit & Loss" />

        <main className="min-w-0 flex-1 space-y-6 p-3 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard/finance"
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Profit &amp; Loss Statement</h1>
                <p className="text-sm text-slate-500 mt-0.5">
                  Revenue, expenses and net profit by month &middot; Currency{" "}
                  <span className="font-semibold">{totals.currency}</span>
                </p>
                {(totals.vatNotReclaimable ?? 0) > 0 && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    Expenses include {formatMoney(totals.vatNotReclaimable ?? 0, totals.currency)} VAT that cannot be reclaimed.
                  </p>
                )}
                <p className="mt-1 inline-flex rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                  Period: {periodLabel}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <FinancialPeriodSelect
                id="pnl-period"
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
                onClick={() => void downloadApiFile(withPeriod(apiUrl(`/api/finance/export?format=xlsx&type=pnl&currency=${effectiveCurrency}`), periodQuery))}
                className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition disabled:opacity-40"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Excel
              </button>
              <button
                disabled={Boolean(planMessage)}
                onClick={() => void downloadApiFile(withPeriod(apiUrl(`/api/finance/export?format=csv&type=pnl&currency=${effectiveCurrency}`), periodQuery))}
                className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition"
              >
                <FileText className="w-4 h-4" />
                CSV
              </button>
            </div>
          </div>

          {planMessage ? (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6 text-center">
              <h2 className="text-base font-bold text-indigo-900">Profit &amp; Loss is not in your plan</h2>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <SummaryCard
                  label="Total Revenue"
                  value={formatMoney(totals.revenue, totals.currency)}
                  Icon={TrendingUp}
                  tone="emerald"
                />
                <SummaryCard
                  label="Cost of Goods (COGS)"
                  value={formatMoney(totals.cogs ?? 0, totals.currency)}
                  Icon={Package}
                  tone="amber"
                />
                <SummaryCard
                  label="Gross Profit"
                  value={formatMoney(totals.grossProfit ?? (totals.revenue - (totals.cogs ?? 0)), totals.currency)}
                  Icon={Scale}
                  tone="blue"
                />
                <SummaryCard
                  label="Total Expenses"
                  value={formatMoney(totals.expenses, totals.currency)}
                  Icon={TrendingDown}
                  tone="rose"
                />
                <SummaryCard
                  label="Net Profit"
                  value={formatMoney(totals.netProfit, totals.currency)}
                  Icon={Wallet}
                  tone={totals.netProfit >= 0 ? "emerald" : "rose"}
                  highlight
                />
              </div>

              {/* Monthly table */}
              <section className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <header className="px-5 py-3 border-b border-slate-100 bg-slate-50">
                  <h2 className="text-sm font-bold text-slate-900">Monthly Breakdown</h2>
                </header>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <Th>Month</Th>
                        <Th align="right">Revenue</Th>
                        <Th align="right">COGS</Th>
                        <Th align="right">Gross Profit</Th>
                        <Th align="right">Expenses</Th>
                        <Th align="right">Net Profit</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {monthly.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center text-xs text-slate-400 py-6">
                            No financial data yet.
                          </td>
                        </tr>
                      ) : (
                        monthly.map((m) => {
                          const cogs = m.cogsAmount ?? 0;
                          const grossProfit = m.grossProfit ?? (m.salesAmount - cogs);
                          return (
                            <tr key={m.month} className="hover:bg-slate-50/60">
                              <Td>{m.monthLabel}</Td>
                              <Td align="right" mono>{formatMoney(m.salesAmount, totals.currency)}</Td>
                              <Td align="right" mono>{formatMoney(cogs, totals.currency)}</Td>
                              <Td
                                align="right"
                                mono
                                className={grossProfit >= 0 ? "text-slate-800 font-medium" : "text-rose-700 font-medium"}
                              >
                                {formatMoney(grossProfit, totals.currency)}
                              </Td>
                              <Td align="right" mono>{formatMoney(m.expenseAmount, totals.currency)}</Td>
                              <Td
                                align="right"
                                mono
                                className={m.netProfit >= 0 ? "text-emerald-700 font-semibold" : "text-rose-700 font-semibold"}
                              >
                                {formatMoney(m.netProfit, totals.currency)}
                              </Td>
                            </tr>
                          );
                        })
                      )}
                      <tr className="bg-slate-100 font-bold">
                        <Td>Total</Td>
                        <Td align="right" mono>{formatMoney(totals.revenue, totals.currency)}</Td>
                        <Td align="right" mono>{formatMoney(totals.cogs ?? 0, totals.currency)}</Td>
                        <Td
                          align="right"
                          mono
                          className={(totals.grossProfit ?? (totals.revenue - (totals.cogs ?? 0))) >= 0 ? "text-slate-900" : "text-rose-700"}
                        >
                          {formatMoney(totals.grossProfit ?? (totals.revenue - (totals.cogs ?? 0)), totals.currency)}
                        </Td>
                        <Td align="right" mono>{formatMoney(totals.expenses, totals.currency)}</Td>
                        <Td
                          align="right"
                          mono
                          className={totals.netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}
                        >
                          {formatMoney(totals.netProfit, totals.currency)}
                        </Td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              {/* By category */}
              <section className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <header className="px-5 py-3 border-b border-slate-100 bg-slate-50">
                  <h2 className="text-sm font-bold text-slate-900">Expenses by Category</h2>
                </header>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <Th>Group</Th>
                        <Th>Category</Th>
                        <Th align="right">Amount</Th>
                        <Th align="right">VAT</Th>
                        <Th align="right">Documents</Th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {categories.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center text-xs text-slate-400 py-6">
                            No expenses categorized yet.
                          </td>
                        </tr>
                      ) : (
                        categories.map((c) => (
                          <tr key={c.category} className="hover:bg-slate-50/60">
                            <Td>{c.groupLabel}</Td>
                            <Td>{c.label}</Td>
                            <Td align="right" mono>{formatMoney(c.amount, totals.currency)}</Td>
                            <Td align="right" mono>{formatMoney(c.vat, totals.currency)}</Td>
                            <Td align="right" mono>{c.count}</Td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  Icon,
  tone,
  highlight,
}: {
  label: string;
  value: string;
  Icon: typeof Wallet;
  tone: "emerald" | "rose" | "amber" | "blue";
  highlight?: boolean;
}) {
  const toneGradients = {
    emerald: "from-emerald-500 to-emerald-600",
    rose: "from-rose-500 to-rose-600",
    amber: "from-amber-500 to-amber-600",
    blue: "from-blue-600 to-indigo-600",
  };
  const toneIconColors = {
    emerald: "text-emerald-500",
    rose: "text-rose-500",
    amber: "text-amber-500",
    blue: "text-blue-600",
  };
  const cls = toneGradients[tone] || toneGradients.emerald;
  const iconCls = toneIconColors[tone] || toneIconColors.emerald;

  return (
    <div
      className={`rounded-2xl p-5 shadow-sm ${
        highlight
          ? `bg-gradient-to-br ${cls} text-white`
          : "bg-white border border-slate-100"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <p className={`text-xs uppercase tracking-wide font-medium ${highlight ? "opacity-80" : "text-slate-500"}`}>
          {label}
        </p>
        <Icon className={`w-5 h-5 ${highlight ? "opacity-90" : iconCls}`} />
      </div>
      <p className={`text-2xl font-bold tabular-nums ${highlight ? "" : "text-slate-900"}`}>{value}</p>
    </div>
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
  className,
}: {
  children: React.ReactNode;
  align?: "left" | "right";
  mono?: boolean;
  className?: string;
}) {
  return (
    <td
      className={`px-4 py-2.5 text-sm text-slate-700 ${
        align === "right" ? "text-right" : "text-left"
      } ${mono ? "tabular-nums" : ""} ${className ?? ""}`}
    >
      {children}
    </td>
  );
}
