import { useSearchParams } from "react-router-dom";
import { z } from "zod";
import { Mail, Phone, MapPin } from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import SmartImage from "../components/ui/SmartImage.jsx";
import FormShell from "../components/forms/FormShell.jsx";
import { services } from "../data/services.js";
import { company } from "../data/navigation.js";

const phoneOk = (v) => !v || /^\+?[\d\s\-()]{7,20}$/.test(v);

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name."),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z.string().trim().refine(phoneOk, "Enter a valid phone number."),
  service: z.string().min(1, "Choose a service."),
  message: z
    .string()
    .trim()
    .min(20, "Please describe your project in at least 20 characters.")
    .max(3000, "Please keep it under 3000 characters."),
});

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
    label: "Business email",
    type: "email",
    auto: "email",
    required: true,
  },
  {
    name: "phone",
    label: "Phone",
    type: "tel",
    auto: "tel",
    hint: "Include the country code if outside India.",
  },
  {
    name: "service",
    label: "Service",
    type: "select",
    required: true,
    options: [
      ...services.map((s) => [s.slug, s.title]),
      ["not-sure", "Not sure yet"],
    ],
  },
  {
    name: "message",
    label: "Project description",
    type: "textarea",
    rows: 6,
    required: true,
    hint: "Goals, users, timeline and anything else that helps.",
  },
];

export default function Contact() {
  useSeo(
    "Contact",
    "Start a project with SRAVORA Technologies. Tell us about your web, mobile, e-commerce, SaaS or AI project.",
  );
  const [params] = useSearchParams();
  const pre = params.get("service");
  const service = [...services.map((s) => s.slug), "not-sure"].includes(pre)
    ? pre
    : "";

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title="Tell us about your project"
        text="Share a few details and we will get back to you at the email you provide."
        crumbs={[{ label: "Contact" }]}
      />
      <section className="section bg-gradient-to-b from-[#05070C] via-[#090D18] to-[#05070C]">
        <div className="container-x grid gap-14 lg:grid-cols-[1.35fr_1fr]">
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 shadow-2xl shadow-black/60 sm:p-8">
            <FormShell
              type="contact"
              schema={schema}
              fields={fields}
              defaultValues={{
                name: "",
                email: "",
                phone: "",
                service,
                message: "",
              }}
              submitLabel="Send enquiry"
              successTitle="Enquiry sent"
              successText="Thank you. We have received your message and will reply to the email you provided."
            />
          </div>

          <aside className="space-y-8">
            <SmartImage
              src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80"
              alt="Clean software engineering desk ready for a product kickoff"
              aspect="aspect-[16/10]"
              className="rounded-2xl border border-white/15 shadow-2xl shadow-black/70"
            />

            <div>
              <h2 className="text-xl font-extrabold text-white">
                What happens next
              </h2>
              <ol className="mt-5 space-y-4 text-white/70">
                {[
                  "We read your enquiry and may ask a few clarifying questions.",
                  "We discuss goals, scope and constraints in a discovery conversation.",
                  "You receive a written scope and proposal.",
                ].map((t, i) => (
                  <li key={t} className="flex gap-3">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-electric text-sm font-bold text-white"
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <h3 className="font-bold text-white">Direct contact</h3>
              <ul className="mt-4 space-y-3 text-sm text-white/75">
                <li>
                  <a
                    href={`mailto:${company.email}`}
                    className="inline-flex items-center gap-2 font-medium hover:text-cyan"
                  >
                    <Mail className="h-4 w-4 text-cyan" aria-hidden="true" />
                    {company.email}
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${company.phone.replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-2 font-medium hover:text-cyan"
                  >
                    <Phone className="h-4 w-4 text-cyan" aria-hidden="true" />
                    {company.phone}
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-cyan"
                    aria-hidden="true"
                  />
                  <span>{company.address}</span>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
