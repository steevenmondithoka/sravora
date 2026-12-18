import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------------------------------------------------------------------------
// Asset lookup (put the image files in backend/assets/)
//   - sravora_technologies_full_transparent.png  (already used by certificates)
//   - msme_logo.png                              (NEW - add this file)
//   - signature.png                              (optional, already supported)
// ---------------------------------------------------------------------------
function firstExisting(candidates) {
  return candidates.find((c) => c && fs.existsSync(c)) || null;
}

export function getSravoraLogoPath() {
  return firstExisting([
    process.env.CERTIFICATE_LOGO_PATH,
    path.resolve(
      __dirname,
      "../../assets/sravora_technologies_full_transparent.png",
    ),
    path.resolve(__dirname, "../../assets/logo.png"),
  ]);
}

export function getMsmeLogoPath() {
  return firstExisting([
    process.env.MSME_LOGO_PATH,
    path.resolve(__dirname, "../../assets/msme_logo.png"),
    path.resolve(__dirname, "../../assets/msme_logo.jpg"),
  ]);
}

function getSignaturePath() {
  return firstExisting([
    process.env.CERTIFICATE_SIGNATURE_PATH,
    path.resolve(__dirname, "../../assets/signature.png"),
    path.resolve(__dirname, "../../assets/signature.jpg"),
  ]);
}

const NAVY = "#0A1230";
const ELECTRIC = "#526BFF";
const TEXT = "#1F2937";
const MUTED = "#6B7280";
const BORDER = "#E5E7EB";

function fmtDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function buildOfferReference(student) {
  // e.g. STU000123 -> SRV/OFR/STU000123
  return `SRV/OFR/${student.studentId}`;
}

function drawImageSafe(doc, file, x, y, opts) {
  if (!file) return false;
  try {
    doc.image(file, x, y, opts);
    return true;
  } catch (err) {
    console.warn("[OfferLetter] Could not render image:", file, err.message);
    return false;
  }
}

/**
 * Builds the internship offer letter PDF and resolves with a Buffer.
 *
 * @param {object} p
 * @param {object} p.student        StudentProfile (fullName, studentId, college, degree,
 *                                  academicYear, internshipDomain, startDate, endDate, enrollmentDate)
 * @param {object} [p.programme]    Internship doc (title, duration, trainingFormat, programmeFee)
 * @param {string} [p.mentorName]
 */
