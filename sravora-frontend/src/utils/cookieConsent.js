// Shared cookie-consent helpers (used by CookieConsent and HiringPopup).
export const CONSENT_KEY = "sravora-cookie-consent";
export const CONSENT_EVENT = "sravora:cookie-consent";
export const OPEN_SETTINGS_EVENT = "sravora:open-cookie-settings";

export function getCookieConsent() {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function hasCookieChoice() {
  return getCookieConsent() !== null;
}

/** Call before loading any analytics / marketing script. */
export function optionalCookiesAllowed() {
  return getCookieConsent()?.optional === true;
}

export function saveCookieConsent(optional) {
  const value = {
    essential: true,
    optional: Boolean(optional),
    savedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
  } catch {
    /* storage blocked: the choice still applies for this visit */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
  return value;
}
