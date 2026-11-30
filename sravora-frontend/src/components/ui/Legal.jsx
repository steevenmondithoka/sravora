import useSeo from "../../hooks/useSeo.js";
import PageHeader from "./PageHeader.jsx";
import Reveal from "./Reveal.jsx";

function renderLine(text) {
  const parts = text.split(/(\[\[.*?\]\])/g);
  return parts.map((part, i) => {
    if (part.startsWith("[[") && part.endsWith("]]")) {
      return (
        <mark
          key={i}
          className="rounded border border-amber-400/30 bg-amber-400/15 px-1.5 py-0.5 font-semibold text-amber-200"
        >
          {part.slice(2, -2)}
        </mark>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default function Legal({ doc }) {
  useSeo(doc.title, doc.desc);
  return (
    <>
      <PageHeader
        title={doc.title}
        text={doc.desc}
        crumbs={[{ label: doc.title }]}
      />
      <section className="section bg-ink">
        <div className="container-x max-w-3xl space-y-10">
          {doc.sections.map(([heading, paragraphs], i) => (
            <Reveal key={heading} delay={i * 0.04}>
              <article className="border-b border-white/10 pb-8 last:border-b-0">
                <h2 className="text-xl font-extrabold text-white sm:text-2xl">
                  {heading}
                </h2>
                <div className="mt-4 space-y-3 leading-relaxed text-white/70">
                  {paragraphs.map((p, idx) => (
                    <p key={idx}>{renderLine(p)}</p>
                  ))}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
