import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import QRCode from "qrcode";
import PDFDocument from "pdfkit";
import { env } from "../config/env.js";
import { PlatformSetting } from "../models/PlatformSetting.js";
import { Certificate } from "../models/Certificate.js";
import { generateUniqueModelId } from "../utils/idGenerator.js";
import { uploadBufferToCloudinary } from "./uploadService.js";
import { sendCertificateIssuedEmail } from "./emailService.js";
import { getMsmeLogoPath, getUdyamNumber } from "./offerLetterService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveFirstExistingPath(candidates) {
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function getLogoPath() {
  return resolveFirstExistingPath([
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
  ]);
}

function getSignaturePath() {
  return resolveFirstExistingPath([
    process.env.CERTIFICATE_SIGNATURE_PATH,
    path.resolve(__dirname, "../../assets/signature.png"),
    path.resolve(__dirname, "../../assets/signature.jpg"),
  ]);
}

export async function buildVerificationUrl(certificateId) {
  const settings = await PlatformSetting.findOne({ key: "default" }).select(
    "publicDomain",
  );
  const rawBase = (settings?.publicDomain || env.clientUrl || "").trim();
  const baseUrl = rawBase.replace(/\/$/, "");
  return `${baseUrl}/verify-certificate?id=${encodeURIComponent(certificateId)}`;
}

export async function generateCertificateQrDataUrl(verificationUrl) {
  return QRCode.toDataURL(verificationUrl, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0F172A",
      light: "#FFFFFF",
    },
  });
}

