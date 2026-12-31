import type {
  CategoryBucket,
  FinancialTotals,
  MonthlyBucket,
} from "./finance";
import {
  aggregateTotals,
  buildCategoryBuckets,
  buildMonthlyBuckets,
  deriveFinancialSummary,
  detectDocumentCurrencyExplicit,
  formatMoney,
  getCategoryMeta,
  getCurrencyExcelFormat,
  getDocTypeMeta,
  resolveDocTypeCode,
} from "./finance";
import { getDocumentBatchLabel } from "./batches";
import type { ProcessedDocument } from "./types";

// ─── CSV helpers ────────────────────────────────────────────────

function isNumeric(val: unknown): boolean {
  if (typeof val === "number") return !Number.isNaN(val);
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (trimmed === "") return false;
  return /^-?\d+(\.\d+)?$/.test(trimmed);
}

function csvEscape(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "number") return String(v);
  if (isNumeric(v)) return String(v);
  const text = String(v);
  // Text read from a document must not run as a formula when Excel opens this.
  const s = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function rowsToCsv(rows: Array<Array<unknown>>): string {
  return rows.map((r) => r.map(csvEscape).join(",")).join("\n");
}

function downloadBlob(content: string | Blob, filename: string, mime: string) {
  const blob =
    typeof content === "string"
      ? new Blob([content], { type: `${mime};charset=utf-8` })
      : content;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFilename(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "documents";
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ─── VAT Summary Report (CSV) ───────────────────────────────────

export function buildVatSummaryCsv(docs: ProcessedDocument[]): string {
  const totals = aggregateTotals(docs);
  const monthly = buildMonthlyBuckets(docs);
  const rows: Array<Array<unknown>> = [];

  rows.push(["VAT SUMMARY REPORT"]);
  rows.push(["Generated", new Date().toISOString()]);
  rows.push(["Currency", totals.currency]);
  rows.push([]);

  rows.push(["VAT INCOME (Sales Invoices)"]);
  rows.push(["Month", "Sales Total", "VAT Collected"]);
  for (const m of monthly) {
    if (m.salesAmount === 0 && m.salesVat === 0) continue;
    rows.push([m.monthLabel, m.salesAmount.toFixed(2), m.salesVat.toFixed(2)]);
  }
  rows.push(["TOTAL", totals.revenue.toFixed(2), totals.vatCollected.toFixed(2)]);
  rows.push([]);

  rows.push(["VAT EXPENSES (Expense Invoices + Receipts)"]);
  rows.push(["Month", "Expense Total", "VAT Paid"]);
  for (const m of monthly) {
    if (m.expenseAmount === 0 && m.expenseVat === 0) continue;
    rows.push([m.monthLabel, m.expenseAmount.toFixed(2), m.expenseVat.toFixed(2)]);
  }
  rows.push(["TOTAL", totals.expenses.toFixed(2), totals.vatPaid.toFixed(2)]);
  rows.push([]);

  rows.push(["FINAL VAT CALCULATION"]);
  rows.push(["VAT Collected", totals.vatCollected.toFixed(2)]);
  rows.push(["VAT Paid", totals.vatPaid.toFixed(2)]);
  rows.push(["TOTAL VAT PAYABLE", totals.vatPayable.toFixed(2)]);

  return rowsToCsv(rows);
}

export function downloadVatSummaryCsv(docs: ProcessedDocument[]) {
  const csv = buildVatSummaryCsv(docs);
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(csv, `vat-summary-${stamp}.csv`, "text/csv");
}

// ─── P&L Report (CSV) ───────────────────────────────────────────

export function buildPnlCsv(docs: ProcessedDocument[]): string {
  const totals = aggregateTotals(docs);
  const monthly = buildMonthlyBuckets(docs);
  const categories = buildCategoryBuckets(docs);
  const rows: Array<Array<unknown>> = [];

  rows.push(["PROFIT & LOSS STATEMENT"]);
  rows.push(["Generated", new Date().toISOString()]);
  rows.push(["Currency", totals.currency]);
  rows.push([]);

  rows.push(["Month", "Revenue", "COGS", "Gross Profit", "Operating Expenses", "Total Expenses", "Net Profit"]);
  for (const m of monthly) {
    const cogs = m.cogsAmount ?? 0;
    const grossProfit = m.grossProfit ?? (m.salesAmount - cogs);
    const opExp = m.operatingExpenses ?? (m.expenseAmount - cogs);
    rows.push([
      m.monthLabel,
      m.salesAmount.toFixed(2),
      cogs.toFixed(2),
      grossProfit.toFixed(2),
      opExp.toFixed(2),
      m.expenseAmount.toFixed(2),
      m.netProfit.toFixed(2),
    ]);
  }
  const totalCogs = totals.cogs ?? 0;
  const totalGrossProfit = totals.grossProfit ?? (totals.revenue - totalCogs);
  const totalOpExp = totals.operatingExpenses ?? (totals.expenses - totalCogs);
  rows.push([
    "TOTAL",
    totals.revenue.toFixed(2),
    totalCogs.toFixed(2),
    totalGrossProfit.toFixed(2),
    totalOpExp.toFixed(2),
    totals.expenses.toFixed(2),
    totals.netProfit.toFixed(2),
  ]);
  rows.push([]);

  rows.push(["EXPENSES BY CATEGORY"]);
  rows.push(["Group", "Category", "Amount", "VAT", "Documents"]);
  for (const c of categories) {
    rows.push([c.groupLabel, c.label, c.amount.toFixed(2), c.vat.toFixed(2), c.count]);
  }

  return rowsToCsv(rows);
}

export function downloadPnlCsv(docs: ProcessedDocument[]) {
  const csv = buildPnlCsv(docs);
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(csv, `profit-loss-${stamp}.csv`, "text/csv");
}

// ─── Accounting-ready ledger (CSV) ──────────────────────────────

export function buildLedgerCsv(docs: ProcessedDocument[]): string {
  const rows: Array<Array<unknown>> = [];
  rows.push([
    "Date",
    "Type",
    "Invoice #",
    "Counterparty",
    "TRN",
    "Currency",
    "Subtotal",
    "VAT %",
    "VAT Amount",
    "Grand Total",
    "Category Group",
    "Category",
    "Status",
    "File",
  ]);
  for (const d of docs) {
    const code = resolveDocTypeCode(d);
    const fin = deriveFinancialSummary(d);
    const categoryMeta = d.expenseCategory ? getCategoryMeta(d.expenseCategory) : null;
    rows.push([
      fin.invoiceDate || d.createdAt.slice(0, 10),
      code,
      fin.invoiceNumber || "",
      fin.counterparty || "",
      fin.trn || "",
      fin.currency,
      fin.subtotal.toFixed(2),
      fin.vatRate.toFixed(2),
      fin.vatAmount.toFixed(2),
      fin.grandTotal.toFixed(2),
      categoryMeta?.groupLabel || "",
      categoryMeta?.label || "",
      d.status,
      d.fileName,
    ]);
  }
  return rowsToCsv(rows);
}

export function downloadLedgerCsv(docs: ProcessedDocument[]) {
  const csv = buildLedgerCsv(docs);
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(csv, `ledger-${stamp}.csv`, "text/csv");
}

// ─── Excel (xlsx via ExcelJS) ───────────────────────────────────

export async function downloadVatSummaryXlsx(docs: ProcessedDocument[]) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const totals = aggregateTotals(docs);
  const monthly = buildMonthlyBuckets(docs);
  const currencyFormat = getCurrencyExcelFormat(totals.currency);

  const headerStyle = {
    font: { bold: true, color: { argb: "FFFFFFFF" } },
    fill: {
      type: "pattern" as const,
      pattern: "solid" as const,
      fgColor: { argb: "FF1E3A8A" },
    },
    alignment: { horizontal: "center" as const },
  };

  // Summary sheet
  const s = wb.addWorksheet("VAT Summary");
  s.columns = [
    { header: "", width: 28 },
    { header: "", width: 18 },
    { header: "", width: 18 },
  ];
  s.addRow(["VAT SUMMARY REPORT"]);
  s.getRow(1).font = { bold: true, size: 14 };
  s.mergeCells("A1:C1");
  s.addRow(["Currency", totals.currency]);
  s.addRow(["Generated", new Date().toLocaleString("en-GB")]);
  s.addRow([]);

  s.addRow(["VAT INCOME — Sales Invoices"]).font = { bold: true };
  const h1 = s.addRow(["Month", "Sales Total", "VAT Collected"]);
  h1.eachCell((c) => Object.assign(c, headerStyle));
  for (const m of monthly) {
    if (m.salesAmount || m.salesVat) s.addRow([m.monthLabel, m.salesAmount, m.salesVat]);
  }
  const tIncome = s.addRow(["TOTAL", totals.revenue, totals.vatCollected]);
  tIncome.font = { bold: true };
  s.addRow([]);

  s.addRow(["VAT EXPENSES — Expense Invoices & Receipts"]).font = { bold: true };
  const h2 = s.addRow(["Month", "Expense Total", "VAT Paid"]);
  h2.eachCell((c) => Object.assign(c, headerStyle));
  for (const m of monthly) {
    if (m.expenseAmount || m.expenseVat) s.addRow([m.monthLabel, m.expenseAmount, m.expenseVat]);
  }
  const tExp = s.addRow(["TOTAL", totals.expenses, totals.vatPaid]);
  tExp.font = { bold: true };
  s.addRow([]);

  s.addRow(["FINAL VAT CALCULATION"]).font = { bold: true };
  s.addRow(["VAT Collected", totals.vatCollected]);
  s.addRow(["VAT Paid", totals.vatPaid]);
  const payable = s.addRow(["TOTAL VAT PAYABLE", totals.vatPayable]);
  payable.font = { bold: true, color: { argb: "FFFFFFFF" } };
  payable.eachCell((c) => {
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: totals.vatPayable >= 0 ? "FF059669" : "FFDC2626" },
    };
  });

  // Format currency columns
  s.getColumn(2).numFmt = currencyFormat;
  s.getColumn(3).numFmt = currencyFormat;

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(blob, `vat-summary-${stamp}.xlsx`, "application/vnd.ms-excel");
}

