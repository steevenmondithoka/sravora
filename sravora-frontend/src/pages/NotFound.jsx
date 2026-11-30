import useSeo from "../hooks/useSeo.js";
import Button from "../components/ui/Button.jsx";

export default function NotFound() {
  useSeo("Page not found");
  return (
    <section className="section bg-[#05070C]">
      <div className="container-x">
        <p className="text-sm font-bold uppercase tracking-widest text-cyan">
          404
        </p>
        <h1 className="mt-2 text-4xl font-extrabold text-white">
          Page not found
        </h1>
        <p className="mt-4 text-white/65">
          The page you requested does not exist or has moved.
        </p>
        <Button to="/" className="mt-8">
          Go to home
        </Button>
      </div>
    </section>
  );
}
