"use client";

/**
 * R5-01: documents uploaded before a company had to be chosen belong to no
 * company, so no company's report counts them. This says how many there are
 * and links the ticked ones to the company the user names. It never guesses.
 */

import { useEffect, useState } from "react";
import { Building2, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { apiFetch, apiUrl } from "@/lib/api";

type Company = { _id: string; name: string };

export default function UnlinkedDocuments({
  count,
  showing,
  selectedIds,
  onShow,
  onLinked,
}: {
  count: number;
  showing: boolean;
  selectedIds: string[];
  onShow: () => void;
  onLinked: () => void;
}) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!showing) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(apiUrl("/api/company/switch"), { credentials: "include" });
        const data = res.ok ? await res.json() : null;
        if (!cancelled) setCompanies(data?.companies ?? []);
      } catch { /* the list stays empty and nothing can be linked */ }
    })();
    return () => { cancelled = true; };
  }, [showing]);

  const link = async () => {
    setSaving(true);
    try {
      const res = await apiFetch(apiUrl("/api/documents/link-company"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ companyId, documentIds: selectedIds }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const name = companies.find((company) => company._id === companyId)?.name ?? "the company";
        toast.success(`${data.linked} document${data.linked === 1 ? "" : "s"} linked to ${name}`);
        onLinked();
      } else {
        toast.error(data.error || "The documents could not be linked. Please try again.");
      }
    } catch {
      toast.error("The documents could not be linked. Please try again.");
    }
    setSaving(false);
  };

  return (
    <section
      aria-label="Documents not linked to a company"
      className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
        <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">
            {count === 0
              ? "Every document is linked to a company."
              : `${count} document${count === 1 ? " is" : "s are"} not linked to a company`}
          </p>
          {count > 0 && (
            <p className="text-amber-800">
              {showing
                ? "Tick the documents that belong together, then choose their company."
                : "Company reports leave them out until you choose a company for them."}
            </p>
          )}
        </div>
      </div>
      {!showing ? (
        <button
          onClick={onShow}
          className="rounded-xl border border-amber-300 bg-white px-4 py-2 font-semibold hover:bg-amber-100"
        >
          Show them
        </button>
      ) : (
        count > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Company to link to"
              value={companyId}
              onChange={(event) => setCompanyId(event.target.value)}
              className="max-w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-slate-800"
            >
              <option value="">Choose a company</option>
              {companies.map((company) => (
                <option key={company._id} value={company._id}>{company.name}</option>
              ))}
            </select>
            <button
              onClick={() => void link()}
              disabled={saving || !companyId || selectedIds.length === 0}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Link {selectedIds.length || ""} selected
            </button>
          </div>
        )
      )}
    </section>
  );
}
