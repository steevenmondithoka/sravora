import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";
import { env } from "../config/env.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveLogoPath() {
  const candidates = [
    process.env.CERTIFICATE_LOGO_PATH,
    path.resolve(
      __dirname,
      "../../assets/sravora_technologies_full_transparent.png",
    ),
    path.resolve(__dirname, "../../assets/logo.png"),
    path.resolve(
      __dirname,
      "../../../sravora-frontend/src/utils/sravora_technologies_full_transparent.png",
    ),
  ];
  return candidates.find((c) => c && fs.existsSync(c)) || null;
}

const DEFAULT_BENEFITS = [
  "Hands-on real-world project experience",
  "Structured practical technical training",
  "Mentor guidance and code/design reviews",
  "Industry-relevant engineering workflows",
  "Official QR-verified completion certificate",
];

export function generateInternshipBrochurePdfBuffer(internship) {
  const logoPath = resolveLogoPath();

  const objectives =
    internship.learningObjectives?.length > 0
      ? internship.learningObjectives
      : DEFAULT_BENEFITS;

  const feeText =
    internship.programmeFee?.amount != null
      ? `${internship.programmeFee.currency || "INR"} ${internship.programmeFee.amount}`
      : internship.programmeFee?.feeNote ||
        "Fee details shared prior to enrollment";

  const eligibilityText =
    internship.eligibility ||
    "Open to college students, fresh graduates, and aspiring developers eager to gain hands-on project experience.";

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: "portrait",
      margin: 44,
    });

    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const w = doc.page.width;
    const h = doc.page.height;

    const NAVY = "#0A1230";
    const ELECTRIC = "#526BFF";
    const CYAN = "#00AFC4";
    const SLATE_DARK = "#1E293B";
    const SLATE_MUTED = "#64748B";
    const PANEL = "#F6F8FC";
    const BORDER = "#E2E8F0";

    // Header Banner
    doc.rect(0, 0, w, 175).fill(NAVY);
    doc.rect(0, 171, w, 4).fill(ELECTRIC);

    if (logoPath) {
      try {
        doc.image(logoPath, 44, 28, { fit: [170, 38] });
      } catch {
        doc
          .fillColor("#FFFFFF")
          .font("Helvetica-Bold")
          .fontSize(14)
          .text("SRAVORA TECHNOLOGIES", 44, 38);
      }
    } else {
      doc
        .fillColor("#FFFFFF")
        .font("Helvetica-Bold")
        .fontSize(14)
        .text("SRAVORA TECHNOLOGIES", 44, 38);
    }

    doc
      .fillColor(CYAN)
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text("OFFICIAL INTERNSHIP & TRAINING BROCHURE", 44, 82, {
        characterSpacing: 1.5,
      });

    doc
      .fillColor("#FFFFFF")
      .font("Helvetica-Bold")
      .fontSize(22)
      .text(internship.title, 44, 102, { width: w - 88 });

    doc
      .fillColor("#CBD5E1")
      .font("Helvetica")
      .fontSize(10.5)
      .text(
        `Domain: ${internship.domain}   |   Ideas. Engineered. Delivered.`,
        44,
        146,
      );

    let y = 198;

    // 3 Key Metadata Cards
    const cardW = (w - 88 - 20) / 3;
    const cards = [
      ["DURATION", internship.duration || "To be announced"],
      ["TRAINING FORMAT", internship.trainingFormat || "Online"],
      ["PROGRAMME FEE", feeText],
    ];

    cards.forEach(([label, val], idx) => {
      const x = 44 + idx * (cardW + 10);
      doc.roundedRect(x, y, cardW, 56, 8).fillAndStroke(PANEL, BORDER);
      doc
        .fillColor(SLATE_MUTED)
        .font("Helvetica-Bold")
        .fontSize(7.5)
        .text(label, x + 12, y + 11, {
          width: cardW - 24,
          characterSpacing: 0.8,
        });
      doc
        .fillColor(NAVY)
        .font("Helvetica-Bold")
        .fontSize(10)
        .text(val, x + 12, y + 25, { width: cardW - 24 });
    });

    y += 76;

    // Programme Overview
    doc
      .fillColor(ELECTRIC)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("PROGRAMME OVERVIEW", 44, y, { characterSpacing: 1.2 });
    y += 16;

    doc
      .fillColor(SLATE_DARK)
      .font("Helvetica")
      .fontSize(10.5)
      .text(internship.description || "", 44, y, {
        width: w - 88,
        lineGap: 3,
      });
    y = doc.y + 18;

    // Eligibility
    doc
      .fillColor(ELECTRIC)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("ELIGIBILITY", 44, y, { characterSpacing: 1.2 });
    y += 16;

    doc
      .fillColor(SLATE_DARK)
      .font("Helvetica")
      .fontSize(10.5)
      .text(eligibilityText, 44, y, {
        width: w - 88,
        lineGap: 3,
      });
    y = doc.y + 18;

    // Learning Objectives & Benefits
    doc
      .fillColor(ELECTRIC)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("WHAT YOU WILL LEARN & RECEIVE", 44, y, { characterSpacing: 1.2 });
    y += 16;

    objectives.forEach((item) => {
      if (y > h - 140) {
        doc.addPage();
        y = 50;
      }
      doc.circle(50, y + 5, 2.5).fill(CYAN);
      doc
        .fillColor(SLATE_DARK)
        .font("Helvetica")
        .fontSize(10.5)
        .text(item, 62, y, { width: w - 106, lineGap: 2 });
      y = doc.y + 6;
    });

    y += 12;

    if (y > h - 135) {
      doc.addPage();
      y = 50;
    }

    // How to Apply Box
    doc.roundedRect(44, y, w - 88, 78, 10).fillAndStroke("#EFF6FF", "#BFDBFE");
    doc
      .fillColor(NAVY)
      .font("Helvetica-Bold")
      .fontSize(10.5)
      .text("HOW TO ENROLL", 58, y + 12);
    doc
      .fillColor(SLATE_DARK)
      .font("Helvetica")
      .fontSize(9.5)
      .text(
        "1. Complete the online application form and upload your resume.\n" +
          "2. Pay the programme fee via the official SRAVORA payment scanner and upload the screenshot.\n" +
          "3. Upon verification, your Student Dashboard credentials and mentor details will be emailed to you.",
        58,
        y + 28,
        { width: w - 116, lineGap: 3 },
      );

    // Footer
    const applyUrl = `${env.clientUrl}/internships/${internship._id}`;
    doc
      .moveTo(44, h - 56)
      .lineTo(w - 44, h - 56)
      .lineWidth(0.75)
      .strokeColor(BORDER)
      .stroke();

    doc
      .fillColor(SLATE_MUTED)
      .font("Helvetica")
      .fontSize(8.5)
      .text(
        `SRAVORA Technologies  |  ${env.smtp.adminEmail}  |  Apply online: ${applyUrl}`,
        44,
        h - 42,
        { width: w - 88, align: "center" },
      );

    doc.end();
  });
}
