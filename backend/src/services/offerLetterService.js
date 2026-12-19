import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// MSME / Udyam registration number (can be overridden with MSME_UDYAM_NUMBER)
export const DEFAULT_UDYAM_NUMBER = "UDYAM-AP-13-0108211";
export function getUdyamNumber() {
  return (process.env.MSME_UDYAM_NUMBER || "").trim() || DEFAULT_UDYAM_NUMBER;
}

// ---------------------------------------------------------------------------
// Asset lookup (put the image files in backend/assets/)
//   - sravora_technologies_full_transparent.png  (already used by certificates)
//   - msme_logo.png                              (add this file)
//   - signature.png                              (optional)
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
const BORDER = "#D1D5DB";
const TINT = "#F5F7FF";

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

const BLUE = "#0F4C97";
const BLACK = "#111111";
const NAVY_BAND = "#0A1230";
const ACCENT = "#526BFF";

/**
 * Builds the internship offer letter PDF (reference-style layout) and
 * resolves with a Buffer.
 */
export function generateOfferLetterPdfBuffer({
  student,
  programme = null,
  mentorName = "",
}) {
  const sravoraLogo = getSravoraLogoPath();
  const signature = getSignaturePath();

  const udyam = getUdyamNumber();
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
    (process.env.CERTIFICATE_SIGNATORY_TITLE || "").trim() || "Founder & CEO";

  const programmeTitle = programme?.title || student.internshipDomain;
  const duration = programme?.duration || "";
  const mode =
    programme?.trainingFormat && programme.trainingFormat !== "To be announced"
      ? programme.trainingFormat
      : "";

  const issueDate = fmtDate(student.enrollmentDate || new Date());
  const startDate = fmtDate(student.startDate);
  const endDate = fmtDate(student.endDate);
  const firstName = String(student.fullName || "").split(" ")[0];

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 44,
      info: {
        Title: `Internship Offer Letter - ${student.fullName}`,
        Author: "SRAVORA Technologies",
      },
    });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const W = doc.page.width;
    const H = doc.page.height;
    const left = 44;
    const right = W - 44;
    const cw = right - left;

    // ---- Header: navy band so the transparent/white SRAVORA logo is visible
    const bandH = 84;
    doc.rect(0, 0, W, bandH).fill(NAVY_BAND);
    doc.rect(0, bandH, W, 3).fill(ACCENT);
    if (!drawImageSafe(doc, sravoraLogo, left, 16, { fit: [210, 52] })) {
      doc
        .font("Helvetica-Bold")
        .fontSize(20)
        .fillColor("#FFFFFF")
        .text("SRAVORA Technologies", left, 30, { lineBreak: false });
    }
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#C9D1F2")
      .text(
        `${companyAddress}\n${companyEmail}  |  ${companyPhone}`,
        left,
        28,
        { width: cw, align: "right" },
      );

    // ---- Big blue title ---------------------------------------------------
    doc
      .font("Helvetica-Bold")
      .fontSize(32)
      .fillColor(BLUE)
      .text("Internship Offer Letter", left, bandH + 24, {
        width: cw,
        align: "center",
        lineBreak: false,
      });

    // ---- Body helpers (reference style: bold, justified, black) ---------
    const body = (text, opts = {}) => {
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(BLACK)
        .text(text, left, doc.y, {
          width: cw,
          align: "justify",
          lineGap: 1.5,
          ...opts,
        });
    };
    const gap = (n = 0.7) => doc.moveDown(n);

    doc.y = bandH + 74;

    // Date + addressee block
    body(
      [
        issueDate,
        student.fullName,
        [student.degree, student.academicYear].filter(Boolean).join(", "),
        student.college,
        `Student ID: ${student.studentId}   |   Ref. No.: ${buildOfferReference(student)}`,
      ]
        .filter(Boolean)
        .join("\n"),
      { align: "left" },
    );

    gap();
    body(
      `Dear ${firstName},\nWe are delighted to extend an offer to you for the position of ${programmeTitle} Intern at SRAVORA Technologies. After carefully considering your application and profile, we believe that your skills, enthusiasm, and potential will contribute greatly to our team and provide you with valuable learning opportunities.`,
    );

    gap();
    body(
      [
        `Position Details: Internship Position: ${programmeTitle}`,
        `Domain/Team: ${student.internshipDomain}`,
        `Start Date: ${startDate || "To be announced"}   End Date: ${endDate || "To be announced"}`,
        duration ? `Duration: ${duration}` : "",
        mode
          ? `Mode/Location: ${mode} (${companyAddress})`
          : `Location: ${companyAddress}`,
      ]
        .filter(Boolean)
        .join("\n"),
      { align: "left" },
    );

    gap();
    body(
      "Internship Stipend/Compensation: This is a learning-focused training and internship programme and is unpaid. Upon successful completion you will receive a certificate of completion from SRAVORA Technologies.",
    );

    gap();
    body(
      `Internship Responsibilities: During your internship, you will work on assigned tasks, assessments and real-world projects in the ${student.internshipDomain} domain through the SRAVORA Student Portal. These responsibilities are designed to give you a practical understanding of the industry, strengthen your skills, and help you build a strong portfolio.`,
    );

    gap();
    body(
      `Internship Supervisor/Mentor: ${
        mentorName
          ? `You will be reporting to ${mentorName}, your assigned mentor.`
          : "You will be assigned a mentor."
      } They will guide and support you throughout your internship, providing feedback, mentorship, and opportunities for growth. You will have regular check-ins to discuss your progress and address any questions.`,
    );

    gap();
    body(
      "Internship Benefits: As an intern at SRAVORA Technologies, you will have access to the Student Portal, mentor guidance, hands-on project experience, and a certificate of completion.",
    );

    gap();
    body(
      "Confidentiality and Non-Disclosure: You are required to protect the confidential and proprietary information you may have access to during your internship. All project work and materials remain the property of SRAVORA Technologies unless agreed otherwise in writing.",
    );

    gap();
    body(
      `Internship Offer Acceptance: Your Student Portal login details are shared in the email that accompanied this letter. Please confirm your acceptance by replying to that email, or reach out to ${companyEmail} / ${companyPhone} if you have any questions or need further clarification.`,
    );

    gap();
    body(
      "We are excited to welcome you to our team and look forward to a mutually beneficial and successful internship experience. Congratulations once again on your selection, and we believe that this opportunity will be an enriching step towards your professional growth.",
    );

    gap();
    body(
      "Thank you for choosing SRAVORA Technologies. We are confident that your contributions will be valuable, and we are excited to have you on board.",
    );

    // ---- Sign-off -----------------------------------------------------
    gap(0.8);
    body("Sincerely,", { align: "left" });
    const sigY = doc.y + 2;
    drawImageSafe(doc, signature, left, sigY, { fit: [110, 30] });
    doc.y = sigY + 32;
    body(
      [
        signatoryName,
        signatoryTitle,
        "SRAVORA Technologies",
        `${companyEmail}  |  ${companyPhone}`,
      ].join("\n"),
      { align: "left" },
    );

    // ---- Footer (like the reference's website line) -----------------------
    doc.page.margins.bottom = 0;
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(BLUE)
      .text(
        `MSME Registered  |  Udyam Registration No.: ${udyam}`,
        left,
        H - 34,
        { width: cw, align: "center", lineBreak: false },
      );

    doc.end();
  });
}
