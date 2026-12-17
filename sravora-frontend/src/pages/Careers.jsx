import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { z } from "zod";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import FormShell from "../components/forms/FormShell.jsx";
import Button from "../components/ui/Button.jsx";
import Accordion from "../components/ui/Accordion.jsx";
import { careerFaqs } from "../data/careerLife.js";
import InternshipSection from "../components/sections/InternshipSection.jsx";
import { apiRequest } from "../services/apiClient.js";

const urlOk = (v) => !v || /^https?:\/\/\S+\.\S+/.test(v);

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name."),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .refine(
      (v) => !v || /^\+?[\d\s\-()]{7,20}$/.test(v),
      "Enter a valid phone number.",
    ),
  role: z.string().min(1, "Choose a role."),
  link: z
    .string()
    .trim()
    .refine(urlOk, "Enter a full link starting with https://"),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little about yourself (20 characters or more).")
    .max(3000, "Please keep it under 3000 characters."),
});

const TABS = [
  ["all", "All positions"],
  ["job", "Jobs"],
  ["intern", "Internships"],
];
const unique = (list) => [...new Set(list.filter(Boolean))].sort();

const fromJob = (o) => ({
  id: o._id,
  kind: "job",
  title: o.title,
  category: o.type,
  place: o.location,
  summary: o.summary,
  responsibilities: o.responsibilities,
  requirements: o.requirements,
});

const fromProgramme = (p) => {
  const fee = p.programmeFee;
  return {
    id: p._id,
    kind: "intern",
    title: p.title,
    category: (p.domain || "").trim(),
    place: p.trainingFormat === "To be announced" ? "" : p.trainingFormat,
    summary: p.description,
    duration: p.duration || "Duration to be announced",
    fee:
      fee?.amount != null
        ? `${fee.currency || "INR"} ${fee.amount}`
        : fee?.feeNote,
  };
};

function Select({ label, value, onChange, options }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full appearance-none rounded-xl border border-white/15 bg-[#101827] pl-4 pr-10 text-base text-white focus:border-cyan focus:outline-none sm:text-sm"
      >
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-4 h-4 w-4 text-white/60"
      />
    </label>
  );
}

