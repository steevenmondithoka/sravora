// Usage (from your project root):
//   node apply-admin-dashboard-exports.mjs sravora-frontend/src/pages/AdminDashboard.jsx
//
// Adds the Phase 1 Excel export panels to YOUR current AdminDashboard.jsx:
//   1. import of ExportPanel + its ready-made configs
//   2. "Export students to Excel" panel at the top of the Students tab
//   3. "Export job applicants to Excel" panel inside the Careers & Openings tab
//   4. "Export internship applications to Excel" panel at the top of the
//      Internship Applications tab
// It changes nothing else, makes a .bak copy first, refuses to run twice, and
// stops without writing if any anchor is missing.
import fs from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error(
    "Usage: node apply-admin-dashboard-exports.mjs <path to AdminDashboard.jsx>",
  );
  process.exit(1);
}

let src = fs.readFileSync(file, "utf8");
if (src.includes("components/admin/ExportPanel.jsx")) {
  console.log("Already applied – nothing to do.");
  process.exit(0);
}

const edits = [
  {
    name: "import",
    re: /(import \{ apiRequest, apiFetchBlob \} from "\.\.\/services\/apiClient\.js";\r?\n)/,
    to: (m, nl) =>
      `${m}import ExportPanel, {\n  studentExportConfig,\n  jobApplicantExportConfig,\n  internshipApplicationExportConfig,\n} from "../components/admin/ExportPanel.jsx";\n`,
  },
  {
    name: "students tab",
    re: /(\{activeTab === "students" && \(\r?\n(\s*)<div className="space-y-5">\r?\n)/,
    to: (m, whole, indent) =>
      `${whole}${indent}  <ExportPanel {...studentExportConfig} />\n\n`,
  },
  {
    name: "applications tab",
    re: /(\{activeTab === "applications" && \(\r?\n(\s*)<div className="space-y-5">\r?\n)/,
    to: (m, whole, indent) =>
      `${whole}${indent}  <ExportPanel {...internshipApplicationExportConfig} />\n\n`,
  },
  {
    name: "careers tab",
    re: /(\r?\n)(\s*)(<div className="border-t border-white\/10 pt-6 space-y-4">)/,
    to: (m, nl, indent, div) =>
      `${nl}${indent}<ExportPanel {...jobApplicantExportConfig} />\n\n${indent}${div}`,
  },
];

for (const e of edits) {
  const matches = src.match(new RegExp(e.re.source, "g")) || [];
  if (matches.length !== 1) {
    console.error(
      `Anchor for "${e.name}" found ${matches.length} times (expected 1). No changes written.`,
    );
    process.exit(1);
  }
  src = src.replace(e.re, e.to);
}

fs.writeFileSync(`${file}.bak`, fs.readFileSync(file));
fs.writeFileSync(file, src);
console.log(`Done. Backup saved as ${file}.bak`);
