import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Menu,
  X,
  ArrowRight,
  LogIn,
  LayoutDashboard,
} from "lucide-react";
import { navLinks } from "../../data/navigation.js";
import { services } from "../../data/services.js";
import { serviceIcons } from "../../utils/icons.js";
import { useAuth } from "../../context/AuthContext.jsx";
import sravoraLogo from "../../utils/sravora_technologies_full_transparent.png";

export default function Navbar() {
  const [mobile, setMobile] = useState(false);
  const [dd, setDd] = useState(false);
  const [mSub, setMSub] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const servicesActive = pathname.startsWith("/services");

  useEffect(() => {
    setMobile(false);
    setDd(false);
    setMSub(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobile]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setDd(false);
        setMobile(false);
      }
    };
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setDd(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-200 backdrop-blur-xl ${
        scrolled || mobile
          ? "border-white/10 bg-[#05070C]/90"
          : "border-white/[0.06] bg-[#05070C]/70"
      }`}
    >
      <div className="container-x flex h-16 items-center justify-between gap-4 sm:h-[72px]">
        <Link
          to="/"
          className="flex shrink-0 items-center whitespace-nowrap transition-opacity hover:opacity-90"
        >
          <img
            src={sravoraLogo}
            alt="SRAVORA Technologies"
            className="h-11 w-auto max-w-[175px] object-contain sm:h-12 sm:max-w-[220px] lg:h-14 lg:max-w-[240px]"
          />
        </Link>

        <nav
          aria-label="Main"
          className="hidden h-full items-center gap-0.5 lg:flex xl:gap-1"
        >
          {navLinks.map((l) =>
            l.children ? (
              <div
                key={l.label}
                ref={ref}
                className="relative flex h-full items-center"
              >
                <button
                  type="button"
                  aria-expanded={dd}
                  aria-haspopup="true"
                  onClick={() => setDd(!dd)}
                  className={`relative flex h-full items-center gap-1 whitespace-nowrap px-2.5 text-[13px] font-medium transition-colors xl:px-3 xl:text-sm ${
                    servicesActive || dd
                      ? "text-white"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  <span>Services</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      dd ? "rotate-180 text-cyan" : ""
                    }`}
                  />
                  {servicesActive && (
                    <motion.span
                      layoutId="nav-underline"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 30,
                      }}
                      className="absolute inset-x-2.5 bottom-0 h-0.5 bg-gradient-to-r from-electric to-cyan xl:inset-x-3"
                    />
                  )}
                </button>

                <AnimatePresence>
                  {dd && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute left-1/2 top-full mt-2 w-[34rem] -translate-x-1/2 overflow-hidden rounded-2xl border border-white/10 bg-[#0A0E18]/95 p-2 shadow-2xl shadow-black/90 backdrop-blur-xl"
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-electric/60 to-transparent"
                      />
                      <div className="grid grid-cols-2 gap-1">
                        {services.map((s) => {
                          const Icon = serviceIcons[s.icon];
                          return (
                            <Link
                              key={s.slug}
                              to={`/services/${s.slug}`}
                              className="group flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-white/[0.05]"
                            >
                              {Icon && (
                                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-cyan transition-colors group-hover:border-electric/50 group-hover:bg-electric group-hover:text-white">
                                  <Icon
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </span>
                              )}
                              <span className="min-w-0">
                                <span className="block text-sm font-semibold text-white">
                                  {s.title}
                                </span>
                                <span className="mt-0.5 line-clamp-1 block text-xs text-white/50">
                                  {s.short}
                                </span>
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                      <Link
                        to="/services"
                        className="mt-1 flex items-center justify-between border-t border-white/10 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-white/75 transition hover:text-cyan"
                      >
                        <span>All services</span>
                        <ArrowRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === "/"}
                className={({ isActive }) =>
                  `relative flex h-full items-center whitespace-nowrap px-2.5 text-[13px] font-medium transition-colors xl:px-3 xl:text-sm ${
                    isActive ? "text-white" : "text-white/60 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{l.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute inset-x-2.5 bottom-0 h-0.5 bg-gradient-to-r from-electric to-cyan xl:inset-x-3"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ),
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {isAuthenticated && user ? (
            <Link
              to={user.dashboardRoute || "/"}
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-cyan/40 bg-cyan/10 px-3.5 py-2 text-xs font-semibold text-cyan transition hover:bg-cyan/20 sm:inline-flex xl:text-sm"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-white/85 transition hover:border-white/35 hover:text-white sm:inline-flex xl:text-sm"
            >
              <LogIn className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
              <span>Portal Login</span>
            </Link>
          )}

          <Link
            to="/contact"
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#05070C] transition hover:bg-white/90 sm:inline-flex xl:text-sm"
          >
            <span>Start a project</span>
          </Link>

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white transition hover:bg-white/10 lg:hidden"
            aria-label={mobile ? "Close menu" : "Open menu"}
            aria-expanded={mobile}
            aria-controls="mobile-nav"
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobile && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobile(false)}
              className="fixed inset-x-0 bottom-0 top-16 z-40 bg-black/75 backdrop-blur-sm sm:top-[72px] lg:hidden"
            />
            <motion.nav
              id="mobile-nav"
              aria-label="Mobile"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-white/10 bg-[#05070C] sm:top-[72px] sm:max-h-[calc(100dvh-4.5rem)] lg:hidden"
            >
              <div className="container-x py-4">
                <ul className="divide-y divide-white/[0.06]">
                  {navLinks.map((l) =>
                    l.children ? (
                      <li key={l.label} className="py-1">
                        <button
                          type="button"
                          onClick={() => setMSub(!mSub)}
                          aria-expanded={mSub}
                          className={`flex min-h-12 w-full items-center justify-between text-base font-medium ${
                            servicesActive ? "text-cyan" : "text-white"
                          }`}
                        >
                          <span>Services</span>
                          <ChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              mSub ? "rotate-180 text-cyan" : "text-white/50"
                            }`}
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {mSub && (
                            <motion.ul
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden pl-3"
                            >
                              <div className="mb-3 space-y-1 border-l border-white/15 pl-3">
                                <li>
                                  <Link
                                    className="block py-2 text-sm font-semibold text-cyan"
                                    to="/services"
                                  >
                                    All services
                                  </Link>
                                </li>
                                {services.map((s) => (
                                  <li key={s.slug}>
                                    <Link
                                      className="block py-2 text-sm text-white/70 hover:text-white"
                                      to={`/services/${s.slug}`}
                                    >
                                      {s.title}
                                    </Link>
                                  </li>
                                ))}
                              </div>
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </li>
                    ) : (
                      <li key={l.to} className="py-1">
                        <NavLink
                          to={l.to}
                          end={l.to === "/"}
                          className={({ isActive }) =>
                            `flex min-h-12 items-center text-base font-medium ${
                              isActive ? "text-cyan" : "text-white/80"
                            }`
                          }
                        >
                          {l.label}
                        </NavLink>
                      </li>
                    ),
                  )}
                  <li className="py-1">
                    <NavLink
                      to="/verify-certificate"
                      className={({ isActive }) =>
                        `flex min-h-12 items-center text-base font-medium ${
                          isActive ? "text-cyan" : "text-white/80"
                        }`
                      }
                    >
                      Verify Certificate
                    </NavLink>
                  </li>
                </ul>

                <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4">
                  {isAuthenticated && user ? (
                    <Link
                      to={user.dashboardRoute || "/"}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-cyan/40 bg-cyan/10 text-sm font-semibold text-cyan"
                    >
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                      <span>Open Dashboard</span>
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[0.04] text-sm font-semibold text-white"
                    >
                      <LogIn className="h-4 w-4 text-cyan" aria-hidden="true" />
                      <span>Portal Login</span>
                    </Link>
                  )}
                  <Link
                    to="/contact"
                    className="flex min-h-11 w-full items-center justify-center rounded-lg bg-white text-sm font-semibold text-[#05070C]"
                  >
                    Start a project
                  </Link>
                </div>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