function BulletList({ title, items }) {
  if (!items?.length) return null;
  return (
    <div>
      <h4 className="text-sm font-bold text-white">{title}</h4>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-white/70">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function Position({ item, open, onToggle, onApply }) {
  const intern = item.kind === "intern";
  const meta = [item.category, item.place, item.duration].filter(Boolean);
  return (
    <li
      className={`list-none rounded-2xl border bg-[#0B1120] transition-colors ${open ? "border-electric" : "border-white/10 hover:border-white/30"}`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-start gap-4 p-4 text-left sm:p-6"
      >
        <span className="min-w-0 flex-1">
          <span
            className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${intern ? "bg-cyan/15 text-cyan" : "bg-electric/20 text-[#A9B8FF]"}`}
          >
            {intern ? "Paid internship" : "Job"}
          </span>
          <span className="mt-2 block break-words text-lg font-bold text-white">
            {item.title}
          </span>
          <span className="mt-2 flex flex-wrap gap-2 text-xs text-white/60">
            {meta.map((m, i) => (
              <span
                key={i}
                className="rounded-full border border-white/10 px-2.5 py-1"
              >
                {m}
              </span>
            ))}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`mt-1 h-5 w-5 shrink-0 text-white/50 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="space-y-5 border-t border-white/10 p-4 sm:p-6">
          <p className="whitespace-pre-line text-sm leading-relaxed text-white/70">
            {item.summary}
          </p>
          <div className="grid gap-5 md:grid-cols-2">
            <BulletList
              title="What you will do"
              items={item.responsibilities}
            />
            <BulletList title="What we look for" items={item.requirements} />
          </div>
          {intern && item.fee && (
            <p className="text-sm text-white/70">
              Programme fee: <strong className="text-white">{item.fee}</strong>
            </p>
          )}
          {intern ? (
            <Button
              to={`/internships/${item.id}`}
              className="w-full justify-center sm:w-auto"
            >
              View details and apply
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => onApply(item.title)}
              className="w-full justify-center sm:w-auto"
            >
              Apply for this job
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

export default function Careers() {
  useSeo(
    "Careers",
    "Search jobs and internships at SRAVORA Technologies and apply online.",
  );
  const { hash, key } = useLocation();

  const [jobs, setJobs] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [place, setPlace] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [applyRole, setApplyRole] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [j, p] = await Promise.allSettled([
      apiRequest("/careers/openings/public"),
      apiRequest("/internships/public"),
    ]);
    setJobs(j.value?.data?.openings || []);
    setProgrammes(p.value?.data?.internships || []);
    setFailed(j.status === "rejected" || p.status === "rejected");
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const clearFilters = () => {
    setQuery("");
    setCategory("");
    setPlace("");
  };
  const chooseTab = (next) => {
    setTab(next);
    setCategory("");
    setPlace("");
    setOpenId(null);
  };
  const showPositions = (next) => {
    chooseTab(next);
    clearFilters();
    document
      .getElementById("positions")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  // Keeps existing /careers#internships links working.
  useEffect(() => {
    if (hash === "#internships") showPositions("intern");
  }, [hash, key]);

  useEffect(() => {
    if (applyRole === null) return undefined;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setApplyRole(null);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [applyRole]);

  const all = [...jobs.map(fromJob), ...programmes.map(fromProgramme)];
  const inTab = all.filter((i) => tab === "all" || i.kind === tab);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = inTab.filter((i) => {
    const text =
      `${i.title} ${i.category} ${i.place} ${i.summary}`.toLowerCase();
    return (
      words.every((w) => text.includes(w)) &&
      (!category || i.category === category) &&
      (!place || i.place === place)
    );
  });
  const filtered = query || category || place;

  const fields = [
    {
      name: "name",
      label: "Full name",
      type: "text",
      auto: "name",
      required: true,
    },
    {
      name: "email",
      label: "Email",
      type: "email",
      auto: "email",
      required: true,
    },
    { name: "phone", label: "Phone", type: "tel", auto: "tel" },
    {
      name: "role",
      label: "Role",
      type: "select",
      required: true,
      options: [
        ["general", "General application"],
        ...jobs.map((o) => [o.title, o.title]),
      ],
    },
    {
      name: "link",
      label: "Resume or portfolio link",
      type: "url",
      hint: "A link to your resume, GitHub or LinkedIn.",
    },
    {
      name: "message",
      label: "About you",
      type: "textarea",
      required: true,
      hint: "Your experience, skills and what you want to work on.",
    },
  ];

  return (
    <div className="bg-[#05070C] text-white">
      <header className="border-b border-white/10 bg-[#101827]">
        <div className="container-x py-10 sm:py-16">
          <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            Find your place at SRAVORA
          </h1>
          <p className="mt-3 max-w-xl text-white/70">
            Search open jobs and paid internship programmes in one place.
          </p>

          <div className="mt-7 flex gap-2">
            <label className="relative block min-w-0 flex-1">
              <span className="sr-only">Search positions</span>
              <Search
                aria-hidden="true"
                className="absolute left-4 top-4 h-4 w-4 text-white/50"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.currentTarget.blur();
                  document
                    .getElementById("positions")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                placeholder="Search by title or skill"
                className="h-12 w-full rounded-xl border border-white/15 bg-[#05070C] pl-11 pr-3 text-base text-white placeholder:text-white/40 focus:border-cyan focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              aria-label="Filters"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 sm:hidden"
            >
              <SlidersHorizontal className="h-5 w-5" />
            </button>
          </div>
          <div
            className={`mt-2 gap-2 sm:grid sm:grid-cols-2 ${filtersOpen ? "grid" : "hidden"}`}
          >
            <Select
              label={
                tab === "job"
                  ? "All job types"
                  : tab === "intern"
                    ? "All domains"
                    : "All types and domains"
              }
              value={category}
              onChange={setCategory}
              options={unique(inTab.map((i) => i.category))}
            />
            <Select
              label="All locations and formats"
              value={place}
              onChange={setPlace}
              options={unique(inTab.map((i) => i.place))}
            />
          </div>
        </div>
      </header>

      <section id="positions" className="scroll-mt-16 sm:scroll-mt-[72px]">
        <div className="sticky top-16 z-30 border-b border-white/10 bg-[#05070C]/95 backdrop-blur sm:top-[72px]">
          <div className="container-x grid grid-cols-3 gap-1 py-2 sm:flex">
            {TABS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => chooseTab(id)}
                aria-pressed={tab === id}
                className={`min-h-[44px] rounded-lg px-2 text-sm font-semibold sm:px-5 ${tab === id ? "bg-electric text-white" : "text-white/60 hover:bg-white/5"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="container-x min-h-[50vh] py-6 sm:py-10">
          <div className="mb-4 flex items-center justify-between gap-3 text-sm text-white/60">
            <p role="status">
              {loading
                ? "Loading positions…"
                : `${results.length} ${results.length === 1 ? "position" : "positions"}`}
            </p>
            {filtered && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[44px] font-semibold text-cyan"
              >
                Clear filters
              </button>
            )}
          </div>

          {!loading && failed && (
            <p className="mb-4 rounded-xl border border-white/15 p-4 text-sm text-white/70">
              Some positions could not be loaded.{" "}
              <button
                type="button"
                onClick={load}
                className="font-semibold text-cyan underline"
              >
                Try again
              </button>
            </p>
          )}

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl bg-white/5"
                />
              ))}
            </div>
          ) : results.length ? (
            <ul className="space-y-3">
              {results.map((item) => (
                <Position
                  key={item.id}
                  item={item}
                  open={openId === item.id}
                  onToggle={() =>
                    setOpenId(openId === item.id ? null : item.id)
                  }
                  onApply={setApplyRole}
                />
              ))}
            </ul>
          ) : (
            !failed && (
              <p className="rounded-2xl border border-dashed border-white/20 p-8 text-center text-white/60">
                {filtered
                  ? "No positions match your search. Clear the filters to see everything."
                  : "Nothing is open here right now. Please check back soon."}
              </p>
            )
          )}

          <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-[#101827] p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-white/70">
              Don’t see the right role? Send us a general application.
            </p>
            <Button
              type="button"
              onClick={() => setApplyRole("general")}
              className="justify-center"
            >
              General application
            </Button>
          </div>
        </div>
      </section>

      <InternshipSection onBrowse={() => showPositions("intern")} />

      <section className="py-12">
        <div className="container-x max-w-3xl">
          <h2 className="mb-4 text-2xl font-extrabold">Common questions</h2>
          <Accordion items={careerFaqs} />
        </div>
      </section>

      {applyRole !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Job application"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center sm:p-6"
        >
          <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/15 bg-[#0A0F1C] px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:rounded-3xl sm:px-8">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#0A0F1C] py-4">
              <h3 className="text-lg font-extrabold">
                {applyRole === "general" ? "General application" : applyRole}
              </h3>
              <button
                type="button"
                onClick={() => setApplyRole(null)}
                aria-label="Close application form"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <FormShell
              type="career"
              schema={schema}
              fields={fields}
              defaultValues={{
                name: "",
                email: "",
                phone: "",
                role: applyRole,
                link: "",
                message: "",
              }}
              presetField={{ name: "role", value: applyRole }}
              submitLabel="Submit application"
              successTitle="Application sent"
              successText="Thank you for applying. Our team will review your profile and reach out if there is a fit."
            />
          </div>
        </div>
      )}
    </div>
  );
}
