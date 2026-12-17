import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { apiRequest } from "../../services/apiClient.js";

const KEY = "sravora-hiring-popup-closed";

export default function HiringPopup() {
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    if (sessionStorage.getItem(KEY)) return undefined;
    let active = true;
    let timer;
    Promise.allSettled([
      apiRequest("/internships/public"),
      apiRequest("/careers/openings/public"),
    ]).then(([i, j]) => {
      const interns = i.value?.data?.internships?.length || 0;
      const jobs = j.value?.data?.openings?.length || 0;
      if (active && (interns || jobs)) {
        timer = setTimeout(() => setCounts({ interns, jobs }), 1200);
      }
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  if (!counts) return null;

  const close = () => {
    sessionStorage.setItem(KEY, "1");
    setCounts(null);
  };

  const { interns, jobs } = counts;

  return (
    <aside
      aria-label="We are hiring"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-3xl border border-electric/50 bg-[#101827] p-5 text-white shadow-2xl shadow-black sm:inset-x-auto sm:right-6 sm:w-96"
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center text-white/60 hover:text-white"
      >
        <X className="h-5 w-5" />
      </button>
      <h2 className="pr-8 text-xl font-extrabold">
        {interns && jobs
          ? "Internships and jobs are open"
          : interns
            ? "Internship applications are open"
            : "We are hiring"}
      </h2>
      <p className="mt-2 text-sm text-white/70">
        {interns > 0 &&
          `${interns} paid internship ${interns === 1 ? "programme" : "programmes"}. `}
        {jobs > 0 && `${jobs} job ${jobs === 1 ? "opening" : "openings"}.`}
      </p>
      <div className="mt-4 flex flex-col gap-2">
        {interns > 0 && (
          <Link
            to="/careers#internships"
            onClick={close}
            className="rounded-xl bg-electric px-4 py-3 text-center text-sm font-bold"
          >
            Apply for internships
          </Link>
        )}
        {jobs > 0 && (
          <Link
            to="/careers#full-time-roles"
            onClick={close}
            className="rounded-xl border border-white/20 px-4 py-3 text-center text-sm font-bold"
          >
            Apply for jobs
          </Link>
        )}
      </div>
    </aside>
  );
}
