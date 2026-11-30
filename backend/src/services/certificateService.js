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
}) {
  const qrBuffer = await QRCode.toBuffer(verificationUrl, {
    width: 180,
    margin: 1,
    errorCorrectionLevel: "M",
    color: {
      dark: "#0F172A",
      light: "#FFFFFF",
    },
  });

  const logoPath = getLogoPath();
  const signaturePath = getSignaturePath();
  const signatoryName =
    (process.env.CERTIFICATE_SIGNATORY_NAME || "").trim() ||
    "Steeven Mondithoka";
  const signatoryTitle =
    (process.env.CERTIFICATE_SIGNATORY_TITLE || "").trim() ||
    "Founder & CEO, SRAVORA Technologies";

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margin: 40,
    });

    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const w = doc.page.width;
    const h = doc.page.height;

    const NAVY = "#0F172A";
    const ROYAL_BLUE = "#2563EB";
    const TEAL = "#0E7490";
    const GOLD = "#C9A227";
    const SLATE_DARK = "#334155";
    const SLATE_MUTED = "#64748B";

    // Crisp White Paper Base
    doc.rect(0, 0, w, h).fill("#FFFFFF");

    // Subtle soft corner geometric ribbons
    doc.save();
    doc.moveTo(0, 0).lineTo(190, 0).lineTo(0, 190).closePath().fill("#EFF6FF");
    doc.moveTo(0, 0).lineTo(130, 0).lineTo(0, 130).closePath().fill("#E0F2FE");
    doc
      .moveTo(w, h)
      .lineTo(w - 190, h)
      .lineTo(w, h - 190)
      .closePath()
      .fill("#EFF6FF");
    doc
      .moveTo(w, h)
      .lineTo(w - 130, h)
      .lineTo(w, h - 130)
      .closePath()
      .fill("#E0F2FE");
    doc.restore();

    // Inner certificate mat
    doc.rect(34, 34, w - 68, h - 68).fill("#FFFFFF");

    // Royal Navy Outer Frame & Gold Inner Frame
    doc
      .lineWidth(3.5)
      .strokeColor(NAVY)
      .rect(20, 20, w - 40, h - 40)
      .stroke();

    doc
      .lineWidth(1.25)
      .strokeColor(GOLD)
      .rect(30, 30, w - 60, h - 60)
      .stroke();

    // Decorative Gold Corner Accents
    const cLen = 18;
    const corners = [
      [30, 30, 1, 1],
      [w - 30, 30, -1, 1],
      [30, h - 30, 1, -1],
      [w - 30, h - 30, -1, -1],
    ];
    doc.lineWidth(2.5).strokeColor(ROYAL_BLUE);
    for (const [cx, cy, dx, dy] of corners) {
      doc
        .moveTo(cx, cy + dy * cLen)
        .lineTo(cx, cy)
        .lineTo(cx + dx * cLen, cy)
        .stroke();
    }

    // Top Header Crest (dark navy pill so transparent/light logo reads sharply on white)
    const crestW = 248;
    const crestH = 54;
    const crestX = w / 2 - crestW / 2;
    const crestY = 44;

    doc
      .roundedRect(crestX, crestY, crestW, crestH, 12)
      .fillAndStroke(NAVY, GOLD);

    if (logoPath) {
      try {
        doc.image(logoPath, crestX + 16, crestY + 6, {
          fit: [crestW - 32, crestH - 12],
          align: "center",
          valign: "center",
        });
      } catch (err) {
        console.warn("[Certificate] Could not render logo:", err.message);
        doc
          .fillColor("#FFFFFF")
          .font("Helvetica-Bold")
          .fontSize(13)
          .text("SRAVORA TECHNOLOGIES", crestX, crestY + 20, {
            width: crestW,
            align: "center",
            characterSpacing: 2,
          });
      }
    } else {
      doc
        .fillColor("#FFFFFF")
        .font("Helvetica-Bold")
        .fontSize(13)
        .text("SRAVORA TECHNOLOGIES", crestX, crestY + 20, {
          width: crestW,
          align: "center",
          characterSpacing: 2,
        });
    }

    // Certificate Title
    doc
      .fillColor(NAVY)
      .font("Helvetica-Bold")
      .fontSize(31)
      .text("CERTIFICATE", 0, 112, {
        align: "center",
        characterSpacing: 3,
      });

    doc
      .fillColor(ROYAL_BLUE)
      .font("Helvetica-Bold")
      .fontSize(11.5)
      .text("OF INTERNSHIP COMPLETION", 0, 148, {
        align: "center",
        characterSpacing: 3.5,
      });

    // Gold Divider Line with Center Diamond
    doc
      .moveTo(w / 2 - 140, 171)
      .lineTo(w / 2 - 10, 171)
      .lineWidth(1.2)
      .strokeColor(GOLD)
      .stroke();
    doc
      .moveTo(w / 2 + 10, 171)
      .lineTo(w / 2 + 140, 171)
      .lineWidth(1.2)
      .strokeColor(GOLD)
      .stroke();
    doc
      .save()
      .moveTo(w / 2, 166)
      .lineTo(w / 2 + 5, 171)
      .lineTo(w / 2, 176)
      .lineTo(w / 2 - 5, 171)
      .closePath()
      .fill(GOLD)
      .restore();

    // Recipient Section
    doc
      .fillColor(SLATE_MUTED)
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .text("THIS IS PROUDLY PRESENTED TO", 0, 186, {
        align: "center",
        characterSpacing: 2,
      });

    doc
      .fillColor(NAVY)
      .font("Helvetica-Bold")
      .fontSize(29)
      .text(studentName, 70, 204, { align: "center", width: w - 140 });

    doc
      .moveTo(w / 2 - 170, 240)
      .lineTo(w / 2 + 170, 240)
      .lineWidth(0.9)
      .strokeColor("#CBD5E1")
      .stroke();

    // Student ID Pill
    const pillW = 196;
    const pillX = w / 2 - pillW / 2;
    doc
      .roundedRect(pillX, 247, pillW, 20, 10)
      .fillAndStroke("#EFF6FF", "#BFDBFE");
    doc
      .fillColor(ROYAL_BLUE)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(`Student ID: ${studentId}`, pillX, 252.5, {
        width: pillW,
        align: "center",
      });

    // Citation & Programme
    doc
      .fillColor(SLATE_DARK)
      .font("Helvetica")
      .fontSize(12)
      .text(
        "for successfully completing the practical training & internship programme in",
        70,
        280,
        { align: "center", width: w - 140 },
      );

    doc
      .fillColor(NAVY)
      .font("Helvetica-Bold")
      .fontSize(18.5)
      .text(programmeTitle, 70, 302, { align: "center", width: w - 140 });

    doc
      .fillColor(TEAL)
      .font("Helvetica-Bold")
      .fontSize(11.5)
      .text(`Domain: ${internshipDomain}`, 70, 332, {
        align: "center",
        width: w - 140,
      });

    const formattedIssueDate = new Date(issueDate).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    let durationLine = `Issued on ${formattedIssueDate}`;
    if (startDate && endDate) {
      const s = new Date(startDate).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      const e = new Date(endDate).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      durationLine = `Programme Period: ${s} – ${e}   |   Issued on ${formattedIssueDate}`;
    }

    doc
      .fillColor(SLATE_MUTED)
      .font("Helvetica")
      .fontSize(10.5)
      .text(durationLine, 70, 354, { align: "center", width: w - 140 });

    // Subtle Footer Separator
    doc
      .moveTo(76, 392)
      .lineTo(w - 76, 392)
      .lineWidth(0.75)
      .strokeColor("#E2E8F0")
      .stroke();

    // Footer Left: Authorized Signature
    if (signaturePath) {
      try {
        doc.image(signaturePath, 100, 422, {
          fit: [150, 50],
          align: "center",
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
        .fontSize(20)
        .text(signatoryName, 76, 444, {
          width: 200,
          align: "center",
        });

      doc
        .save()
        .moveTo(116, 470)
        .bezierCurveTo(155, 464, 195, 473, 236, 467)
        .lineWidth(1.1)
        .strokeColor(ROYAL_BLUE)
        .stroke()
        .restore();
    }

    doc
      .moveTo(76, 480)
      .lineTo(276, 480)
      .lineWidth(1)
      .strokeColor("#94A3B8")
      .stroke();

    doc
      .fillColor(NAVY)
      .font("Helvetica-Bold")
      .fontSize(11.5)
      .text(signatoryName, 76, 488, { width: 200, align: "center" });

    doc
      .fillColor(SLATE_MUTED)
      .font("Helvetica")
      .fontSize(9.5)
      .text(signatoryTitle, 76, 505, { width: 200, align: "center" });

    // Footer Center: Gold Official Seal & Certificate ID
    const sealX = w / 2;
    const sealY = 436;
    doc.circle(sealX, sealY, 24).lineWidth(2).fillAndStroke("#FEF9E7", GOLD);
    doc.circle(sealX, sealY, 19).lineWidth(0.8).strokeColor(NAVY).stroke();
    doc
      .fillColor(NAVY)
      .font("Helvetica-Bold")
      .fontSize(6.5)
      .text("OFFICIAL", sealX - 20, sealY - 7, { width: 40, align: "center" });
    doc
      .fillColor(ROYAL_BLUE)
      .font("Helvetica-Bold")
      .fontSize(7)
      .text("VERIFIED", sealX - 20, sealY + 1, { width: 40, align: "center" });

    doc
      .fillColor(SLATE_MUTED)
      .font("Helvetica-Bold")
      .fontSize(8.5)
      .text("CERTIFICATE ID", 282, 470, {
        width: w - 564,
        align: "center",
        characterSpacing: 1.2,
      });

    doc
      .fillColor(ROYAL_BLUE)
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(certificateId, 282, 484, {
        width: w - 564,
        align: "center",
      });

    doc
      .fillColor(SLATE_MUTED)
      .font("Helvetica")
      .fontSize(8)
      .text(`Verify at: ${verificationUrl}`, 282, 504, {
        width: w - 564,
        align: "center",
      });

    // Footer Right: QR Code Card
    doc
      .roundedRect(w - 172, 418, 96, 96, 8)
      .lineWidth(1)
      .fillAndStroke("#FFFFFF", "#CBD5E1");
    doc.image(qrBuffer, w - 166, 424, { width: 84, height: 84 });
    doc
      .fillColor(SLATE_MUTED)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text("Scan to verify", w - 172, 520, {
        width: 96,
        align: "center",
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
