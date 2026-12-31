import {
  filterDocumentsByCurrency,
  resolveDocTypeCode,
  isFinanciallyCounted,
} from "./finance";
import { apiFetch, apiUrl, handleUnauthorized } from "./api";
import type { ProcessedDocument } from "./types";
import type { CategoryBucket, FinancialTotals, MonthlyBucket, SupportedCurrency } from "./finance";
import { formatShortMonthUtc } from "./dates";
// import {
//   filterDocumentsByCurrency,
//   resolveDocTypeCode,
//   isFinanciallyCounted,
// } from "./finance";

type BackendTotals = {
  currency: SupportedCurrency;
  revenue: number;
  cogs?: number;
  grossProfit?: number;
  operatingExpenses?: number;
  /** R5-02: net amounts plus VAT that cannot be reclaimed. */
  expenses: number;
  netExpenses?: number;
  /** R4-06: profit and VAT figures are absent when the plan does not include them. */
  netProfit?: number;
  grossRevenue: number;
  grossExpenses: number;
  vatCollected?: number;
  vatPaid?: number;
  vatNotReclaimable?: number;
  vatPayable?: number;
  documentCount: number;
};

type BackendMonth = BackendTotals & { month: string };

export type ExcludedDocument = {
  id: string;
  documentId: string;
  fileName: string;
  docTypeCode: string;
  docType: string;
  currency: string;
  total: number;
  reason: string;
  createdAt: string;
};

export type VatReturn = {
  company: string | null;
  trn: string | null;
  period: { from: string | null; to: string | null; dueDate: string | null };
  boxes: Array<{
    box: string;
    section: "sales" | "expenses" | "net";
    label: string;
    /** null: the documents cannot answer this box. */
    amount: number | null;
    vat: number | null;
    note?: string;
  }>;
  warnings: string[];
};

export type FinancialReport = {
  definition: {
    source: "financialReporting";
    version: number;
    eligibility: "approved_and_reconciled";
  };
  totalsByCurrency: BackendTotals[];
  monthly: BackendMonth[];
  categories: Array<{
    category: string;
    categoryLabel: string;
    group: string;
    groupLabel: string;
    currency: SupportedCurrency;
    netAmount: number;
    costAmount?: number;
    grossAmount: number;
    vatAmount: number;
    documentCount: number;
    percentage: number;
  }>;
  documents: ProcessedDocument[];
  excludedDocuments?: ExcludedDocument[];
  excludedCount?: number;
  /** R4-06: which figures the plan includes. */
  capabilities?: { pnl_report: boolean; vat_report: boolean };
  /** R5-01: approved documents with no company, so in no company's report. */
  unlinkedCount?: number;
  duplicatesExcluded?: number;
  /** R4-04: input VAT left out of the refundable figure, and why. */
  vatNotReclaimable?: Array<{
    documentId: string;
    fileName: string;
    currency: string;
    vatAmount: number;
    supplierTaxNumber: string | null;
    reason: string;
  }>;
  /** F-02: VAT rates that do not fit the country. */
  vatWarnings?: Array<{ documentId: string; fileName: string; vatRate: number | null; warning: string }>;
  /** R3-16: the VAT 201 boxes. Sent with view=vat only. */
  vatReturn?: VatReturn;
  company?: { id: string | null; name: string | null };
  dateRange?: { from: string | null; to: string | null };
};

/** R4-06: the API refused a report the plan does not include. */
export class FeatureNotInPlanError extends Error {
  constructor(message: string, public feature?: string) {
    super(message);
    this.name = "FeatureNotInPlanError";
  }
}

export async function fetchFinancialReport(params: URLSearchParams = new URLSearchParams()) {
  const res = await apiFetch(apiUrl(`/api/finance/report?${params}`), { credentials: "include" });
  if (await handleUnauthorized(res)) return null;
  if (res.status === 402) {
    const body = await res.json().catch(() => ({}));
    throw new FeatureNotInPlanError(
      body.error || "This report is not included in your plan.",
      body.feature,
    );
  }
  if (!res.ok) throw new Error(`Financial report failed (${res.status})`);
  return (await res.json()) as FinancialReport;
}


export function selectFinancialReport(report: FinancialReport | null, currency: SupportedCurrency) {
  const totalsRow = report?.totalsByCurrency.find((row) => row.currency === currency);
  const revenue = totalsRow?.revenue ?? 0;
  const expenses = totalsRow?.expenses ?? 0;
  const cogs = totalsRow?.cogs ?? 0;
  const grossProfit = totalsRow?.grossProfit ?? (revenue - cogs);
  const operatingExpenses = totalsRow?.operatingExpenses ?? (expenses - cogs);

  // R3-10: counts from documents 
  const currencyDocs = filterDocumentsByCurrency(report?.documents ?? [], currency);
  let salesCount = 0;
  let expenseCount = 0;
  let receiptCount = 0;
  let poCount = 0;
  for (const doc of currencyDocs) {
  const code = resolveDocTypeCode(doc);

  if (code === "purchase_order") {
    poCount += 1;
    continue;
  }

  // R3-10: report.documents already approved+reconciled (status often omitted)
  if (code === "sales_invoice") salesCount += 1;
  else if (code === "expense_invoice") expenseCount += 1;
  else if (code === "receipt") receiptCount += 1;
}

  const totals: FinancialTotals = {
    currency,
    revenue,
    cogs,
    grossProfit,
    operatingExpenses,
    expenses,
    netExpenses: totalsRow?.netExpenses ?? expenses,
    netProfit: totalsRow?.netProfit ?? (revenue - expenses),
    vatCollected: totalsRow?.vatCollected ?? 0,
    vatPaid: totalsRow?.vatPaid ?? 0,
    vatNotReclaimable: totalsRow?.vatNotReclaimable ?? 0,
    vatPayable: totalsRow?.vatPayable ?? 0,
    salesCount,
    expenseCount,
    receiptCount,
    poCount,
  };
  const monthly: MonthlyBucket[] = (report?.monthly ?? [])
    .filter((row) => row.currency === currency)
    .map((row) => {
      const rowRev = row.revenue;
      const rowExp = row.expenses;
      const rowCogs = row.cogs ?? 0;
      return {
        month: row.month,
        monthLabel: formatShortMonthUtc(`${row.month}-01T00:00:00Z`),
        salesAmount: rowRev,
        salesVat: row.vatCollected ?? 0,
        cogsAmount: rowCogs,
        grossProfit: row.grossProfit ?? (rowRev - rowCogs),
        operatingExpenses: row.operatingExpenses ?? (rowExp - rowCogs),
        expenseAmount: rowExp,
        netExpenseAmount: row.netExpenses ?? rowExp,
        expenseVat: row.vatPaid ?? 0,
        netVat: row.vatPayable ?? 0,
        netProfit: row.netProfit ?? (rowRev - rowExp),
      };
    });
  const categories: CategoryBucket[] = (report?.categories ?? [])
    .filter((row) => row.currency === currency)
    .map((row) => ({
      category: row.category as CategoryBucket["category"],
      label: row.categoryLabel,
      group: row.group as CategoryBucket["group"],
      groupLabel: row.groupLabel,
      amount: row.costAmount ?? row.netAmount,
      vat: row.vatAmount,
      count: row.documentCount,
    }));
  return { totals, monthly, categories };
}
