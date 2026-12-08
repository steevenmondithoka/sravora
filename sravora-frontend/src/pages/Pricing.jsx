import { Download, ExternalLink, FileText, ShieldCheck } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import Reveal from "../components/ui/Reveal.jsx";
import { ContactCta } from "../components/sections/HomeSections.jsx";

const PDF_URL = "/downloads/SRAVORA_Technologies_Pricing_Guide.pdf";
const PDF_NAME = "SRAVORA_Technologies_Pricing_Guide.pdf";

const inside = [
  "Starter, Professional and Enterprise packages for all seven services",
  "Module-wise cost breakdown with timelines and scope",
  "Additional development services and add-on pricing",
  "Maintenance plans at ₹2,500, ₹5,000 and ₹10,000 per month",
  "Payment milestones, standard exclusions and FAQs",
];

const btnBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition-all duration-200 active:scale-[0.98]";

export default function Pricing() {
  useSeo(
    "Pricing Guide",
    "View or download the SRAVORA Technologies project pricing guide: indicative INR pricing for websites, web and mobile apps, e-commerce, custom software, UI/UX and AI.",
  );

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title="Project pricing guide"
        text="Transparent, indicative pricing for every service we offer. View it here or download the PDF to share with your team."
        crumbs={[{ label: "Pricing" }]}
      />

      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x grid gap-8 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <Reveal>
            <aside className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-[#05070C]/90 text-cyan">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-5 text-xl font-bold">
                SRAVORA Technologies Pricing Guide
              </h2>
              <p className="mt-1 text-sm text-white/55">
                PDF · 11 pages · Edition December 2026
              </p>

              <div className="mt-6 flex flex-col gap-3">
                <a
                  href={PDF_URL}
                  download={PDF_NAME}
                  className={`${btnBase} bg-electric text-white shadow-sm hover:bg-[#3f58f0] hover:shadow-lg hover:shadow-electric/30`}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download PDF
                </a>
                <a
                  href={PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${btnBase} border border-white/20 bg-white/5 text-white hover:border-white/45 hover:bg-white/10`}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Open in new tab
                </a>
              </div>

              <h3 className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-white">
                What is inside
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-white/70">
                {inside.map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-cyan"
                    />
                    {t}
                  </li>
                ))}
              </ul>

              <p className="mt-8 flex gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-white/60">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 flex-none text-cyan"
                  aria-hidden="true"
                />
                Prices are indicative estimates in INR, not fixed quotations.
                Hosting, domains, paid APIs, AI model usage and app store fees
                are additional. Contact us for a project-specific quotation.
              </p>
            </aside>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
              <div className="hidden md:block">
                <object
                  data={`${PDF_URL}#toolbar=1&navpanes=0`}
                  type="application/pdf"
                  aria-label="SRAVORA Technologies pricing guide PDF"
                  className="h-[80vh] min-h-[560px] w-full"
                >
                  <div className="p-10 text-center text-sm text-white/70">
                    Your browser cannot display the PDF here.{" "}
                    <a
                      className="font-semibold text-cyan underline"
                      href={PDF_URL}
                    >
                      Download the pricing guide
                    </a>{" "}
                    instead.
                  </div>
                </object>
              </div>
              <div className="p-8 text-center text-sm leading-relaxed text-white/70 md:hidden">
                The in-page viewer is available on larger screens. On your
                device, use{" "}
                <strong className="text-white">Open in new tab</strong> or{" "}
                <strong className="text-white">Download PDF</strong> to read the
                full guide.
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <ContactCta />
    </div>
  );
}
