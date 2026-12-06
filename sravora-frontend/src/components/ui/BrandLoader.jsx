import { useState } from "react";

/* Put this file at: src/components/ui/BrandLoader.jsx
   Pure CSS (no framer-motion) so it stays tiny in the main bundle.
   Change the logo file name here — it is used by the login page too. */
export const BRAND_LOGO_SRC = "/logo.png";

const css = `
@keyframes bl-spin{to{transform:rotate(360deg)}}
@keyframes bl-glow{0%,100%{box-shadow:0 0 0 0 rgba(0,175,196,.0),0 10px 40px rgba(82,107,255,.25)}50%{box-shadow:0 0 0 14px rgba(0,175,196,.08),0 10px 60px rgba(82,107,255,.5)}}
@keyframes bl-bar{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}
@keyframes bl-pop{0%{opacity:0;transform:scale(.85) translateY(8px)}100%{opacity:1;transform:none}}
.bl-spin{animation:bl-spin 1.2s linear infinite}
.bl-glow{animation:bl-glow 2.2s ease-in-out infinite}
.bl-bar{animation:bl-bar 1.3s ease-in-out infinite}
.bl-pop{animation:bl-pop .5s cubic-bezier(.22,1,.36,1) both}
@media (prefers-reduced-motion:reduce){.bl-spin,.bl-glow,.bl-bar,.bl-pop{animation:none!important}}
`;

function Body({ label }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="bl-pop relative flex flex-col items-center">
      <div
        aria-hidden="true"
        className="absolute -top-24 h-64 w-64 rounded-full bg-electric/25 blur-[90px]"
      />
      <div className="relative">
        <span
          aria-hidden="true"
          className="bl-spin absolute -inset-3 rounded-[1.7rem] border-2 border-transparent border-r-electric border-t-cyan"
        />
        <div className="bl-glow relative flex items-center justify-center rounded-2xl bg-black px-5 py-3.5">
          {failed ? (
            <span className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan text-lg font-black text-white">
                S
              </span>
              <span className="text-base font-extrabold tracking-wide text-[#0C1220]">
                SRAVORA
              </span>
            </span>
          ) : (
            <img
              src={BRAND_LOGO_SRC}
              alt="SRAVORA Technologies"
              onError={() => setFailed(true)}
              className="h-11 w-auto max-w-[11rem] object-contain"
            />
          )}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="relative mt-9 h-1 w-36 overflow-hidden rounded-full bg-white/10"
      >
        <span className="bl-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-electric to-cyan" />
      </div>
      <p className="mt-3 text-xs font-semibold tracking-wide text-white/50">
        {label}
      </p>
    </div>
  );
}

export default function BrandLoader({
  fullscreen = false,
  bare = false,
  label = "Loading…",
}) {
  const body = <Body label={label} />;
  if (bare)
    return (
      <>
        {<style>{css}</style>}
        {body}
      </>
    );
  if (fullscreen)
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-[#05070C]"
      >
        <style>{css}</style>
        {body}
      </div>
    );
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] items-center justify-center"
    >
      <style>{css}</style>
      {body}
    </div>
  );
}
