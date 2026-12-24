"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FINANCIAL_PERIOD_CUSTOM_STORAGE_KEY,
  FINANCIAL_PERIOD_OPTIONS,
  FINANCIAL_PERIOD_STORAGE_KEY,
  dateToInputValue,
  financialPeriodQuery,
  financialPeriodRangeLabel,
  type CustomDateRange,
  type FinancialPeriodValue,
} from "./periods";

/**
 * R4-21: one financial period shared by Finance, VAT and P&L.
 *
 * The Finance page kept its period to itself, so choosing "This Month" there
 * and opening the VAT report showed October's figures with no period label.
 * The period is stored once and read by every report page, and each page
 * passes it to the API and to its exports.
 */
export function useFinancialPeriod(defaultPeriod: FinancialPeriodValue = "this_month") {
  const [period, setPeriod] = useState<FinancialPeriodValue>(defaultPeriod);
  const [customRange, setCustomRange] = useState<CustomDateRange>(() => {
    const now = new Date();
    const from = new Date(now);
    from.setDate(now.getDate() - 13);
    return { from: dateToInputValue(from), to: dateToInputValue(now) };
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const savedPeriod = window.localStorage.getItem(FINANCIAL_PERIOD_STORAGE_KEY) as FinancialPeriodValue | null;
      const savedCustom = window.localStorage.getItem(FINANCIAL_PERIOD_CUSTOM_STORAGE_KEY);
      const parsedCustom = savedCustom ? JSON.parse(savedCustom) : null;
      queueMicrotask(() => {
        if (savedPeriod && FINANCIAL_PERIOD_OPTIONS.some((opt) => opt.value === savedPeriod)) {
          setPeriod(savedPeriod);
        }
        if (parsedCustom?.from && parsedCustom?.to) setCustomRange(parsedCustom);
        setReady(true);
      });
    } catch {
      queueMicrotask(() => setReady(true));
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(FINANCIAL_PERIOD_STORAGE_KEY, period);
      window.localStorage.setItem(FINANCIAL_PERIOD_CUSTOM_STORAGE_KEY, JSON.stringify(customRange));
    } catch { /* ignore local preference failures */ }
  }, [ready, period, customRange]);

  const query = useMemo(() => financialPeriodQuery(period, customRange).toString(), [period, customRange]);
  const label = useMemo(() => financialPeriodRangeLabel(period, customRange), [period, customRange]);

  return { period, setPeriod, customRange, setCustomRange, query, label, ready };
}

/** Append the period to an export URL that already has a query string. */
export function withPeriod(url: string, query: string): string {
  return query ? `${url}${url.includes("?") ? "&" : "?"}${query}` : url;
}