export async function downloadPnlXlsx(docs: ProcessedDocument[]) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const totals = aggregateTotals(docs);
  const monthly = buildMonthlyBuckets(docs);
  const categories = buildCategoryBuckets(docs);
  const currencyFormat = getCurrencyExcelFormat(totals.currency);

  const s = wb.addWorksheet("Profit & Loss");
  s.columns = [
    { header: "", width: 20 },
    { header: "", width: 18 },
    { header: "", width: 18 },
    { header: "", width: 18 },
    { header: "", width: 18 },
    { header: "", width: 18 },
    { header: "", width: 18 },
  ];
  s.addRow(["PROFIT & LOSS STATEMENT"]).font = { bold: true, size: 14 };
  s.mergeCells("A1:G1");
  s.addRow(["Currency", totals.currency]);
  s.addRow([]);

  const h = s.addRow(["Month", "Revenue", "COGS", "Gross Profit", "Operating Expenses", "Total Expenses", "Net Profit"]);
  h.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E3A8A" },
    };
  });
  for (const m of monthly) {
    const cogs = m.cogsAmount ?? 0;
    const grossProfit = m.grossProfit ?? (m.salesAmount - cogs);
    const opExp = m.operatingExpenses ?? (m.expenseAmount - cogs);
    s.addRow([m.monthLabel, m.salesAmount, cogs, grossProfit, opExp, m.expenseAmount, m.netProfit]);
  }
  const totalCogs = totals.cogs ?? 0;
  const totalGrossProfit = totals.grossProfit ?? (totals.revenue - totalCogs);
  const totalOpExp = totals.operatingExpenses ?? (totals.expenses - totalCogs);
  const tr = s.addRow(["TOTAL", totals.revenue, totalCogs, totalGrossProfit, totalOpExp, totals.expenses, totals.netProfit]);
  tr.font = { bold: true };
  s.addRow([]);

  s.addRow(["EXPENSES BY CATEGORY"]).font = { bold: true };
  const hc = s.addRow(["Group", "Category", "Amount", "VAT", "Documents"]);
  hc.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
  });
  for (const c of categories) {
    s.addRow([c.groupLabel, c.label, c.amount, c.vat, c.count]);
  }

  ["B", "C", "D", "E", "F", "G"].forEach((col) => {
    s.getColumn(col).numFmt = currencyFormat;
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(blob, `profit-loss-${stamp}.xlsx`, "application/vnd.ms-excel");
}

// ─── PDF (print-window technique) ───────────────────────────────

/**
 * Lightweight PDF export — opens a print-ready window the user can save as
 * PDF via the browser. Avoids pulling in a heavy jsPDF dependency.
 */
export function printVatSummary(docs: ProcessedDocument[]) {
  const totals = aggregateTotals(docs);
  const monthly = buildMonthlyBuckets(docs);
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) return;

  const incomeRows = monthly
    .filter((m) => m.salesAmount || m.salesVat)
    .map(
      (m) =>
        `<tr><td>${m.monthLabel}</td><td class="num">${formatMoney(m.salesAmount, totals.currency)}</td><td class="num">${formatMoney(m.salesVat, totals.currency)}</td></tr>`
    )
    .join("");
  const expenseRows = monthly
    .filter((m) => m.expenseAmount || m.expenseVat)
    .map(
      (m) =>
        `<tr><td>${m.monthLabel}</td><td class="num">${formatMoney(m.expenseAmount, totals.currency)}</td><td class="num">${formatMoney(m.expenseVat, totals.currency)}</td></tr>`
    )
    .join("");

  win.document.write(`<!doctype html><html><head><title>VAT Summary</title>
<style>
  body { font-family: -apple-system, system-ui, sans-serif; padding: 32px; color: #0f172a; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 14px; margin: 24px 0 8px; color: #334155; text-transform: uppercase; letter-spacing: 0.06em; }
  .meta { color: #64748b; font-size: 12px; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; text-align: left; }
  th { background: #f1f5f9; font-weight: 600; text-transform: uppercase; font-size: 10px; letter-spacing: 0.05em; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .total td { font-weight: 700; background: #f8fafc; }
  .payable { margin-top: 24px; padding: 16px; border-radius: 8px; background: ${totals.vatPayable >= 0 ? "#dcfce7" : "#fee2e2"}; }
  .payable .row { display: flex; justify-content: space-between; font-size: 14px; padding: 4px 0; }
  .payable .total { font-size: 18px; font-weight: 700; border-top: 1px solid rgba(0,0,0,0.1); margin-top: 8px; padding-top: 12px; }
</style></head><body>
<h1>VAT Summary Report</h1>
<div class="meta">Generated ${new Date().toLocaleString("en-GB")} · Currency ${totals.currency}</div>

<h2>VAT Income — Sales Invoices</h2>
<table><thead><tr><th>Month</th><th class="num">Sales Total</th><th class="num">VAT Collected</th></tr></thead>
<tbody>${incomeRows || '<tr><td colspan="3" style="color:#94a3b8">No sales invoices.</td></tr>'}
<tr class="total"><td>Total</td><td class="num">${formatMoney(totals.revenue, totals.currency)}</td><td class="num">${formatMoney(totals.vatCollected, totals.currency)}</td></tr>
</tbody></table>

<h2>VAT Expenses — Expense Invoices &amp; Receipts</h2>
<table><thead><tr><th>Month</th><th class="num">Expense Total</th><th class="num">VAT Paid</th></tr></thead>
<tbody>${expenseRows || '<tr><td colspan="3" style="color:#94a3b8">No expense invoices.</td></tr>'}
<tr class="total"><td>Total</td><td class="num">${formatMoney(totals.expenses, totals.currency)}</td><td class="num">${formatMoney(totals.vatPaid, totals.currency)}</td></tr>
</tbody></table>

<div class="payable">
  <div class="row"><span>VAT Collected</span><span>${formatMoney(totals.vatCollected, totals.currency)}</span></div>
  <div class="row"><span>VAT Paid</span><span>${formatMoney(totals.vatPaid, totals.currency)}</span></div>
  <div class="row total"><span>Total VAT Payable</span><span>${formatMoney(totals.vatPayable, totals.currency)}</span></div>
</div>
</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

// ─── Document scoped exports ───────────────────────────────────

export type DocumentExportFormat = "xlsx" | "csv" | "pdf";

export interface DocumentExportResult {
  filename: string;
  count: number;
}

function getCompanyName(doc: ProcessedDocument): string {
  return doc.companyName || doc.companyId || "";
}

function getCreatedBy(doc: ProcessedDocument): string {
  return doc.createdByName || doc.createdBy || "";
}

/** R5-04: an excluded record must not look like one the reports count. */
function countedInReports(doc: ProcessedDocument): string {
  if (!doc.reportStatus) return "";
  return doc.reportStatus.counted ? "Yes" : "No";
}

function buildDocumentExportRows(docs: ProcessedDocument[]): Array<Array<unknown>> {
  const rows: Array<Array<unknown>> = [
    [
      "Batch ID",
      "Upload Date",
      "Document Date",
      "Company",
      "Created By",
      "Document Type",
      "Status",
      "Counted in Reports",
      "Report Note",
      "Expense Category Group",
      "Expense Category",
      "Supplier / Customer",
      "Invoice #",
      "Currency",
      "Subtotal",
      "VAT Amount",
      "Grand Total",
      "File Name",
    ],
  ];

  for (const doc of docs) {
    const isFailed = doc.status === "error" || (doc as any).status === "failed";
    const hasExtraction = Boolean(
      doc.financial != null ||
      (doc.fields && doc.fields.length > 0)
    );
    const fin = deriveFinancialSummary(doc);
    const code = resolveDocTypeCode(doc);
    const categoryMeta = doc.expenseCategory ? getCategoryMeta(doc.expenseCategory) : null;
    const explicitCurrency = detectDocumentCurrencyExplicit(doc);

    // O-03: Document Date must NOT fall back to createdAt/upload date if unextracted
    const documentDate = fin.invoiceDate ? fin.invoiceDate.slice(0, 10) : "";

    // O-03: Preserve detected raw currency, or omit on failed/unextracted documents rather than assuming AED
    const currencyDisplay = explicitCurrency || (isFailed || !hasExtraction ? "" : fin.currency);

    // O-03: Omit amounts on failed/unextracted documents rather than emitting 0 / 0.00
    const hasAmounts = !isFailed && hasExtraction && (
      fin.grandTotal !== 0 || fin.subtotal !== 0 || fin.vatAmount !== 0 || doc.financial != null
    );
    const subtotalDisplay = hasAmounts ? Number(fin.subtotal || 0) : "";
    const vatDisplay = hasAmounts ? Number(fin.vatAmount || 0) : "";
    const totalDisplay = hasAmounts ? Number(fin.grandTotal || 0) : "";

    rows.push([
      getDocumentBatchLabel(doc),
      (doc.batchUploadedAt || doc.createdAt || "").slice(0, 10),
      documentDate,
      getCompanyName(doc),
      getCreatedBy(doc),
      getDocTypeMeta(code).label,
      doc.status,
      countedInReports(doc),
      doc.reportStatus?.reason || "",
      categoryMeta?.groupLabel || "",
      categoryMeta?.label || "",
      fin.counterparty || "",
      fin.invoiceNumber || "",
      currencyDisplay,
      subtotalDisplay,
      vatDisplay,
      totalDisplay,
      doc.fileName,
    ]);
  }

  return rows;
}

export function buildDocumentsCsv(docs: ProcessedDocument[]): string {
  return rowsToCsv(buildDocumentExportRows(docs));
}

export function downloadDocumentsCsv(
  docs: ProcessedDocument[],
  filenameStem = "documents"
): DocumentExportResult {
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `${safeFilename(filenameStem)}-${stamp}.csv`;
  downloadBlob(buildDocumentsCsv(docs), filename, "text/csv");
  return { filename, count: docs.length };
}

export async function downloadDocumentsXlsx(
  docs: ProcessedDocument[],
  filenameStem = "documents"
): Promise<DocumentExportResult> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const s = wb.addWorksheet("Documents");
  const rows = buildDocumentExportRows(docs);

  s.columns = [
    { header: "Batch ID", width: 16 },
    { header: "Upload Date", width: 14 },
    { header: "Document Date", width: 14 },
    { header: "Company", width: 22 },
    { header: "Created By", width: 18 },
    { header: "Document Type", width: 20 },
    { header: "Status", width: 14 },
    { header: "Counted in Reports", width: 18 },
    { header: "Report Note", width: 48 },
    { header: "Expense Category Group", width: 24 },
    { header: "Expense Category", width: 24 },
    { header: "Supplier / Customer", width: 28 },
    { header: "Invoice #", width: 18 },
    { header: "Currency", width: 10 },
    { header: "Subtotal", width: 14 },
    { header: "VAT Amount", width: 14 },
    { header: "Grand Total", width: 14 },
    { header: "File Name", width: 36 },
  ];

  rows.slice(1).forEach((row) => {
    const added = s.addRow(row);
    const currency = String(row[13] || "AED");
    [15, 16, 17].forEach((cellNumber) => {
      const cell = added.getCell(cellNumber);
      if (typeof cell.value === "number") {
        cell.numFmt = getCurrencyExcelFormat(currency);
      }
    });
  });
  s.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  s.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E3A8A" },
  };
  s.getRow(1).alignment = { vertical: "middle" };
  s.autoFilter = {
    from: "A1",
    to: `R${Math.max(rows.length, 1)}`,
  };

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `${safeFilename(filenameStem)}-${stamp}.xlsx`;
  downloadBlob(blob, filename, "application/vnd.ms-excel");
  return { filename, count: docs.length };
}

export function printDocumentsPdf(
  docs: ProcessedDocument[],
  filenameStem = "documents"
): DocumentExportResult {
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `${safeFilename(filenameStem)}-${stamp}.pdf`;
  const win = window.open("", "_blank", "width=1100,height=760");
  if (!win) return { filename, count: docs.length };

  const rows = docs
    .map((doc) => {
      const isFailed = doc.status === "error" || (doc as any).status === "failed";
      const hasExtraction = Boolean(
        doc.financial != null ||
        (doc.fields && doc.fields.length > 0)
      );
      const fin = deriveFinancialSummary(doc);
      const code = resolveDocTypeCode(doc);
      const categoryMeta = doc.expenseCategory ? getCategoryMeta(doc.expenseCategory) : null;
      const explicitCurrency = detectDocumentCurrencyExplicit(doc);
      const currencyDisplay = explicitCurrency || (isFailed || !hasExtraction ? "" : fin.currency);
      const hasAmounts = !isFailed && hasExtraction && (
        fin.grandTotal !== 0 || fin.subtotal !== 0 || fin.vatAmount !== 0 || doc.financial != null
      );
      const amountDisplay = isFailed || !hasAmounts
        ? "—"
        : formatMoney(fin.grandTotal || 0, currencyDisplay || "AED");

      return `<tr>
        <td>${escapeHtml(getDocumentBatchLabel(doc))}</td>
        <td>${escapeHtml((doc.batchUploadedAt || doc.createdAt || "").slice(0, 10))}</td>
        <td>${escapeHtml(getDocTypeMeta(code).label)}</td>
        <td>${escapeHtml(categoryMeta?.groupLabel || "")}</td>
        <td>${escapeHtml(categoryMeta?.label || "")}</td>
        <td>${escapeHtml(fin.counterparty || "")}</td>
        <td>${escapeHtml(fin.invoiceNumber || "")}</td>
        <td class="num">${escapeHtml(amountDisplay)}</td>
        <td>${escapeHtml(doc.status)}</td>
        <td>${escapeHtml([countedInReports(doc), doc.reportStatus?.reason].filter(Boolean).join(": "))}</td>
        <td>${escapeHtml(doc.fileName)}</td>
      </tr>`;
    })
    .join("");

  win.document.write(`<!doctype html><html><head><title>${escapeHtml(filename)}</title>
<style>
  body { font-family: -apple-system, system-ui, sans-serif; padding: 28px; color: #0f172a; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .meta { color: #64748b; font-size: 12px; margin-bottom: 18px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border-bottom: 1px solid #e2e8f0; padding: 7px 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-weight: 700; text-transform: uppercase; font-size: 9px; letter-spacing: 0.05em; }
  .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
</style></head><body>
<h1>Document Export</h1>
<div class="meta">Generated ${escapeHtml(new Date().toLocaleString("en-GB"))} - ${docs.length} document${docs.length === 1 ? "" : "s"}</div>
<table>
  <thead><tr><th>Batch ID</th><th>Upload Date</th><th>Type</th><th>Category Group</th><th>Category</th><th>Supplier / Customer</th><th>Invoice #</th><th class="num">Amount</th><th>Status</th><th>Counted in reports</th><th>File</th></tr></thead>
  <tbody>${rows || '<tr><td colspan="11" style="color:#94a3b8">No documents in this export scope.</td></tr>'}</tbody>
</table>
</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
  return { filename, count: docs.length };
}

export async function exportDocuments(
  docs: ProcessedDocument[],
  format: DocumentExportFormat,
  filenameStem = "documents"
): Promise<DocumentExportResult> {
  if (format === "xlsx") return downloadDocumentsXlsx(docs, filenameStem);
  if (format === "pdf") return printDocumentsPdf(docs, filenameStem);
  return downloadDocumentsCsv(docs, filenameStem);
}

export type { FinancialTotals, MonthlyBucket, CategoryBucket };
