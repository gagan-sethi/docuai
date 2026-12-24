"use client";

import { CalendarRange } from "lucide-react";
import {
  FINANCIAL_PERIOD_OPTIONS,
  type CustomDateRange,
  type FinancialPeriodValue,
} from "@/lib/periods";

export default function FinancialPeriodSelect({
  period,
  onPeriodChange,
  customRange,
  onCustomRangeChange,
  id = "financial-period",
}: {
  period: FinancialPeriodValue;
  onPeriodChange: (value: FinancialPeriodValue) => void;
  customRange: CustomDateRange;
  onCustomRangeChange: (updater: (prev: CustomDateRange) => CustomDateRange) => void;
  id?: string;
}) {
  return (
    <div className="flex max-w-full flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
      <CalendarRange className="h-4 w-4 text-slate-400" />
      <label htmlFor={id} className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Financial Period
      </label>
      <select
        id={id}
        value={period}
        onChange={(e) => onPeriodChange(e.target.value as FinancialPeriodValue)}
        className="min-w-0 max-w-full bg-transparent text-sm font-semibold text-slate-800 outline-none sm:min-w-[150px]"
      >
        {FINANCIAL_PERIOD_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {period === "custom" && (
        <div className="flex flex-wrap items-center gap-1 sm:border-l sm:border-slate-200 sm:pl-2">
          <input
            type="date"
            value={customRange.from}
            onChange={(e) => onCustomRangeChange((prev) => ({ ...prev, from: e.target.value }))}
            className="w-[132px] rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-primary"
            aria-label="Custom period start date"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={customRange.to}
            onChange={(e) => onCustomRangeChange((prev) => ({ ...prev, to: e.target.value }))}
            className="w-[132px] rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-primary"
            aria-label="Custom period end date"
          />
        </div>
      )}
    </div>
  );
}