export function generateOfferLetterPdfBuffer({
  student,
  programme = null,
  mentorName = "",
}) {
  const sravoraLogo = getSravoraLogoPath();
  const msmeLogo = getMsmeLogoPath();
  const signature = getSignaturePath();

  const udyam = (process.env.MSME_UDYAM_NUMBER || "").trim();
  const companyAddress = (
    process.env.COMPANY_ADDRESS || "Hyderabad, Telangana, India"
  ).trim();
  const companyEmail = (
    process.env.COMPANY_EMAIL || "hello@sravoratechnologies.com"
  ).trim();
  const companyPhone = (process.env.COMPANY_PHONE || "+91 7893834064").trim();
  const signatoryName =
    (process.env.CERTIFICATE_SIGNATORY_NAME || "").trim() ||
    "Steeven Mondithoka";
  const signatoryTitle =
    (process.env.CERTIFICATE_SIGNATORY_TITLE || "").trim() ||
    "Founder & CEO, SRAVORA Technologies";

  const programmeTitle = programme?.title || student.internshipDomain;
  const duration = programme?.duration || "";
  const mode =
    programme?.trainingFormat && programme.trainingFormat !== "To be announced"
      ? programme.trainingFormat
      : "";
  const fee = programme?.programmeFee?.amount;
  const feeText =
    typeof fee === "number"
      ? `${programme.programmeFee.currency || "INR"} ${fee.toLocaleString("en-IN")}`
      : "";

  const issueDate = fmtDate(student.enrollmentDate || new Date());
  const startDate = fmtDate(student.startDate);
  const endDate = fmtDate(student.endDate);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
      info: {
        Title: `Offer Letter - ${student.fullName}`,
        Author: "SRAVORA Technologies",
      },
    });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const left = doc.page.margins.left;
    const right = doc.page.width - doc.page.margins.right;
    const contentWidth = right - left;

    // ---- Top accent bar --------------------------------------------------
    doc.rect(0, 0, doc.page.width, 8).fill(ELECTRIC);

    // ---- Letterhead: SRAVORA logo (left) + MSME logo (right) -------------
    const headerY = 28;
    const drewSravora = drawImageSafe(doc, sravoraLogo, left, headerY, {
      fit: [190, 46],
    });
    if (!drewSravora) {
      doc
        .font("Helvetica-Bold")
        .fontSize(20)
        .fillColor(NAVY)
        .text("SRAVORA Technologies", left, headerY + 10);
    }
    drawImageSafe(doc, msmeLogo, right - 90, headerY - 2, {
      fit: [90, 50],
      align: "right",
    });

    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor(MUTED)
      .text(
        [companyAddress, companyEmail, companyPhone]
          .filter(Boolean)
          .join("  |  "),
        left,
        headerY + 56,
        { width: contentWidth },
      );
    if (udyam) {
      doc.text(
        `Udyam Registration No.: ${udyam}  (MSME Registered)`,
        left,
        doc.y + 1,
        {
          width: contentWidth,
        },
      );
    }

    doc
      .moveTo(left, doc.y + 8)
      .lineTo(right, doc.y + 8)
      .lineWidth(1)
      .strokeColor(BORDER)
      .stroke();

    // ---- Title -----------------------------------------------------------
    doc
      .font("Helvetica-Bold")
      .fontSize(18)
      .fillColor(NAVY)
      .text("INTERNSHIP OFFER LETTER", left, doc.y + 16, {
        width: contentWidth,
        align: "center",
        characterSpacing: 1,
      });

    // ---- Ref / date ------------------------------------------------------
    const metaY = doc.y + 12;
    doc.font("Helvetica").fontSize(10).fillColor(TEXT);
    doc.text(`Ref No: ${buildOfferReference(student)}`, left, metaY);
    doc.text(`Date: ${issueDate}`, left, metaY, {
      width: contentWidth,
      align: "right",
    });

    // ---- Addressee -------------------------------------------------------
    doc.moveDown(1.6);
    doc.font("Helvetica-Bold").fontSize(11).text(student.fullName, left);
    doc.font("Helvetica").fontSize(10).fillColor(MUTED);
    const eduLine = [student.degree, student.academicYear]
      .filter(Boolean)
      .join(", ");
    if (eduLine) doc.text(eduLine);
    if (student.college) doc.text(student.college);
    doc.text(`Student ID: ${student.studentId}`);

    // ---- Body ------------------------------------------------------------
    doc.moveDown(1.2).fillColor(TEXT).font("Helvetica").fontSize(10.5);
    doc.text(`Dear ${student.fullName.split(" ")[0]},`, left);
    doc.moveDown(0.6);
    doc.text(
      `We are pleased to offer you a place in the ${programmeTitle} programme (internship & training) at SRAVORA Technologies, in the ${student.internshipDomain} domain. Your enrollment has been confirmed and the terms of your internship are set out below.`,
      { width: contentWidth, align: "justify", lineGap: 2 },
    );

    // ---- Terms table -----------------------------------------------------
    doc.moveDown(0.9);
    const rows = [
      ["Programme", programmeTitle],
      ["Domain", student.internshipDomain],
      ["Start date", startDate],
      ["End date", endDate],
      ["Duration", duration],
      ["Mode", mode],
      ["Assigned mentor", mentorName],
      ["Programme fee", feeText],
    ].filter(([, v]) => v);

    const labelW = 130;
    let y = doc.y;
    rows.forEach(([label, value], i) => {
      const rowH = 20;
      if (i % 2 === 0) {
        doc.rect(left, y, contentWidth, rowH).fill("#F5F7FF");
      }
      doc
        .fillColor(MUTED)
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .text(label.toUpperCase(), left + 12, y + 6, { width: labelW });
      doc
        .fillColor(NAVY)
        .font("Helvetica")
        .fontSize(10.5)
        .text(String(value), left + labelW + 20, y + 5, {
          width: contentWidth - labelW - 32,
        });
      y += rowH;
    });
    doc.x = left;
    doc.y = y + 14;

    // ---- Terms -----------------------------------------------------------
    doc
      .fillColor(TEXT)
      .font("Helvetica-Bold")
      .fontSize(10.5)
      .text("Terms & expectations", left);
    doc.moveDown(0.3).font("Helvetica").fontSize(9.5);
    [
      "You will work on assigned tasks and milestones through the SRAVORA Student Portal and complete them within the stated timelines.",
      "You are expected to maintain professional conduct, attend scheduled sessions and keep your mentor updated on progress.",
      "All project work, code and materials shared during the programme are confidential and remain the property of SRAVORA Technologies unless agreed otherwise in writing.",
      "A certificate of completion will be issued on successful completion of the programme and its requirements.",
      "SRAVORA Technologies may withdraw this offer or end the internship in case of misconduct or sustained non-participation.",
    ].forEach((t, i) => {
      doc.text(`${i + 1}.  ${t}`, left, doc.y, {
        width: contentWidth,
        align: "justify",
        lineGap: 1.5,
        indent: 0,
      });
      doc.moveDown(0.25);
    });

    doc.moveDown(0.6);
    doc.text(
      "Your Student Portal login details are shared in the email that accompanied this letter. We are glad to have you on board and look forward to a rewarding learning journey with you.",
      left,
      doc.y,
      { width: contentWidth, align: "justify", lineGap: 2 },
    );

    // ---- Signature block (keep it on page 1 when possible) ---------------
    if (doc.y > doc.page.height - 125) doc.addPage();
    doc.moveDown(0.8);
    doc
      .font("Helvetica")
      .fontSize(10.5)
      .fillColor(TEXT)
      .text("Warm regards,", left);
    const sigY = doc.y + 4;
    drawImageSafe(doc, signature, left, sigY, { fit: [120, 36] });
    doc.y = sigY + 40;
    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(NAVY)
      .text(signatoryName, left);
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor(MUTED)
      .text(signatoryTitle, left);

    // ---- Footer ----------------------------------------------------------
    // The footer sits inside the bottom margin; zero it so PDFKit doesn't
    // add an empty extra page for it.
    doc.page.margins.bottom = 0;
    const footY = doc.page.height - 48;
    doc
      .moveTo(left, footY - 8)
      .lineTo(right, footY - 8)
      .lineWidth(0.7)
      .strokeColor(BORDER)
      .stroke();
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(MUTED)
      .text(
        "This is a computer-generated offer letter issued by SRAVORA Technologies.",
        left,
        footY,
        { width: contentWidth, align: "center", lineBreak: false },
      );

    doc.end();
  });
}
