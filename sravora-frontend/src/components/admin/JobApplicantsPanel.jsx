import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { apiRequest } from "../../services/apiClient.js";
import ExportPanel, { jobApplicantExportConfig } from "./ExportPanel.jsx";

const PAGE_SIZE = 20;

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

/**
 * Admin → Job Applicants. Lists career applications through the existing
 * GET /api/careers endpoint (unchanged) and hosts the Excel export.
 */
export default function JobApplicantsPanel() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [role, setRole] = useState("");
  const [options, setOptions] = useState({ positions: [], statuses: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const p = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (search.trim()) p.set("search", search.trim());
      if (status) p.set("status", status);
      if (role) p.set("role", role);
      const res = await apiRequest(`/careers?${p.toString()}`);
      setRows(res.data?.applications || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.userMessage || "Failed to load job applicants.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, role]);

  useEffect(() => {
    load();
  }, [load]);

  const applyFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <ExportPanel {...jobApplicantExportConfig} onOptions={setOptions} />

      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={search}
          onChange={applyFilter(setSearch)}
          placeholder="Search name, email, ID or position…"
          className="min-w-[14rem] max-w-sm flex-1 portal-input px-3.5 py-2 text-sm"
          aria-label="Search job applicants"
        />
        <select
          value={role}
          onChange={applyFilter(setRole)}
          className="portal-input px-3 py-2 text-sm"
          aria-label="Filter by position"
        >
          <option value="">All positions</option>
          {options.positions.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={applyFilter(setStatus)}
          className="portal-input px-3 py-2 text-sm"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {options.statuses.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {loading ? (
        <p className="flex items-center gap-2 py-6 text-sm text-white/65">
          <Loader2
            className="h-4 w-4 animate-spin text-cyan"
            aria-hidden="true"
          />
          Loading applicants…
        </p>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((a) => (
              <div key={a._id} className="portal-card p-5">
                <p className="font-mono text-xs font-bold text-cyan">
                  {a.applicationRefId} · {a.status}
                </p>
                <h3 className="mt-1 font-bold text-white">{a.applicantName}</h3>
                <p className="break-all text-xs text-white/60">
                  {a.email}
                  {a.phone ? ` · ${a.phone}` : ""}
                </p>
                <p className="mt-1 text-xs text-white/50">
                  {a.role} · Applied {fmtDate(a.createdAt)}
                </p>
              </div>
            ))}
            {rows.length === 0 && !error && (
              <p className="text-sm text-white/55">No job applicants found.</p>
            )}
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 text-xs text-white/65">
              <span>
                Page {meta.page} of {meta.totalPages} · {meta.total} applicants
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-white/15 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
