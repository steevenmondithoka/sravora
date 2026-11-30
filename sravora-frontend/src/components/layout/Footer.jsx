import { Link } from "react-router-dom";
import { ArrowRight, Mail, Phone, MapPin } from "lucide-react";
import { navLinks, legalLinks, company } from "../../data/navigation.js";
import { services } from "../../data/services.js";
import sravoraLogo from "../../utils/sravora_technologies_full_transparent.png";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#030508] text-white">
      <div className="container-x">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-white/[0.08] py-12 sm:flex-row sm:items-center">
          <div>
            <p className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Ideas. Engineered. Delivered.
            </p>
            <p className="mt-1 text-sm text-white/55">
              Building reliable digital products for startups and businesses
              worldwide.
            </p>
          </div>
          <Link
            to="/contact"
            className="group inline-flex shrink-0 items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#05070C] transition hover:bg-white/90"
          >
            <span>Start a project</span>
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          <div>
            <Link to="/" className="inline-block">
              <img
                src={sravoraLogo}
                alt="SRAVORA Technologies"
                className="h-16 w-auto max-w-[240px] object-contain drop-shadow-[0_6px_24px_rgba(82,107,255,0.28)] transition duration-300 hover:scale-[1.03] sm:h-20"
              />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/55">
              Web applications, mobile apps, e-commerce platforms, and
              AI-powered software engineering.
            </p>
          </div>

          <nav aria-label="Footer navigation">
            <h2 className="text-xs font-bold uppercase tracking-widest text-white/45">
              Company
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/65">
              {navLinks
                .filter((l) => !l.children)
                .map((l) => (
                  <li key={l.to}>
                    <Link
                      className="transition-colors hover:text-white"
                      to={l.to}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              <li>
                <Link
                  className="transition-colors hover:text-cyan"
                  to="/verify-certificate"
                >
                  Verify Certificate
                </Link>
              </li>
              <li>
                <Link className="transition-colors hover:text-cyan" to="/login">
                  Portal Login
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Footer services">
            <h2 className="text-xs font-bold uppercase tracking-widest text-white/45">
              Services
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/65">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link
                    className="transition-colors hover:text-white"
                    to={`/services/${s.slug}`}
                  >
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-widest text-white/45">
              Contact
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-white/65">
              <li>
                <a
                  href={`mailto:${company.email}`}
                  className="inline-flex items-center gap-2 transition-colors hover:text-white"
                >
                  <Mail className="h-4 w-4 text-cyan" aria-hidden="true" />
                  <span>{company.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={`tel:${company.phone.replace(/\s+/g, "")}`}
                  className="inline-flex items-center gap-2 transition-colors hover:text-white"
                >
                  <Phone className="h-4 w-4 text-cyan" aria-hidden="true" />
                  <span>{company.phone}</span>
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-cyan"
                  aria-hidden="true"
                />
                <span>{company.address}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/[0.08] py-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between sm:text-sm">
          <p>
            &copy; {new Date().getFullYear()} SRAVORA Technologies. All rights
            reserved.
          </p>
          <ul className="flex gap-6">
            {legalLinks.map((l) => (
              <li key={l.to}>
                <Link className="transition-colors hover:text-white" to={l.to}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