// ---------------------------------------------------------------------------
// Completion certificate - "reference style" (navy + gold corners, MSME block)
// ---------------------------------------------------------------------------
function formatCertDate(value, style = "short") {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  if (style === "dmy") {
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return `${dd}-${mm}-${d.getFullYear()}`;
  }
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function resolveDurationText(duration, startDate, endDate) {
  const given = String(duration || "").trim();
  if (given) return given.toUpperCase();
  if (startDate && endDate) {
    const days =
      (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000;
    const months = Math.round(days / 30.4375);
    if (Number.isFinite(months) && months >= 1) {
      return `${months} ${months === 1 ? "MONTH" : "MONTHS"}`;
    }
  }
  return "";
}

export async function generateCertificatePdfBuffer({
  certificateId,
  studentName,
  studentId,
  internshipDomain,
  programmeTitle,
  startDate,
  endDate,
  issueDate,
  verificationUrl,
  duration = "",
}) {
  const qrBuffer = await QRCode.toBuffer(verificationUrl, {
    width: 180,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0F172A", light: "#FFFFFF" },
  });

  const logoPath = getLogoPath();
  const msmeLogoPath = getMsmeLogoPath();
  const signaturePath = getSignaturePath();
  const udyam = getUdyamNumber();
  const signatoryName =
    (process.env.CERTIFICATE_SIGNATORY_NAME || "").trim() ||
    "Steeven Mondithoka";
  const signatoryTitle =
    (process.env.CERTIFICATE_SIGNATORY_TITLE || "").trim() ||
    "Founder & CEO, SRAVORA Technologies";
  const signatoryShortTitle = signatoryTitle.split(",")[0].trim();

  const durationText = resolveDurationText(duration, startDate, endDate);
  const periodText =
    startDate && endDate
      ? `${formatCertDate(startDate)} – ${formatCertDate(endDate)}`
      : "";

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 0 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const w = doc.page.width;
    const h = doc.page.height;

    const NAVY = "#0A1B4D";
    const GOLD = "#D9B25C";
    const GOLD_DEEP = "#B8893B";
    const INK = "#0A1230";
    const MUTED = "#5B6478";

    const goldGrad = (x1, y1, x2, y2) =>
      doc
        .linearGradient(x1, y1, x2, y2)
        .stop(0, "#E9C46A")
        .stop(0.5, "#B8893B")
        .stop(1, "#F2D98B");

    // ---- Background + thin gold frame -----------------------------------
    doc.rect(0, 0, w, h).fill("#FFFFFF");
    doc
      .lineWidth(0.75)
      .strokeColor(GOLD)
      .rect(10.5, 10.5, w - 21, h - 21)
      .stroke();

    // ---- Corner shapes (gold stripe under navy wedge) -------------------
    // top-left
    doc.polygon([0, 0], [262, 0], [0, 197]).fill(goldGrad(0, 0, 262, 197));
    doc.polygon([0, 0], [225, 0], [0, 166]).fill(NAVY);
    // top-right
    doc
      .polygon([w, 0], [w - 247, 0], [w, 127])
      .fill(goldGrad(w - 247, 0, w, 127));
    doc.polygon([w, 0], [w - 217, 0], [w, 104]).fill(NAVY);
    // bottom-left
    doc
      .polygon([0, h - 82], [0, h], [390, h])
      .fill(goldGrad(0, h - 82, 390, h));
    doc.polygon([0, h - 62], [0, h], [360, h]).fill(NAVY);
    // bottom-right
    doc
      .polygon([w, h - 90], [w, h], [w - 480, h])
      .fill(goldGrad(w - 480, h, w, h - 90));
    doc.polygon([w, h - 69], [w, h], [w - 450, h]).fill(NAVY);

    // dotted pattern (top-right)
    doc.save();
    doc.fillColor("#E9C46A").fillOpacity(0.75);
    for (let gx = w - 135; gx <= w - 24; gx += 9) {
      for (let gy = 8; gy <= 70; gy += 9) doc.circle(gx, gy, 0.9).fill();
    }
    doc.restore();

    // ---- Logo crest (navy pill so the light logo is readable) -----------
    const crestW = 220;
    const crestH = 54;
    const crestX = w / 2 - crestW / 2;
    const crestY = 32;
    doc
      .roundedRect(crestX, crestY, crestW, crestH, 27)
      .lineWidth(2.2)
      .fillAndStroke(NAVY, GOLD);
    let drewLogo = false;
    if (logoPath) {
      try {
        doc.image(logoPath, crestX + 22, crestY + 8, {
          fit: [crestW - 44, crestH - 16],
          align: "center",
          valign: "center",
        });
        drewLogo = true;
      } catch (err) {
        console.warn("[Certificate] Could not render logo:", err.message);
      }
    }
    if (!drewLogo) {
      doc
        .fillColor("#FFFFFF")
        .font("Helvetica-Bold")
        .fontSize(14)
        .text("SRAVORA TECHNOLOGIES", crestX, crestY + 20, {
          width: crestW,
          align: "center",
          characterSpacing: 1.5,
          lineBreak: false,
        });
    }

    // ---- Title with gold ornaments ---------------------------------------
    const title = "CERTIFICATE OF COMPLETION";
    const titleY = 118;
    doc.font("Helvetica-Bold").fontSize(34);
    const tw = doc.widthOfString(title, { characterSpacing: 1 });
    const tx = (w - tw) / 2;
    doc
      .fillColor(NAVY)
      .text(title, tx, titleY, { characterSpacing: 1, lineBreak: false });
    const midY = titleY + 17;
    const diamond = (cx, cy) =>
      doc
        .polygon([cx, cy - 5], [cx + 5, cy], [cx, cy + 5], [cx - 5, cy])
        .fill(GOLD);
    diamond(tx - 16, midY);
    diamond(tx + tw + 16, midY);
    doc.lineWidth(1.5).strokeColor(GOLD);
    doc
      .moveTo(tx - 16 - 9 - 56, midY)
      .lineTo(tx - 16 - 9, midY)
      .stroke();
    doc
      .moveTo(tx + tw + 16 + 9, midY)
      .lineTo(tx + tw + 16 + 9 + 56, midY)
      .stroke();
    doc
      .lineWidth(1.1)
      .moveTo(w / 2 - 150, titleY + 46)
      .lineTo(w / 2 + 150, titleY + 46)
      .stroke();

    // ---- Recipient --------------------------------------------------------
    doc
      .fillColor(INK)
      .font("Helvetica")
      .fontSize(19)
      .text("This certificate is presented to :", 0, 194, {
        width: w,
        align: "center",
        lineBreak: false,
      });

    let nameSize = 58;
    doc.font("Times-Italic").fontSize(nameSize);
    while (doc.widthOfString(studentName) > w - 190 && nameSize > 26) {
      nameSize -= 2;
      doc.fontSize(nameSize);
    }
    doc
      .fillColor(GOLD_DEEP)
      .text(studentName, 0, 226, {
        width: w,
        align: "center",
        lineBreak: false,
      });
    doc
      .lineWidth(1.1)
      .strokeColor(GOLD)
      .moveTo(w / 2 - 150, 304)
      .lineTo(w / 2 + 150, 304)
      .stroke();

    // ---- Completion sentence (mixed bold, laid out line by line) ---------
    const segments = [
      { text: "has successfully completed the", bold: false },
      ...(durationText ? [{ text: durationText, bold: true }] : []),
      { text: "internship program in", bold: false },
      { text: internshipDomain, bold: true },
      { text: "at SRAVORA Technologies", bold: false },
    ];
    const maxLineW = w - 230;
    const layoutRich = (size) => {
      const wid = (t, bold) =>
        doc
          .font(bold ? "Helvetica-Bold" : "Helvetica")
          .fontSize(size)
          .widthOfString(t);
      const space = doc.font("Helvetica").fontSize(size).widthOfString(" ");
      const words = [];
      segments.forEach((sg) =>
        String(sg.text)
          .split(/\s+/)
          .filter(Boolean)
          .forEach((t) => words.push({ t, bold: sg.bold, w: wid(t, sg.bold) })),
      );
      const lines = [];
      let cur = [];
      let curW = 0;
      for (const wd of words) {
        const add = cur.length ? space + wd.w : wd.w;
        if (cur.length && curW + add > maxLineW) {
          lines.push({ words: cur, w: curW });
          cur = [wd];
          curW = wd.w;
        } else {
          cur.push(wd);
          curW += add;
        }
      }
      if (cur.length) lines.push({ words: cur, w: curW });
      return { lines, space };
    };
    let richSize = 18.5;
    let rich = layoutRich(richSize);
    if (rich.lines.length > 2) {
      richSize = 15.5;
      rich = layoutRich(richSize);
    }
    const lineH = richSize + 8;
    doc.fillColor(INK).fontSize(richSize);
    rich.lines.forEach((ln, i) => {
      let x = (w - ln.w) / 2;
      ln.words.forEach((wd) => {
        doc
          .font(wd.bold ? "Helvetica-Bold" : "Helvetica")
          .text(wd.t, x, 322 + i * lineH, { lineBreak: false });
        x += wd.w + rich.space;
      });
    });

    const metaLine = [
      programmeTitle ? `Programme: ${programmeTitle}` : "",
      periodText ? `Period: ${periodText}` : "",
    ]
      .filter(Boolean)
      .join("     |     ");
    if (metaLine) {
      doc
        .fillColor(MUTED)
        .font("Helvetica")
        .fontSize(10.5)
        .text(metaLine, 0, 322 + rich.lines.length * lineH + 6, {
          width: w,
          align: "center",
          lineBreak: false,
        });
    }

    // ---- Bottom row: signature | stamp | MSME | ID + QR -------------------
    const rowY = 414;

    // Signature
    const sigX = 46;
    const sigW = 176;
    if (signaturePath) {
      try {
        doc.image(signaturePath, sigX, rowY, {
          fit: [150, 46],
          align: "left",
          valign: "bottom",
        });
      } catch (err) {
        console.warn(
          "[Certificate] Could not render signature image:",
          err.message,
        );
      }
    } else {
      doc
        .fillColor(NAVY)
        .font("Times-BoldItalic")
        .fontSize(19)
        .text(signatoryName, sigX, rowY + 24, { lineBreak: false });
    }
    doc
      .lineWidth(1.5)
      .strokeColor(GOLD)
      .moveTo(sigX, rowY + 54)
      .lineTo(sigX + sigW, rowY + 54)
      .stroke();
    doc
      .fillColor(INK)
      .font("Helvetica-Bold")
      .fontSize(13)
      .text(signatoryName, sigX, rowY + 61, {
        width: sigW + 20,
        lineBreak: false,
      });
    doc
      .font("Helvetica")
      .fontSize(11)
      .text(signatoryShortTitle, sigX, rowY + 78, {
        width: sigW + 20,
        lineBreak: false,
      });

    // Company stamp (vector, rotated)
    const stX = 268;
    const stY = rowY + 44;
    doc.save();
    doc.rotate(-10, { origin: [stX, stY] });
    doc.lineWidth(2.2).strokeColor("#1E2A9A").circle(stX, stY, 41).stroke();
    doc.lineWidth(0.6).circle(stX, stY, 37).stroke();
    doc
      .fillColor("#1E2A9A")
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("SRAVORA", stX - 36, stY - 16, {
        width: 72,
        align: "center",
        characterSpacing: 1,
        lineBreak: false,
      });
    doc
      .fontSize(6.2)
      .text("TECHNOLOGIES", stX - 36, stY - 4, {
        width: 72,
        align: "center",
        lineBreak: false,
      });
    doc
      .fontSize(5.2)
      .text("HYDERABAD", stX - 36, stY + 6, {
        width: 72,
        align: "center",
        lineBreak: false,
      });
    doc.restore();

    // MSME block (logo + Udyam)
    const msmeX = 330;
    const msmeW = 188;
    let drewMsme = false;
    if (msmeLogoPath) {
      try {
        doc.image(msmeLogoPath, msmeX, rowY, {
          fit: [msmeW, 50],
          align: "center",
          valign: "center",
        });
        drewMsme = true;
      } catch (err) {
        console.warn("[Certificate] Could not render MSME logo:", err.message);
      }
    }
    if (!drewMsme) {
      doc
        .lineWidth(1.5)
        .strokeColor("#0B7A3B")
        .roundedRect(msmeX + msmeW / 2 - 52, rowY + 6, 104, 38, 3)
        .stroke();
      doc
        .fillColor("#0B7A3B")
        .font("Helvetica-Bold")
        .fontSize(20)
        .text("MSME", msmeX + msmeW / 2 - 52, rowY + 12, {
          width: 104,
          align: "center",
          lineBreak: false,
        });
      doc
        .fontSize(5.2)
        .text(
          "MICRO, SMALL & MEDIUM ENTERPRISES",
          msmeX + msmeW / 2 - 52,
          rowY + 34,
          { width: 104, align: "center", lineBreak: false },
        );
    }
    doc
      .lineWidth(1.5)
      .strokeColor(GOLD)
      .moveTo(msmeX, rowY + 60)
      .lineTo(msmeX + msmeW, rowY + 60)
      .stroke();
    doc
      .fillColor(INK)
      .font("Helvetica-Bold")
      .fontSize(10.5)
      .text(`MSME REG: ${udyam}`, msmeX - 10, rowY + 67, {
        width: msmeW + 20,
        align: "center",
        lineBreak: false,
      });

    // QR + ID + date (right aligned)
    const rightEdge = w - 52;
    doc.image(qrBuffer, rightEdge - 52, rowY - 10, { width: 52, height: 52 });
    doc
      .fillColor(MUTED)
      .font("Helvetica")
      .fontSize(6.5)
      .text("Scan to verify", rightEdge - 80, rowY + 44, {
        width: 80,
        align: "right",
        lineBreak: false,
      });
    doc
      .fillColor(INK)
      .font("Helvetica-Bold")
      .fontSize(12.5)
      .text(`Certificate ID : ${certificateId}`, rightEdge - 300, rowY + 56, {
        width: 300,
        align: "right",
        lineBreak: false,
      });
    doc.text(
      `Issue Date : ${formatCertDate(issueDate, "dmy")}`,
      rightEdge - 300,
      rowY + 74,
      { width: 300, align: "right", lineBreak: false },
    );
    doc
      .fillColor(MUTED)
      .font("Helvetica")
      .fontSize(7)
      .text(`Verify at: ${verificationUrl}`, rightEdge - 330, rowY + 94, {
        width: 330,
        align: "right",
        lineBreak: false,
      });

    doc.end();
  });
}

