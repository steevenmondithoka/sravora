import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "./components/layout/Navbar.jsx";
import Footer from "./components/layout/Footer.jsx";
import BackToTop from "./components/ui/BackToTop.jsx";
import AppRoutes from "./routes/AppRoutes.jsx";
import ChatWidget from "./components/chat/ChatWidget.jsx";

const PORTAL_PREFIXES = ["/super-admin", "/admin", "/employee", "/student"];

export default function App() {
  const { pathname } = useLocation();
  const isPortal = PORTAL_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-ink text-white">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:border focus:border-white/20 focus:bg-navy focus:px-3 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      {!isPortal && <Navbar />}
      <main id="main">
        <AppRoutes />
      </main>
      {!isPortal && <Footer />}
      {!isPortal && <BackToTop />}
      <ChatWidget mode={isPortal ? "portal" : "public"} />
    </div>
  );
}
