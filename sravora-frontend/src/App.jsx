import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "./components/layout/Navbar.jsx";
import Footer from "./components/layout/Footer.jsx";
import BackToTop from "./components/ui/BackToTop.jsx";
import AppRoutes from "./routes/AppRoutes.jsx";
import ChatWidget from "./components/chat/ChatWidget.jsx";
import CookieConsent from "./components/layout/CookieConsent.jsx";

const PORTAL_PREFIXES = ["/super-admin", "/admin", "/employee", "/student"];

// Pages that must render on their own: no navbar, footer, back-to-top or chat.
// Change "/login" if your login route uses a different path.
const FULLSCREEN_PREFIXES = ["/login"];

export default function App() {
  const { pathname } = useLocation();
  const isPortal = PORTAL_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );
  const isFullscreen = FULLSCREEN_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-ink text-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-lg focus:border focus:border-white/20 focus:bg-navy focus:px-3 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      {!isPortal && !isFullscreen && <Navbar />}
      <main id="main">
        <AppRoutes />
      </main>
      {!isPortal && !isFullscreen && <Footer />}
      {!isPortal && !isFullscreen && <BackToTop />}
      {!isFullscreen && <ChatWidget mode={isPortal ? "portal" : "public"} />}
      {!isPortal && <CookieConsent />}
    </div>
  );
}