export async function createAndIssueCertificate({
  student,
  actorId,
  programmeTitle,
  issueDate = new Date(),
  pdfBuffer = null,
  note = "Official certificate issued",
}) {
  const certificateId = await generateUniqueModelId(
    Certificate,
    "certificateId",
    "SRV",
    8,
  );

  const resolvedTitle =
    programmeTitle ||
    student.internshipProgramme?.title ||
    `${student.internshipDomain} Internship & Training Programme`;

  const verificationUrl = await buildVerificationUrl(certificateId);
  const qrCodeDataUrl = await generateCertificateQrDataUrl(verificationUrl);

  const finalPdfBuffer =
    pdfBuffer ||
    (await generateCertificatePdfBuffer({
      certificateId,
      studentName: student.fullName,
      studentId: student.studentId,
      internshipDomain: student.internshipDomain,
      programmeTitle: resolvedTitle,
      startDate: student.startDate,
      endDate: student.endDate,
      issueDate,
      verificationUrl,
      duration: student.internshipProgramme?.duration || "",
    }));

  const uploaded = await uploadBufferToCloudinary(finalPdfBuffer, {
    folder: "sravora/certificates",
    resourceType: "raw",
    accessType: "authenticated",
    publicIdPrefix: certificateId,
    extension: ".pdf",
  });

  const certificate = await Certificate.create({
    certificateId,
    student: student._id,
    internship:
      student.internshipProgramme?._id || student.internshipProgramme || null,
    studentNameAtIssuance: student.fullName,
    internshipDomain: student.internshipDomain,
    programmeTitle: resolvedTitle,
    issueDate,
    certificatePdfUrl: uploaded.url,
    cloudinaryPublicId: uploaded.publicId,
    verificationUrl,
    qrCodeDataUrl,
    issuedBy: actorId,
    certificateStatus: "Issued",
    history: [
      {
        action: "ISSUED",
        actor: actorId,
        timestamp: new Date(),
        note,
      },
    ],
  });

  const emailResult = await sendCertificateIssuedEmail(student, certificate);
  return { certificate, emailResult };
}
