import { ArrowRight } from "lucide-react";
import {
  participantBenefits,
  programmeDetails,
} from "../../data/internships.js";

const steps = [
  ["Pick a track", "Read the syllabus and download the brochure."],
  ["Apply online", "Add your academic details and resume."],
  ["Pay and upload proof", "Pay the fee by scanner and upload the screenshot."],
  ["Start building", "Get your dashboard, tasks and a mentor."],
];

export default function InternshipSection({ onBrowse }) {
  return (
    <section className="border-t border-white/10 bg-[#101827] py-12 sm:py-16">
      <div className="container-x">
        <h2 className="text-2xl font-extrabold sm:text-3xl">
          Internship programme
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/70">
          A paid, mentor-guided training and internship programme for students
          and freshers. Completion gives practical experience and a certificate,
          not guaranteed employment or placement.
        </p>

        <h3 className="mt-8 text-lg font-bold">How it works</h3>
        <ol className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4">
          {steps.map(([title, text], i) => (
            <li
              key={title}
              className="w-[78%] shrink-0 snap-center list-none rounded-2xl border border-white/10 bg-[#05070C] p-5 sm:w-auto"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-electric text-sm font-bold">
                {i + 1}
              </span>
              <h4 className="mt-3 font-bold">{title}</h4>
              <p className="mt-1 text-sm text-white/65">{text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-bold">Fee, duration and format</h3>
            <dl className="mt-3 divide-y divide-white/10">
              {programmeDetails?.map((d) => (
                <div key={d.id} className="py-3">
                  <dt className="text-sm text-white/55">{d.label}</dt>
                  <dd className="font-semibold">{d.value}</dd>
                  <dd className="mt-1 text-sm text-white/65">{d.note}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="text-lg font-bold">What you get</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-white/75">
              {participantBenefits?.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        </div>

        <button
          type="button"
          onClick={onBrowse}
          className="mt-8 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-[#05070C] sm:w-auto"
        >
          Browse internships{" "}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
