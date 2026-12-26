import type { ProcessedDocument } from "./types";
import { formatShortDate } from "./dates";
import { apiFetch, apiUrl } from "./api";

/**
 * Batches are read from the documents themselves. The browser used to keep its
 * own copy, which outlived the session on shared computers (R3-07).
 */
export interface UploadBatchRecord {
  id: string;
  number?: number;
  label: string;
  uploadedAt: string;
  documentCount: number;
  documentIds: string[];
  fileNames: string[];
  createdBy?: string;
  status: "processing" | "complete" | "partial";
}

export interface BatchSummary {
  id: string;
  number?: number;
  label: string;
  uploadedAt: string;
  documentCount: number;
  documentIds: string[];
  fileNames: string[];
  createdBy?: string;
  status?: UploadBatchRecord["status"];
}

function padBatchNumber(value: number): string {
  return String(value).padStart(3, "0");
}

export function formatBatchLabel(value: number): string {
  return `Batch #${padBatchNumber(value)}`;
}

export function batchFileReference(batch: Pick<BatchSummary, "id" | "number" | "label"> | undefined): string {
  if (!batch) return "batch";
  if (typeof batch.number === "number") return `batch-${padBatchNumber(batch.number)}`;
  const labelNumber = batch.label.match(/\d+/)?.[0];
  if (labelNumber) return `batch-${padBatchNumber(Number(labelNumber))}`;
  return batch.id.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "batch";
}

export function batchDateLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return formatShortDate(date);
}

export function batchSummaryLine(batch: Pick<BatchSummary, "label" | "documentCount" | "uploadedAt">): string {
  return `${batch.label} - ${batch.documentCount} document${batch.documentCount === 1 ? "" : "s"} uploaded on ${batchDateLabel(batch.uploadedAt)}`;
}

/**
 * Used only if the server could not number the batch. It has no number, so it
 * cannot clash with a real one, and it lives only as long as the page.
 */
function unnumberedBatch(fileNames: string[], createdBy?: string): UploadBatchRecord {
  const uploadedAt = new Date().toISOString();
  return {
    id: `batch-${crypto.randomUUID()}`,
    label: `Upload ${batchDateLabel(uploadedAt)}`,
    uploadedAt,
    documentCount: fileNames.length,
    documentIds: [],
    fileNames,
    createdBy,
    status: "processing",
  };
}

export async function createUploadBatchFromApi(
  endpoint: string,
  fileNames: string[],
  createdBy?: string
): Promise<UploadBatchRecord> {
  try {
    const res = await apiFetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ documentCount: fileNames.length, fileNames }),
    });
    if (res.ok) {
      const data = await res.json();
      const batch = data.batch as Partial<UploadBatchRecord> | undefined;
      if (batch?.id && batch.label && batch.uploadedAt) {
        const record: UploadBatchRecord = {
          id: batch.id,
          number: Number(batch.number) || 0,
          label: batch.label,
          uploadedAt: batch.uploadedAt,
          documentCount: Number(batch.documentCount) || fileNames.length,
          documentIds: Array.isArray(batch.documentIds) ? batch.documentIds : [],
          fileNames: Array.isArray(batch.fileNames) ? batch.fileNames : fileNames,
          createdBy: batch.createdBy || createdBy,
          status: batch.status || "processing",
        };
        return record;
      }
    }
  } catch {
    /* fall through to an unnumbered batch */
  }
  return unnumberedBatch(fileNames, createdBy);
}

export function getDocumentBatchId(doc: ProcessedDocument): string {
  return doc.batchId || "";
}

export function getDocumentBatchLabel(doc: ProcessedDocument): string {
  if (doc.batchLabel) return doc.batchLabel;
  if (typeof doc.batchNumber === "number") return formatBatchLabel(doc.batchNumber);
  return doc.batchId || "Unbatched";
}

/** Every batch of the selected company, newest first. Null if it could not be read. */
export async function fetchBatchSummaries(): Promise<BatchSummary[] | null> {
  try {
    const res = await apiFetch(apiUrl("/api/batches"), { credentials: "include" });
    return res.ok ? ((await res.json()).batches ?? []) : null;
  } catch {
    return null;
  }
}
