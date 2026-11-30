import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { apiRequest, apiFetchBlob } from "../../services/apiClient.js";

/** ASCII-only file-name fragment (mirrors the backend's fileSafe). */
export function fileSafe(text, fallback = "All") {
  const cleaned = String(text || "")
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return cleaned || fallback;
}

const controlCls =
  "mt-1 w-full rounded-xl border border-white/15 bg-[#05070C] px-3 py-2 text-sm text-white outline-none focus:border-electric";

/**
 * One filter bar that drives BOTH
 *   - the list shown on screen (the dashboard re-fetches when `values` change), and
 *   - the Excel export (same filters are sent to the export endpoint),
 * so what you see is exactly what you download.
 *
 * Props
 *   config   – one of the *ListConfig objects below
 *   values   – current filters, e.g. { status, college, from, to, search, page }
 *   onChange – (nextValues) => void   (page is reset to 1 on every filter change)
 *   meta     – pagination meta from the list API ({ page, limit, total, totalPages })
 *   loading  – true while the list is being fetched
 */
export default function ListFilterBar({
  config,
  values,
  onChange,
  meta,
  loading = false,
}) {
  const [options, setOptions] = useState({});
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [open, setOpen] = useState(true);
  const [searchText, setSearchText] = useState(values.search || "");
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const valuesRef = useRef(values);
  valuesRef.current = values;

  // ---- dropdown data (programmes, colleges, statuses …) --------------------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiRequest(config.optionsPath);
        if (!cancelled) setOptions(res.data || {});
      } catch {
        /* filters still work for free-text / dates */
      } finally {
        if (!cancelled) setOptionsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [config.optionsPath]);

  // ---- debounced search ----------------------------------------------------
  useEffect(() => {
    const t = setTimeout(() => {
      const current = valuesRef.current;
      if ((current.search || "") !== searchText.trim()) {
        onChange({ ...current, search: searchText.trim(), page: 1 });
      }
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // keep the input in sync when filters are reset from outside
  useEffect(() => {
    setSearchText(values.search || "");
  }, [values.search]);

  const setValue = (key, value) => {
    setError("");
    setSuccess("");
    onChange({ ...values, [key]: value, page: 1 });
  };

  const fieldOptions = useCallback(
    (field) => field.getOptions?.(options) || [],
    [options],
  );

  // ---- active filters as removable chips ------------------------------------
  const chips = useMemo(() => {
    const list = [];
    for (const field of config.fields) {
      const v = values[field.key];
      if (!v) continue;
      const label =
        field.type === "date"
          ? v
          : fieldOptions(field).find((o) => o.value === v)?.label || v;
      list.push({ key: field.key, name: field.label, label });
    }
    if (values.search) {
      list.push({ key: "search", name: "Search", label: values.search });
    }
    return list;
  }, [config.fields, values, fieldOptions]);

  const reset = () => {
    setError("");
    setSuccess("");
    setSearchText("");
    onChange({ page: 1 });
  };

  // ---- export (uses exactly the filters above) ------------------------------
  const handleExport = async () => {
    setError("");
    setSuccess("");
    if (values.from && values.to && values.from > values.to) {
      setError("The end date cannot be before the start date.");
      return;
    }
    const params = new URLSearchParams();
    Object.entries(values).forEach(([k, v]) => {
      if (k !== "page" && v) params.set(k, v);
    });
    const qs = params.toString();

    setExporting(true);
    try {
      const blob = await apiFetchBlob(
        `${config.exportPath}${qs ? `?${qs}` : ""}`,
      );
      const name = config.fileName(values, options);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setSuccess(`Downloaded ${name}`);
    } catch (err) {
      setError(
        err.userMessage ||
          "The export could not be completed. Please try again.",
      );
    } finally {
      setExporting(false);
    }
  };

  const total = meta?.total ?? 0;
  const from =
    total === 0 ? 0 : ((meta?.page || 1) - 1) * (meta?.limit || 20) + 1;
  const to = Math.min(total, (meta?.page || 1) * (meta?.limit || 20));

  return (
    <section
      className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-4 sm:p-5"
      aria-label={`${config.noun} filters`}
    >
      {/* Row 1: search · filter toggle · export */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[14rem] flex-1">
          <span className="sr-only">Search {config.noun}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={config.searchPlaceholder}
            className="w-full rounded-xl border border-white/15 bg-[#05070C] py-2 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-electric"
          />
        </label>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/5"
        >
          <SlidersHorizontal className="h-4 w-4 text-cyan" aria-hidden="true" />
          Filters
          {chips.length > 0 && (
            <span className="rounded-full bg-electric px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
              {chips.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleExport}
          disabled={exporting || optionsLoading}
          className="inline-flex items-center gap-2 rounded-xl bg-electric px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          {exporting ? "Preparing…" : config.exportLabel}
        </button>
      </div>

      {/* Row 2: filter fields */}
      {open && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {config.fields.map((f) => (
            <label
              key={f.key}
              className="block text-[11px] font-semibold uppercase tracking-wider text-white/50"
            >
              {f.label}
              {f.type === "date" ? (
                <input
                  type="date"
                  value={values[f.key] || ""}
                  onChange={(e) => setValue(f.key, e.target.value)}
                  className={`${controlCls} normal-case tracking-normal`}
                />
              ) : (
                <select
                  value={values[f.key] || ""}
                  onChange={(e) => setValue(f.key, e.target.value)}
                  className={`${controlCls} normal-case tracking-normal`}
                >
                  <option value="">{f.allLabel || "All"}</option>
                  {fieldOptions(f).map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              )}
            </label>
          ))}
        </div>
      )}

      {/* Row 3: active filter chips + result summary */}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => {
              if (c.key === "search") setSearchText("");
              setValue(c.key, "");
            }}
            className="inline-flex items-center gap-1 rounded-full border border-cyan/30 bg-cyan/10 px-2.5 py-1 font-semibold text-cyan hover:bg-cyan/20"
            title={`Remove ${c.name} filter`}
          >
            <span className="text-cyan/70">{c.name}:</span> {c.label}
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        ))}
        {chips.length > 0 && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 font-semibold text-white/60 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Clear all
          </button>
        )}
        <span
          className="ml-auto flex items-center gap-2 text-white/55"
          aria-live="polite"
        >
          {loading && (
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-cyan"
              aria-hidden="true"
            />
          )}
          {total > 0
            ? `Showing ${from}–${to} of ${total} ${config.noun}`
            : loading
              ? "Loading…"
              : `0 ${config.noun}`}
        </span>
      </div>

      <p className="mt-1 text-[11px] text-white/40">
        The export uses the same filters you see here.
      </p>

      <div aria-live="polite">
        {error && (
          <p className="mt-3 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
        {success && (
          <p className="mt-3 flex items-center gap-2 rounded-xl border border-cyan/40 bg-cyan/10 px-3 py-2 text-xs font-semibold text-cyan">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {success}
          </p>
        )}
      </div>
    </section>
  );
}

/** Previous / Next controls for the list below the bar. */
export function ListPager({ meta, values, onChange }) {
  if (!meta || meta.totalPages <= 1) return null;
  const go = (page) => onChange({ ...values, page });
  const btn =
    "inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <nav
      className="flex items-center justify-between gap-3 pt-2"
      aria-label="Pagination"
    >
      <span className="text-xs text-white/55">
        Page {meta.page} of {meta.totalPages}
      </span>
      <span className="flex gap-2">
        <button
          type="button"
          className={btn}
          disabled={meta.page <= 1}
          onClick={() => go(meta.page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous
        </button>
        <button
          type="button"
          className={btn}
          disabled={meta.page >= meta.totalPages}
          onClick={() => go(meta.page + 1)}
        >
          Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </span>
    </nav>
  );
}

/* ------------------------------------------------------------------ configs */

const mapLabel = (items, v = "_id", l = "title") =>
  (items || []).map((i) => ({ value: i[v], label: i[l] }));
const plain = (items) => (items || []).map((x) => ({ value: x, label: x }));

export const studentListConfig = {
  noun: "students",
  searchPlaceholder: "Search by name, email, student ID or college…",
  exportLabel: "Export to Excel",
  optionsPath: "/exports/students/options",
  exportPath: "/exports/students",
  fields: [
    {
      key: "internship",
      label: "Internship",
      allLabel: "All internships",
      getOptions: (o) => mapLabel(o.internships),
    },
    {
      key: "status",
      label: "Status",
      allLabel: "All statuses",
      getOptions: (o) => o.statuses || [],
    },
    {
      key: "college",
      label: "College",
      allLabel: "All colleges",
      getOptions: (o) => plain(o.colleges),
    },
    { key: "from", label: "Enrolled from", type: "date" },
    { key: "to", label: "Enrolled until", type: "date" },
  ],
  fileName: (values, options) => {
    const internship = (options.internships || []).find(
      (i) => i._id === values.internship,
    );
    return `SRAVORA_Internship_Students_${internship ? fileSafe(internship.title, "Internship") : "All_Internships"}_${new Date().getFullYear()}.xlsx`;
  },
};

export const internshipApplicationListConfig = {
  noun: "applications",
  searchPlaceholder: "Search by name, email, application ID or college…",
  exportLabel: "Export to Excel",
  optionsPath: "/exports/internship-applications/options",
  exportPath: "/exports/internship-applications",
  fields: [
    {
      key: "internship",
      label: "Programme",
      allLabel: "All programmes",
      getOptions: (o) => mapLabel(o.internships),
    },
    {
      key: "domain",
      label: "Domain",
      allLabel: "All domains",
      getOptions: (o) => plain(o.domains),
    },
    {
      key: "status",
      label: "Application status",
      allLabel: "All statuses",
      getOptions: (o) => plain(o.statuses),
    },
    {
      key: "paymentStatus",
      label: "Payment",
      allLabel: "All payment statuses",
      getOptions: (o) => o.paymentStatuses || [],
    },
    {
      key: "college",
      label: "College",
      allLabel: "All colleges",
      getOptions: (o) => plain(o.colleges),
    },
    { key: "from", label: "Applied from", type: "date" },
    { key: "to", label: "Applied until", type: "date" },
  ],
  fileName: (values, options) => {
    const internship = (options.internships || []).find(
      (i) => i._id === values.internship,
    );
    const part = internship
      ? fileSafe(internship.title, "Internship")
      : values.domain
        ? fileSafe(values.domain)
        : "All_Internships";
    return `SRAVORA_Internship_Applications_${part}_${new Date().getFullYear()}.xlsx`;
  },
};

export const careerListConfig = {
  noun: "applicants",
  searchPlaceholder: "Search by name, email, applicant ID or position…",
  exportLabel: "Export Applicants to Excel",
  optionsPath: "/exports/job-applicants/options",
  exportPath: "/exports/job-applicants",
  fields: [
    {
      key: "position",
      label: "Job position",
      allLabel: "All positions",
      getOptions: (o) => plain(o.positions),
    },
    {
      key: "status",
      label: "Application status",
      allLabel: "All statuses",
      getOptions: (o) => plain(o.statuses),
    },
    { key: "from", label: "Applied from", type: "date" },
    { key: "to", label: "Applied until", type: "date" },
  ],
  fileName: (values) =>
    `SRAVORA_Job_Applicants_${values.position ? fileSafe(values.position) : "All"}_${new Date().getFullYear()}.xlsx`,
};
