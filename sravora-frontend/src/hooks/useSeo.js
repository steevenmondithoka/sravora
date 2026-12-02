import { useEffect } from "react";
const DEFAULT_DESC =
  "SRAVORA Technologies builds web, mobile and AI-powered software.";
function setMeta(attr, key, content) {
  let m = document.querySelector(`meta[${attr}="${key}"]`);
  if (!m) {
    m = document.createElement("meta");
    m.setAttribute(attr, key);
    document.head.appendChild(m);
  }
  m.content = content;
}
export default function useSeo(title, description) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | Sravora Technologies`
      : "Sravora Technologies";
    const desc = description || DEFAULT_DESC;
    const url = "https://sravoratechnologies.com" + window.location.pathname;
    document.title = fullTitle;
    setMeta("name", "description", desc);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", desc);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:url", url);
    setMeta("property", "og:site_name", "Sravora Technologies");
    let c = document.querySelector('link[rel="canonical"]');
    if (!c) {
      c = document.createElement("link");
      c.rel = "canonical";
      document.head.appendChild(c);
    }
    c.href = url;
  }, [title, description]);
}
