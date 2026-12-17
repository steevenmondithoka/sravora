import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Cookie } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  OPEN_SETTINGS_EVENT,
  hasCookieChoice,
  saveCookieConsent,
} from "../../utils/cookieConsent.js";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const reduce = useReducedMotion();

  // Show the banner shortly after load if the visitor has not chosen yet.
  useEffect(() => {
    if (hasCookieChoice()) return undefined;
    const timer = setTimeout(() => setVisible(true), 700);
    return () => clearTimeout(timer);
  }, []);

  // Lets a footer "Cookie settings" link re-open the banner.
  useEffect(() => {
    const reopen = () => setVisible(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen);
  }, []);

  const choose = (optional) => {
    saveCookieConsent(optional);
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.section
          role="dialog"
          aria-live="polite"
          aria-label="Cookie preferences"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] rounded-2xl border border-white/10 bg-[#0C1220]/95 p-4 text-white shadow-2xl shadow-black backdrop-blur-xl sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[26rem] sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#05070C] text-cyan">
              <Cookie className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold">We use cookies</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/65">
                Essential cookies keep you signed in and the site secure. With
                your permission we may also use optional cookies to understand
                how the site is used. Read our{" "}
                <Link
                  to="/privacy-policy"
                  className="font-semibold text-cyan underline-offset-2 hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => choose(false)}
              className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-bold text-white/90 transition hover:bg-white/5"
            >
              Essential only
            </button>
            <button
              type="button"
              onClick={() => choose(true)}
              className="rounded-xl bg-electric px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
            >
              Accept all
            </button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
