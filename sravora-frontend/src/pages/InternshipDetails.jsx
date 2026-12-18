import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Code2,
  Copy,
  CreditCard,
  Download,
  FileText,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Info,
  Layers,
  Layout,
  Loader2,
  Megaphone,
  MonitorSmartphone,
  PenTool,
  QrCode,
  Server,
  ShieldCheck,
  Sparkles,
  Tag,
  Upload,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import Reveal from "../components/ui/Reveal.jsx";
import Button from "../components/ui/Button.jsx";
import { apiFetchBlob, apiRequest } from "../services/apiClient.js";
import * as internshipData from "../data/internships.js";

const participantBenefits = internshipData.participantBenefits || [
  "Hands-on project experience",
  "Practical technical training",
  "Mentorship and guidance",
  "Industry-relevant skills",
  "Project-based learning",
  "Certificate upon successful completion",
];

const initialForm = {
  fullName: "",
  email: "",
  phone: "",
  college: "",
  degree: "",
  academicYear: "",
  programmeId: "",
  domain: "",
  skills: "",
  motivation: "",
  paymentTransactionId: "",
};

// 16px on mobile avoids Safari focus zoom, 14px on sm+
const inputClass =
  "mt-1.5 w-full min-w-0 rounded-xl border border-white/15 bg-[#05070C] px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-white/35 outline-none transition focus:border-electric focus:ring-2 focus:ring-electric/25 aria-[invalid=true]:border-red-500";

const sectionNavLinks = [
  ["overview", "Overview"],
  ["curriculum", "Curriculum"],
  ["brochure", "Brochure"],
  ["apply-form", "Apply Now"],
];

// [number, short label (mobile), long label (sm+)]
const progressSteps = [
  ["1", "Details", "Details & Resume"],
  ["2", "Payment", "Fee & Payment Proof"],
];

function getDomainIcon(domain = "") {
  const d = domain.toLowerCase();
  if (d.includes("front")) return Layout;
  if (d.includes("back")) return Server;
  if (d.includes("full")) return Layers;
  if (d.includes("ui") || d.includes("ux") || d.includes("design"))
    return PenTool;
  if (d.includes("market")) return Megaphone;
  if (d.includes("web")) return Globe;
  return Code2;
}

function SpotlightPanel({ children, className = "" }) {
  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      onMouseMove={handleMove}
      className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0A0F1C]/90 transition-all duration-300 hover:border-electric/50 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(340px circle at var(--mx, 50%) var(--my, 50%), rgba(82, 107, 255, 0.16), rgba(0, 175, 196, 0.06) 45%, transparent 75%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

function validateStepOne(values, resumeFile) {
  const errs = {};
  if (!values.fullName.trim() || values.fullName.trim().length < 2) {
    errs.fullName = "Please enter your full name.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errs.email = "Please enter a valid email address.";
  }
  if (!/^\+?[\d\s\-()]{7,20}$/.test(values.phone.trim())) {
    errs.phone = "Please enter a valid phone number.";
  }
  if (!values.college.trim() || values.college.trim().length < 2) {
    errs.college = "Please enter your college or university.";
  }
  if (!values.degree.trim() || values.degree.trim().length < 2) {
    errs.degree = "Please enter your degree.";
  }
  if (!values.academicYear.trim()) {
    errs.academicYear = "Please enter your current year of study.";
  }
  if (!values.domain) {
    errs.domain = "Please select your preferred internship programme.";
  }
  if (!values.skills.trim() || values.skills.trim().length < 2) {
    errs.skills = "Please list your technical skills.";
  }
  if (!resumeFile) {
    errs.resume = "Please select a resume file (PDF, DOC, or DOCX).";
  } else if (!/\.(pdf|docx?)$/i.test(resumeFile.name)) {
    errs.resume = "Supported formats: PDF, DOC, or DOCX.";
  } else if (resumeFile.size > 5 * 1024 * 1024) {
    errs.resume = "File size must be 5 MB or smaller.";
  }
  if (!values.motivation.trim() || values.motivation.trim().length < 20) {
    errs.motivation =
      "Please write at least 20 characters about why you want to join SRAVORA.";
  }
  return errs;
}

function validateStepTwo(paymentFile) {
  const errs = {};
  if (!paymentFile) {
    errs.paymentScreenshot =
      "Please upload a screenshot of your completed payment.";
  } else if (!/\.(png|jpe?g|webp)$/i.test(paymentFile.name)) {
    errs.paymentScreenshot = "Supported formats: PNG, JPG, JPEG, or WEBP.";
  } else if (paymentFile.size > 5 * 1024 * 1024) {
    errs.paymentScreenshot = "Screenshot size must be 5 MB or smaller.";
  }
  return errs;
}

export default function InternshipDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  const [programme, setProgramme] = useState(null);
  const [allProgrammes, setAllProgrammes] = useState([]);
  const [siteSettings, setSiteSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeSection, setActiveSection] = useState("overview");

  const [downloadingBrochure, setDownloadingBrochure] = useState(false);
  const [brochureDownloaded, setBrochureDownloaded] = useState(false);
  const [brochureError, setBrochureError] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);

  // Application Form State
  const [step, setStep] = useState(1);
  const [formValues, setFormValues] = useState(initialForm);
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeDragging, setResumeDragging] = useState(false);
  const [paymentFile, setPaymentFile] = useState(null);
  const [paymentDragging, setPaymentDragging] = useState(false);
  const [paymentPreviewUrl, setPaymentPreviewUrl] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedData, setSubmittedData] = useState(null);

  useSeo(
    programme ? `${programme.title} | Internship` : "Internship Details",
    programme?.description ||
      "Explore programme curriculum, download brochure, and apply for the SRAVORA Technologies Internship Programme.",
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    setSubmittedData(null);
    setStep(1);
    setErrors({});
    setSubmitError("");
    setBrochureError("");
    setBrochureDownloaded(false);

    Promise.all([
      apiRequest(`/internships/public/${encodeURIComponent(id)}`),
      apiRequest("/internships/public").catch(() => null),
      apiRequest("/public/settings").catch(() => null),
    ])
      .then(([detailRes, listRes, setRes]) => {
        if (!active) return;
        const prog = detailRes?.data?.internship;
        setProgramme(prog || null);
        setAllProgrammes(listRes?.data?.internships || (prog ? [prog] : []));
        setSiteSettings(setRes?.data?.settings || null);

        if (prog) {
          setFormValues((prev) => ({
            ...prev,
            programmeId: prog._id,
            domain: prog.domain,
          }));
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err.userMessage || "Internship programme could not be found.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    return () => {
      if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    };
  }, [paymentPreviewUrl]);

  useEffect(() => {
    if (loading || !programme || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    const els = sectionNavLinks
      .map(([secId]) => document.getElementById(secId))
      .filter(Boolean);
    if (!els.length) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [loading, programme]);

  const handleDownloadBrochure = async () => {
    if (!programme) return;
    setBrochureError("");
    setDownloadingBrochure(true);
    try {
      const blob = await apiFetchBlob(
        `/internships/public/${programme._id}/brochure`,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeTitle = String(programme.title || "Internship")
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      a.href = url;
      a.download =
        programme.brochureOriginalName || `SRAVORA-${safeTitle}-Brochure.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setBrochureDownloaded(true);
      setTimeout(() => setBrochureDownloaded(false), 3500);
    } catch (err) {
      setBrochureError(
        err.userMessage || "Unable to download the brochure right now.",
      );
    } finally {
      setDownloadingBrochure(false);
    }
  };

  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleFieldChange = (field) => (e) => {
    const value = e.target.value;
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleProgrammeSwitch = (e) => {
    const nextId = e.target.value;
    if (nextId && nextId !== id) {
      navigate(`/internships/${nextId}`);
    }
  };

  const acceptResumeFile = (file) => {
    if (!file) return;
    setResumeFile(file);
    if (errors.resume) {
      setErrors((prev) => ({ ...prev, resume: undefined }));
    }
  };

  const acceptPaymentFile = (file) => {
    if (!file) return;
    setPaymentFile(file);
    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    setPaymentPreviewUrl(URL.createObjectURL(file));
    if (errors.paymentScreenshot) {
      setErrors((prev) => ({ ...prev, paymentScreenshot: undefined }));
    }
  };

  const handleNextToPayment = (e) => {
    e.preventDefault();
    setSubmitError("");
    const stepOneErrors = validateStepOne(formValues, resumeFile);
    if (Object.keys(stepOneErrors).length > 0) {
      setErrors(stepOneErrors);
      return;
    }
    setErrors({});
    setStep(2);
    scrollToSection("apply-form");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const stepOneErrors = validateStepOne(formValues, resumeFile);
    if (Object.keys(stepOneErrors).length > 0) {
      setErrors(stepOneErrors);
      setStep(1);
      return;
    }

    const stepTwoErrors = validateStepTwo(paymentFile);
    if (Object.keys(stepTwoErrors).length > 0) {
      setErrors(stepTwoErrors);
      return;
    }

    const payload = new FormData();
    payload.append("applicantName", formValues.fullName.trim());
    payload.append("email", formValues.email.trim());
    payload.append("phone", formValues.phone.trim());
    payload.append("college", formValues.college.trim());
    payload.append("degree", formValues.degree.trim());
    payload.append("academicYear", formValues.academicYear.trim());
    payload.append("preferredDomain", formValues.domain);
    if (formValues.programmeId) {
      payload.append("internshipProgramme", formValues.programmeId);
    }
    payload.append("skills", formValues.skills.trim());
    payload.append("motivation", formValues.motivation.trim());
    payload.append(
      "paymentTransactionId",
      formValues.paymentTransactionId.trim(),
    );
    payload.append("resume", resumeFile);
    payload.append("paymentScreenshot", paymentFile);

    setSubmitting(true);
    try {
      const res = await apiRequest("/applications", {
        method: "POST",
        body: payload,
        isFormData: true,
      });

      setSubmittedData({
        applicationRefId: res.data.application.applicationRefId,
        fullName: res.data.application.applicantName,
        domain: res.data.application.preferredDomain,
        email: formValues.email.trim(),
      });
      setFormValues({
        ...initialForm,
        programmeId: programme?._id || "",
        domain: programme?.domain || "",
      });
      setResumeFile(null);
      setPaymentFile(null);
      if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
      setPaymentPreviewUrl("");
      setErrors({});
      scrollToSection("apply-form");
    } catch (err) {
      setSubmitError(
        err.userMessage || "Failed to submit application. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormValues({
      ...initialForm,
      programmeId: programme?._id || "",
      domain: programme?.domain || "",
    });
    setResumeFile(null);
    setPaymentFile(null);
    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    setPaymentPreviewUrl("");
    setErrors({});
    setSubmitError("");
    setSubmittedData(null);
    setStep(1);
  };

  const copyUpi = () => {
    if (!siteSettings?.paymentUpiId) return;
    navigator.clipboard.writeText(siteSettings.paymentUpiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const copyRefId = () => {
    if (!submittedData?.applicationRefId) return;
    navigator.clipboard.writeText(submittedData.applicationRefId);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 bg-[#05070C] text-white">
        <Loader2 className="h-7 w-7 animate-spin text-cyan" />
        <p className="text-sm text-white/65">Loading internship programme…</p>
      </div>
    );
  }

  if (loadError || !programme) {
    return (
      <section className="section bg-[#05070C] text-white">
        <div className="container-x max-w-2xl text-center">
          <AlertCircle className="mx-auto h-11 w-11 text-red-400" />
          <h1 className="mt-4 text-2xl font-extrabold sm:text-3xl">
            Internship Programme Not Found
          </h1>
          <p className="mt-3 text-white/65">
            {loadError || "This internship programme may have closed or moved."}
          </p>
          <Button to="/careers#internships" className="mt-8">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Internships</span>
          </Button>
        </div>
      </section>
    );
  }

  const DomainIcon = getDomainIcon(programme.domain);
  const hasFee = programme.programmeFee?.amount != null;
  const feeDisplay = hasFee
    ? `${programme.programmeFee.currency || "INR"} ${programme.programmeFee.amount}`
    : programme.programmeFee?.feeNote || "Shared prior to enrollment";

  const highlights =
    programme.learningObjectives?.length > 0
      ? programme.learningObjectives
      : participantBenefits;

  const scannerImageSrc =
    siteSettings?.paymentScannerUrl ||
    siteSettings?.generatedUpiQrDataUrl ||
    "";

  const applicationsPaused =
    siteSettings && siteSettings.allowInternshipApplications === false;

  const brochureIncludes = [
    "Complete track overview & learning outcomes",
    "Cohort duration, schedule & training format",
    "Programme fee & step-by-step enrollment guide",
    "Eligibility & QR-verified certification info",
  ];

  const motivationLength = formValues.motivation.trim().length;

  return (
    <div className="overflow-x-clip bg-[#05070C] pb-24 text-white lg:pb-0">
      {/* ───────── Cinematic Hero Banner ───────── */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#04060A]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.055]"
          style={{
            backgroundImage:
              "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
            backgroundSize: "54px 54px",
          }}
        />
        <div
          aria-hidden="true"
          className="aurora pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-electric/30 blur-[125px]"
        />
        <div
          aria-hidden="true"
          className="aurora pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-cyan/20 blur-[110px]"
        />

        <div className="container-x relative py-10 sm:py-16 lg:py-20">
          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="mb-5 text-xs text-white/55 sm:mb-6 sm:text-sm"
          >
            <ol className="flex flex-wrap items-center gap-1">
              <li>
                <Link className="transition-colors hover:text-white" to="/">
                  Home
                </Link>
              </li>
              <li className="flex items-center gap-1">
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <Link
                  className="transition-colors hover:text-white"
                  to="/careers"
                >
                  Careers
                </Link>
              </li>
              <li className="flex items-center gap-1">
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <Link
                  className="transition-colors hover:text-white"
                  to="/careers#internships"
                >
                  Internships
                </Link>
              </li>
              <li className="flex min-w-0 items-center gap-1">
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span
                  aria-current="page"
                  className="max-w-[11rem] truncate font-medium text-white min-[400px]:max-w-[14rem] sm:max-w-none"
                >
                  {programme.title}
                </span>
              </li>
            </ol>
          </nav>

          <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            {/* Hero Left */}
            <motion.div
              className="min-w-0"
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-cyan/35 bg-cyan/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan sm:px-3.5 sm:text-[11px] sm:tracking-[0.18em]">
                  <GraduationCap
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate">{programme.domain}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-white/80">
                  <MonitorSmartphone
                    className="h-3.5 w-3.5 shrink-0 text-cyan"
                    aria-hidden="true"
                  />
                  <span>{programme.trainingFormat || "Online"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-white/80">
                  <CalendarClock
                    className="h-3.5 w-3.5 shrink-0 text-cyan"
                    aria-hidden="true"
                  />
                  <span>{programme.duration || "Duration TBA"}</span>
                </span>
              </div>

              <h1 className="mt-5 break-words text-[1.75rem] font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
                {programme.title}
              </h1>

              <p className="mt-4 max-w-2xl break-words text-sm leading-relaxed text-white/75 sm:text-base lg:text-lg">
                {programme.description}
              </p>

              {/* Quick Key Metrics Bar */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-lg sm:grid-cols-3">
                <div className="col-span-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 sm:col-span-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/45">
                    Programme Fee
                  </p>
                  <p className="mt-1 break-words text-sm font-extrabold text-cyan sm:truncate sm:text-base">
                    {feeDisplay}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/45">
                    Duration
                  </p>
                  <p className="mt-1 truncate text-sm font-bold text-white sm:text-base">
                    {programme.duration || "TBA"}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/45">
                    Outcome
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-white sm:text-base">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-cyan" />
                    <span className="truncate">Verified Cert</span>
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
                <Button
                  type="button"
                  onClick={() => scrollToSection("apply-form")}
                  className="group relative w-full overflow-hidden shadow-lg shadow-electric/35 sm:w-auto"
                >
                  <span
                    aria-hidden="true"
                    className="shimmer-sweep absolute inset-0"
                  />
                  <span className="relative">Proceed to Application Form</span>
                  <ArrowRight className="relative h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>

                <Button
                  type="button"
                  variant="onDark"
                  disabled={downloadingBrochure}
                  onClick={handleDownloadBrochure}
                  className="w-full sm:w-auto"
                >
                  {downloadingBrochure ? (
                    <Loader2 className="h-4 w-4 animate-spin text-cyan" />
                  ) : brochureDownloaded ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Download className="h-4 w-4 text-cyan" />
                  )}
                  <span>
                    {downloadingBrochure
                      ? "Preparing PDF…"
                      : brochureDownloaded
                        ? "Brochure Downloaded"
                        : "Download Brochure (PDF)"}
                  </span>
                </Button>
              </div>

              {brochureError && (
                <p className="mt-3 text-xs text-red-300">{brochureError}</p>
              )}
            </motion.div>

            {/* Hero Right: Poster / Visual Showcase Card */}
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="relative min-w-0"
            >
              <div
                aria-hidden="true"
                className="absolute -inset-1 rounded-[2rem] bg-gradient-to-br from-electric/30 via-transparent to-cyan/30 opacity-60 blur-xl"
              />
              <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0A0F1C]/95 p-3 shadow-2xl shadow-black/80 sm:p-4">
                {programme.detailPosterUrl || programme.posterUrl ? (
                  <img
                    src={programme.detailPosterUrl || programme.posterUrl}
                    alt={`${programme.title} detailed overview poster`}
                    className="mx-auto max-h-[28rem] w-full rounded-2xl bg-[#05070C] object-contain sm:max-h-[34rem]"
                  />
                ) : (
                  <div className="relative flex aspect-[16/11] w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-electric/30 via-[#0A0F1C] to-cyan/20 p-4 text-center sm:p-6">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 opacity-[0.07]"
                      style={{
                        backgroundImage:
                          "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",
                        backgroundSize: "32px 32px",
                      }}
                    />
                    <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-[#05070C]/80 text-cyan shadow-glow sm:h-20 sm:w-20">
                      <DomainIcon className="h-8 w-8 sm:h-10 sm:w-10" />
                    </span>
                    <p className="relative mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-cyan sm:mt-4 sm:text-xs">
                      SRAVORA Training Track
                    </p>
                    <p className="relative mt-1 break-words text-base font-extrabold text-white sm:text-lg">
                      {programme.title}
                    </p>
                  </div>
                )}

                {allProgrammes.length > 1 && (
                  <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#05070C]/90 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/55">
                      Switch Track
                    </span>
                    <select
                      aria-label="Switch internship programme"
                      value={programme._id}
                      onChange={handleProgrammeSwitch}
                      className="w-full min-w-0 rounded-lg border border-white/15 bg-[#0A0F1C] px-2.5 py-2 text-base font-semibold text-white outline-none focus:border-electric sm:max-w-[230px] sm:flex-1 sm:py-1.5 sm:text-xs"
                    >
                      {allProgrammes.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.title} ({p.domain})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ───────── Sticky Section Sub-Navigation ───────── */}
      <div className="sticky top-16 z-30 border-b border-white/10 bg-[#05070C]/85 backdrop-blur-xl sm:top-[72px]">
        <nav
          aria-label="Programme sections"
          className="container-x flex items-center justify-between gap-3 py-2.5"
        >
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {sectionNavLinks.map(([secId, label]) => (
              <button
                key={secId}
                type="button"
                onClick={() => scrollToSection(secId)}
                className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-4 text-xs sm:min-h-0 sm:py-1.5 font-semibold transition ${
                  activeSection === secId
                    ? "bg-electric text-white shadow-glow"
                    : "text-white/60 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <Link
            to="/careers#internships"
            aria-label="All internships"
            className="order-first inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-lg border border-white/10 text-xs font-semibold text-white/70 transition hover:text-cyan sm:order-none sm:border-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">All Internships</span>
          </Link>
        </nav>
      </div>

      {/* ───────── Section 1: Details, Curriculum & Brochure ───────── */}
      <section className="border-b border-white/10 bg-gradient-to-b from-[#05070C] via-[#090E1B] to-[#05070C] py-12 sm:py-20">
        <div className="container-x space-y-10 sm:space-y-14">
          {/* Overview + Eligibility */}
          <div
            id="overview"
            className="scroll-mt-36 grid gap-5 sm:gap-6 lg:grid-cols-[1.15fr_0.85fr]"
          >
            <Reveal>
              <SpotlightPanel className="h-full p-5 sm:p-8">
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Programme Overview</span>
                </p>
                <h2 className="mt-2 text-xl font-extrabold text-white sm:text-3xl">
                  About This Track
                </h2>
                <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-white/80 sm:text-base">
                  {programme.description}
                </p>

                <div className="mt-6 border-t border-white/10 pt-5">
                  <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white/55">
                    Who Should Apply (Eligibility)
                  </h3>
                  <p className="mt-2 break-words text-sm leading-relaxed text-white/75">
                    {programme.eligibility ||
                      "Open to college students, freshers, and aspiring developers eager to gain hands-on project experience."}
                  </p>
                </div>
              </SpotlightPanel>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="flex h-full flex-col justify-between gap-4">
                <SpotlightPanel className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/40 bg-cyan/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cyan">
                        <Tag className="h-3 w-3" />
                        <span>Cohort Enrollment</span>
                      </span>
                      <h3 className="mt-2.5 break-words text-lg font-extrabold text-white sm:text-xl">
                        {feeDisplay}
                      </h3>
                    </div>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-electric/15 text-cyan">
                      <CreditCard className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-white/70 sm:text-sm">
                    {programme.programmeFee?.feeNote &&
                    programme.programmeFee.feeNote !==
                      "Fee details will be shared before enrollment"
                      ? programme.programmeFee.feeNote
                      : "Seats are limited per cohort. Complete the application form below and upload payment proof to lock in your seat."}
                  </p>
                </SpotlightPanel>

                <SpotlightPanel className="p-5 sm:p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan">
                    4-Step Onboarding
                  </p>
                  <ol className="mt-4 space-y-3 text-xs sm:text-sm">
                    {[
                      "Review programme curriculum & brochure",
                      "Submit personal details, skills & resume",
                      "Pay programme fee & upload payment screenshot",
                      "Receive Student Portal login & mentor assignment",
                    ].map((stepText, idx) => (
                      <li key={stepText} className="flex items-start gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-electric/20 font-mono text-[11px] font-bold text-cyan">
                          0{idx + 1}
                        </span>
                        <span className="text-white/80">{stepText}</span>
                      </li>
                    ))}
                  </ol>
                </SpotlightPanel>
              </div>
            </Reveal>
          </div>

          {/* Curriculum & Outcomes */}
          <div id="curriculum" className="scroll-mt-36">
            <Reveal>
              <div className="rounded-3xl border border-white/10 bg-[#0A0F1C] p-5 sm:p-9">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                      Curriculum &amp; Outcomes
                    </p>
                    <h2 className="mt-1.5 text-xl font-extrabold text-white sm:text-3xl">
                      What You Will Learn &amp; Build
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-white/75">
                    <Award className="h-3.5 w-3.5 text-cyan" />
                    <span>Project-Based Learning</span>
                  </span>
                </div>

                <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {highlights.map((item, idx) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#05070C] p-3.5 transition hover:border-cyan/40 sm:p-4"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan/15 font-mono text-xs font-bold text-cyan">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 break-words text-sm font-medium leading-relaxed text-white/85">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>

                {programme.learningObjectives?.length > 0 && (
                  <div className="mt-7 border-t border-white/10 pt-6">
                    <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white/55">
                      Included Participant Benefits
                    </h3>
                    <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {participantBenefits.map((b) => (
                        <li
                          key={b}
                          className="flex items-center gap-2 text-xs font-medium text-white/75 sm:text-sm"
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="mt-6 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/[0.025] p-3.5 text-xs leading-relaxed text-white/60 sm:p-4">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
                  <span>
                    This is a paid educational training and internship
                    programme. Completion provides hands-on project experience
                    and a QR-verified completion certificate, not guaranteed job
                    placement.
                  </span>
                </p>
              </div>
            </Reveal>
          </div>

          {/* Dedicated Brochure Download Showcase */}
          <div id="brochure" className="scroll-mt-36">
            <Reveal>
              <div className="relative overflow-hidden rounded-3xl border border-cyan/35 bg-gradient-to-br from-[#0F1B3A] via-[#0A1124] to-[#072C38] p-5 shadow-2xl sm:p-10">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan/20 blur-[90px]"
                />
                <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/40 bg-cyan/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-cyan sm:text-[11px] sm:tracking-[0.18em]">
                      <FileText className="h-3.5 w-3.5 shrink-0" />
                      <span>Official Programme Brochure</span>
                    </span>
                    <h2 className="mt-3 text-xl font-extrabold text-white sm:text-3xl">
                      Download Complete Brochure (PDF)
                    </h2>
                    <p className="mt-2.5 max-w-xl break-words text-sm leading-relaxed text-white/75 sm:text-base">
                      Want to review the details offline or share with your
                      faculty / parents? Grab the official PDF brochure for{" "}
                      <strong className="text-white">{programme.title}</strong>.
                    </p>

                    <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                      {brochureIncludes.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs text-white/80 sm:text-sm"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                      <Button
                        type="button"
                        disabled={downloadingBrochure}
                        onClick={handleDownloadBrochure}
                        className="w-full shadow-lg shadow-electric/30 sm:w-auto"
                      >
                        {downloadingBrochure ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Preparing Brochure…</span>
                          </>
                        ) : brochureDownloaded ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>Brochure Downloaded!</span>
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4" />
                            <span>Download Brochure (PDF)</span>
                          </>
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="onDark"
                        onClick={() => scrollToSection("apply-form")}
                        className="w-full sm:w-auto"
                      >
                        <span>Skip to Application Form</span>
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                    {brochureError && (
                      <p className="mt-3 text-xs text-red-300">
                        {brochureError}
                      </p>
                    )}
                  </div>

                  {/* Visual Brochure Card Preview */}
                  <div className="mx-auto w-full max-w-xs min-w-0">
                    <div className="rounded-2xl border border-white/15 bg-[#05070C]/90 p-4 shadow-2xl sm:p-5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-cyan">
                          SRAVORA PDF
                        </span>
                        <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] text-white/75">
                          A4 · PDF
                        </span>
                      </div>
                      <p className="mt-4 break-words text-xs font-bold uppercase tracking-wider text-white/45">
                        {programme.domain}
                      </p>
                      <p className="mt-1 break-words text-base font-extrabold leading-snug text-white">
                        {programme.title}
                      </p>
                      <div className="mt-4 space-y-2">
                        <div className="h-2 w-full rounded bg-white/10" />
                        <div className="h-2 w-5/6 rounded bg-white/10" />
                        <div className="h-2 w-2/3 rounded bg-cyan/30" />
                      </div>
                      <div className="mt-5 flex items-start justify-between gap-3 border-t border-white/10 pt-3 text-[11px] text-white/60">
                        <span>{programme.duration || "Duration TBA"}</span>
                        <span className="text-right font-bold text-cyan">
                          {feeDisplay}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ───────── Section 2: Application Form ───────── */}
      <section id="apply-form" className="section scroll-mt-32 bg-[#05070C]">
        <div className="container-x max-w-3xl">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0A0F1C] p-4 shadow-2xl shadow-black/75 sm:p-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-electric/80 to-transparent"
              />

              <div className="border-b border-white/10 pb-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Online Application</span>
                    </p>
                    <h2 className="mt-1 break-words text-xl font-extrabold text-white sm:text-3xl">
                      Apply for {programme.title}
                    </h2>
                  </div>

                  {allProgrammes.length > 1 && !submittedData && (
                    <select
                      aria-label="Change selected internship track"
                      value={programme._id}
                      onChange={handleProgrammeSwitch}
                      className="w-full min-w-0 rounded-xl border border-white/15 bg-[#05070C] px-3 py-2.5 text-base font-semibold text-white outline-none focus:border-electric sm:w-auto sm:py-2 sm:text-xs"
                    >
                      {allProgrammes.map((p) => (
                        <option key={p._id} value={p._id}>
                          Track: {p.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {!submittedData && !applicationsPaused && (
                  <ol
                    aria-label="Application progress"
                    className="mt-6 grid grid-cols-2 gap-2.5 text-xs font-semibold sm:gap-3"
                  >
                    {progressSteps.map(([num, shortLabel, longLabel], i) => {
                      const stepNum = i + 1;
                      const state =
                        step > stepNum
                          ? "done"
                          : step === stepNum
                            ? "active"
                            : "todo";
                      return (
                        <li
                          key={num}
                          aria-current={state === "active" ? "step" : undefined}
                          className={`flex min-w-0 items-center gap-2 rounded-2xl border p-2.5 transition sm:gap-2.5 sm:p-3 ${
                            state === "done"
                              ? "border-cyan/40 bg-cyan/10 text-cyan"
                              : state === "active"
                                ? "border-electric/60 bg-electric/15 text-white shadow-glow"
                                : "border-white/10 bg-[#05070C] text-white/45"
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                              state === "done"
                                ? "bg-cyan text-[#05070C]"
                                : state === "active"
                                  ? "bg-electric text-white"
                                  : "bg-white/10 text-white/45"
                            }`}
                          >
                            {state === "done" ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              stepNum
                            )}
                          </span>
                          <span className="truncate">
                            <span className="sm:hidden">{shortLabel}</span>
                            <span className="hidden sm:inline">
                              {num}. {longLabel}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>

              {applicationsPaused ? (
                <div className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-5 text-sm text-amber-100 sm:p-6">
                  Internship applications are temporarily paused. Please check
                  back soon or reach out at{" "}
                  <span className="break-all font-semibold text-white">
                    {siteSettings?.supportEmail ||
                      "hello@sravoratechnologies.com"}
                  </span>
                  .
                </div>
              ) : submittedData ? (
                <motion.div
                  role="status"
                  initial={reduce ? false : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-6 rounded-2xl border border-cyan/40 bg-cyan/10 p-5 text-center sm:p-8"
                >
                  <CheckCircle2 className="mx-auto h-11 w-11 text-cyan" />
                  <h3 className="mt-4 text-lg font-extrabold text-white sm:text-2xl">
                    Application &amp; Payment Proof Submitted!
                  </h3>

                  <div className="mx-auto mt-4 inline-flex max-w-full items-center gap-2 rounded-xl border border-cyan/30 bg-[#05070C]/80 px-3 py-2 sm:px-4">
                    <span className="break-all font-mono text-sm font-bold text-cyan">
                      {submittedData.applicationRefId}
                    </span>
                    <button
                      type="button"
                      onClick={copyRefId}
                      className="shrink-0 rounded p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
                      title="Copy Reference ID"
                      aria-label="Copy Reference ID"
                    >
                      {copiedRef ? (
                        <Check className="h-3.5 w-3.5 text-cyan" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <p className="mt-4 break-words text-sm leading-relaxed text-white/80">
                    Thank you,{" "}
                    <span className="font-semibold text-white">
                      {submittedData.fullName}
                    </span>
                    . Your application and payment screenshot for{" "}
                    <span className="font-semibold text-white">
                      {submittedData.domain}
                    </span>{" "}
                    have been received. Once our team verifies your payment and
                    approves enrollment, your Student Dashboard login
                    credentials will be sent to{" "}
                    <span className="break-all font-semibold text-cyan">
                      {submittedData.email}
                    </span>
                    .
                  </p>

                  <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={resetForm}
                      className="w-full sm:w-auto"
                    >
                      Submit another application
                    </Button>
                    <Button
                      to="/careers#internships"
                      className="w-full sm:w-auto"
                    >
                      Back to Internships
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <AnimatePresence mode="wait">
                  {step === 1 ? (
                    <motion.form
                      key="step-1"
                      initial={reduce ? false : { opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reduce ? false : { opacity: 0, x: -12 }}
                      transition={{ duration: 0.22 }}
                      onSubmit={handleNextToPayment}
                      noValidate
                      className="mt-6 space-y-4"
                    >
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="min-w-0">
                          <label
                            htmlFor="intern-fullName"
                            className="text-sm font-semibold text-white"
                          >
                            Full Name <span className="text-red-400">*</span>
                          </label>
                          <input
                            id="intern-fullName"
                            type="text"
                            autoComplete="name"
                            placeholder="Aarav Sharma"
                            value={formValues.fullName}
                            onChange={handleFieldChange("fullName")}
                            aria-invalid={!!errors.fullName}
                            className={inputClass}
                          />
                          {errors.fullName && (
                            <p className="mt-1 text-xs text-red-400">
                              {errors.fullName}
                            </p>
                          )}
                        </div>

                        <div className="min-w-0">
                          <label
                            htmlFor="intern-email"
                            className="text-sm font-semibold text-white"
                          >
                            Email Address{" "}
                            <span className="text-red-400">*</span>
                          </label>
                          <input
                            id="intern-email"
                            type="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={formValues.email}
                            onChange={handleFieldChange("email")}
                            aria-invalid={!!errors.email}
                            className={inputClass}
                          />
                          {errors.email && (
                            <p className="mt-1 text-xs text-red-400">
                              {errors.email}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="min-w-0">
                          <label
                            htmlFor="intern-phone"
                            className="text-sm font-semibold text-white"
                          >
                            Phone Number <span className="text-red-400">*</span>
                          </label>
                          <input
                            id="intern-phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="+91 98765 43210"
                            value={formValues.phone}
                            onChange={handleFieldChange("phone")}
                            aria-invalid={!!errors.phone}
                            className={inputClass}
                          />
                          {errors.phone && (
                            <p className="mt-1 text-xs text-red-400">
                              {errors.phone}
                            </p>
                          )}
                        </div>

                        <div className="min-w-0">
                          <label
                            htmlFor="intern-programme"
                            className="text-sm font-semibold text-white"
                          >
                            Selected Programme
                          </label>
                          <input
                            id="intern-programme"
                            type="text"
                            readOnly
                            value={`${programme.title} (${programme.domain})`}
                            className={`${inputClass} cursor-not-allowed truncate opacity-80`}
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="intern-college"
                          className="text-sm font-semibold text-white"
                        >
                          College / University{" "}
                          <span className="text-red-400">*</span>
                        </label>
                        <input
                          id="intern-college"
                          type="text"
                          placeholder="Institute / University name"
                          value={formValues.college}
                          onChange={handleFieldChange("college")}
                          aria-invalid={!!errors.college}
                          className={inputClass}
                        />
                        {errors.college && (
                          <p className="mt-1 text-xs text-red-400">
                            {errors.college}
                          </p>
                        )}
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="min-w-0">
                          <label
                            htmlFor="intern-degree"
                            className="text-sm font-semibold text-white"
                          >
                            Degree <span className="text-red-400">*</span>
                          </label>
                          <input
                            id="intern-degree"
                            type="text"
                            placeholder="e.g., B.Tech CSE"
                            value={formValues.degree}
                            onChange={handleFieldChange("degree")}
                            aria-invalid={!!errors.degree}
                            className={inputClass}
                          />
                          {errors.degree && (
                            <p className="mt-1 text-xs text-red-400">
                              {errors.degree}
                            </p>
                          )}
                        </div>

                        <div className="min-w-0">
                          <label
                            htmlFor="intern-academicYear"
                            className="text-sm font-semibold text-white"
                          >
                            Current Year <span className="text-red-400">*</span>
                          </label>
                          <input
                            id="intern-academicYear"
                            type="text"
                            placeholder="e.g., 3rd Year / Graduate"
                            value={formValues.academicYear}
                            onChange={handleFieldChange("academicYear")}
                            aria-invalid={!!errors.academicYear}
                            className={inputClass}
                          />
                          {errors.academicYear && (
                            <p className="mt-1 text-xs text-red-400">
                              {errors.academicYear}
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="intern-skills"
                          className="text-sm font-semibold text-white"
                        >
                          Technical Skills{" "}
                          <span className="text-red-400">*</span>
                        </label>
                        <input
                          id="intern-skills"
                          type="text"
                          placeholder="e.g., React, JavaScript, Node.js, Figma, Git"
                          value={formValues.skills}
                          onChange={handleFieldChange("skills")}
                          aria-invalid={!!errors.skills}
                          className={inputClass}
                        />
                        {errors.skills && (
                          <p className="mt-1 text-xs text-red-400">
                            {errors.skills}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="intern-resume"
                          className="text-sm font-semibold text-white"
                        >
                          Resume Upload <span className="text-red-400">*</span>
                        </label>
                        <label
                          htmlFor="intern-resume"
                          onDragOver={(e) => {
                            e.preventDefault();
                            setResumeDragging(true);
                          }}
                          onDragLeave={() => setResumeDragging(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setResumeDragging(false);
                            acceptResumeFile(e.dataTransfer.files?.[0]);
                          }}
                          className={`mt-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-dashed px-3 py-3.5 transition sm:px-4 sm:py-4 ${
                            errors.resume
                              ? "border-red-500 bg-red-500/5"
                              : resumeDragging
                                ? "border-cyan bg-cyan/10"
                                : "border-white/20 bg-[#05070C] hover:border-cyan/60 hover:bg-white/[0.03]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-electric/15 text-cyan">
                              {resumeFile ? (
                                <FileText className="h-5 w-5" />
                              ) : (
                                <Upload className="h-5 w-5" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-white">
                                {resumeFile
                                  ? resumeFile.name
                                  : "Tap to upload your resume"}
                              </p>
                              <p className="text-xs text-white/45">
                                {resumeFile
                                  ? `${(resumeFile.size / 1024).toFixed(0)} KB · Ready`
                                  : "PDF, DOC, or DOCX · Max 5 MB"}
                              </p>
                            </div>
                          </div>
                          <span className="hidden shrink-0 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white min-[420px]:inline-block">
                            {resumeFile ? "Replace" : "Browse"}
                          </span>
                        </label>
                        <input
                          id="intern-resume"
                          type="file"
                          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          onChange={(e) =>
                            acceptResumeFile(e.target.files?.[0])
                          }
                          aria-invalid={!!errors.resume}
                          className="sr-only"
                        />
                        {errors.resume && (
                          <p className="mt-1 text-xs text-red-400">
                            {errors.resume}
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <label
                            htmlFor="intern-motivation"
                            className="text-sm font-semibold text-white"
                          >
                            Why do you want to join SRAVORA?{" "}
                            <span className="text-red-400">*</span>
                          </label>
                          <span
                            className={`shrink-0 pt-0.5 text-[11px] font-medium ${
                              motivationLength >= 20
                                ? "text-cyan"
                                : "text-white/40"
                            }`}
                          >
                            {motivationLength}/20+
                          </span>
                        </div>
                        <textarea
                          id="intern-motivation"
                          rows={4}
                          placeholder="Share your learning goals and what you hope to build during the programme."
                          value={formValues.motivation}
                          onChange={handleFieldChange("motivation")}
                          aria-invalid={!!errors.motivation}
                          className={inputClass}
                        />
                        {errors.motivation && (
                          <p className="mt-1 text-xs text-red-400">
                            {errors.motivation}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                          type="button"
                          variant="secondary"
                          to="/careers#internships"
                          className="w-full sm:w-auto"
                        >
                          <ArrowLeft className="h-4 w-4" />
                          <span>All Internships</span>
                        </Button>
                        <Button
                          type="submit"
                          className="group w-full sm:w-auto"
                        >
                          <span>Continue to Payment</span>
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </Button>
                      </div>
                    </motion.form>
                  ) : (
                    <motion.form
                      key="step-2"
                      initial={reduce ? false : { opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reduce ? false : { opacity: 0, x: 12 }}
                      transition={{ duration: 0.22 }}
                      onSubmit={handleSubmit}
                      noValidate
                      className="mt-6 space-y-5"
                    >
                      <div className="rounded-2xl border border-cyan/30 bg-[#05070C] p-3.5 sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase tracking-wider text-cyan">
                              Selected Programme
                            </p>
                            <p className="mt-0.5 break-words text-sm font-bold text-white">
                              {programme.title}
                            </p>
                          </div>
                          <div className="text-left sm:text-right">
                            <p className="text-xs text-white/50">
                              Programme Fee
                            </p>
                            <p className="break-words text-base font-extrabold text-cyan">
                              {feeDisplay}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 grid items-center gap-5 sm:grid-cols-[200px_1fr]">
                          <div className="mx-auto flex w-fit flex-col items-center justify-center rounded-2xl border border-white/15 bg-white p-3 shadow-lg">
                            {scannerImageSrc ? (
                              <img
                                src={scannerImageSrc}
                                alt="SRAVORA Technologies Bank Payment Scanner"
                                className="h-40 w-40 object-contain sm:h-44 sm:w-44"
                              />
                            ) : (
                              <div className="flex h-40 w-40 flex-col items-center justify-center text-center text-xs text-slate-600 sm:h-44 sm:w-44">
                                <QrCode className="mb-2 h-10 w-10 text-slate-400" />
                                <span className="break-words">
                                  Bank scanner not configured yet. Contact{" "}
                                  {siteSettings?.supportEmail ||
                                    "hello@sravoratechnologies.com"}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 space-y-2.5 text-xs text-white/75">
                            <p className="text-sm font-bold text-white">
                              Scan &amp; Pay to{" "}
                              {siteSettings?.paymentAccountName ||
                                "SRAVORA Technologies"}
                            </p>
                            {siteSettings?.paymentUpiId && (
                              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
                                <span className="text-white/50">UPI ID:</span>
                                <span className="break-all font-mono font-bold text-cyan">
                                  {siteSettings.paymentUpiId}
                                </span>
                                <button
                                  type="button"
                                  onClick={copyUpi}
                                  className="ml-0 inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/10 sm:ml-auto sm:py-1"
                                >
                                  {copiedUpi ? (
                                    <Check className="h-3 w-3 text-cyan" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                  <span>{copiedUpi ? "Copied" : "Copy"}</span>
                                </button>
                              </div>
                            )}
                            {siteSettings?.paymentBankDetails && (
                              <p className="whitespace-pre-line break-words rounded-xl border border-white/10 bg-white/[0.03] p-3 text-white/70">
                                {siteSettings.paymentBankDetails}
                              </p>
                            )}
                            <p className="text-white/55">
                              After completing payment, take a screenshot of the
                              payment confirmation and upload it below.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="intern-utr"
                          className="text-sm font-semibold text-white"
                        >
                          Transaction / UTR Reference ID{" "}
                          <span className="font-normal text-white/45">
                            (optional)
                          </span>
                        </label>
                        <input
                          id="intern-utr"
                          type="text"
                          placeholder="e.g., 412345678901"
                          value={formValues.paymentTransactionId}
                          onChange={handleFieldChange("paymentTransactionId")}
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="intern-payment-screenshot"
                          className="text-sm font-semibold text-white"
                        >
                          Upload Payment Screenshot{" "}
                          <span className="text-red-400">*</span>
                        </label>
                        <label
                          htmlFor="intern-payment-screenshot"
                          onDragOver={(e) => {
                            e.preventDefault();
                            setPaymentDragging(true);
                          }}
                          onDragLeave={() => setPaymentDragging(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setPaymentDragging(false);
                            acceptPaymentFile(e.dataTransfer.files?.[0]);
                          }}
                          className={`mt-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-dashed px-3 py-3.5 transition sm:px-4 sm:py-4 ${
                            errors.paymentScreenshot
                              ? "border-red-500 bg-red-500/5"
                              : paymentDragging
                                ? "border-cyan bg-cyan/10"
                                : "border-white/20 bg-[#05070C] hover:border-cyan/60 hover:bg-white/[0.03]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-electric/15 text-cyan">
                              <ImageIcon className="h-5 w-5" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-white">
                                {paymentFile
                                  ? paymentFile.name
                                  : "Tap to upload screenshot"}
                              </p>
                              <p className="text-xs text-white/45">
                                {paymentFile
                                  ? `${(paymentFile.size / 1024).toFixed(0)} KB · Ready`
                                  : "PNG, JPG, JPEG, or WEBP · Max 5 MB"}
                              </p>
                            </div>
                          </div>
                          <span className="hidden shrink-0 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white min-[420px]:inline-block">
                            {paymentFile ? "Replace" : "Browse"}
                          </span>
                        </label>
                        <input
                          id="intern-payment-screenshot"
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                          onChange={(e) =>
                            acceptPaymentFile(e.target.files?.[0])
                          }
                          aria-invalid={!!errors.paymentScreenshot}
                          className="sr-only"
                        />
                        {errors.paymentScreenshot && (
                          <p className="mt-1 text-xs text-red-400">
                            {errors.paymentScreenshot}
                          </p>
                        )}

                        {paymentPreviewUrl && (
                          <div className="mt-3 overflow-hidden rounded-2xl border border-white/15 bg-[#05070C] p-3">
                            <img
                              src={paymentPreviewUrl}
                              alt="Payment screenshot preview"
                              className="mx-auto max-h-52 max-w-full rounded-lg object-contain"
                            />
                          </div>
                        )}
                      </div>

                      {submitError && (
                        <p
                          role="alert"
                          className="flex gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{submitError}</span>
                        </p>
                      )}

                      <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setStep(1)}
                          className="w-full sm:w-auto"
                        >
                          <ArrowLeft className="h-4 w-4" />
                          <span>Back to Details</span>
                        </Button>
                        <Button
                          type="submit"
                          disabled={submitting}
                          className="w-full disabled:opacity-60 sm:w-auto"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Submitting…</span>
                            </>
                          ) : (
                            <span>Submit Application &amp; Payment Proof</span>
                          )}
                        </Button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────── Mobile Sticky Bottom Quick-Action Bar ───────── */}
      {activeSection !== "apply-form" && !submittedData && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#070B15]/95 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl min-[400px]:px-4 lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-2 min-[400px]:gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">
                {programme.title}
              </p>
              <p className="truncate text-[11px] font-semibold text-cyan">
                {feeDisplay}
              </p>
            </div>
            <button
              type="button"
              disabled={downloadingBrochure}
              onClick={handleDownloadBrochure}
              aria-label="Download brochure PDF"
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-2.5 text-xs font-semibold text-white min-[400px]:px-3"
            >
              {downloadingBrochure ? (
                <Loader2 className="h-4 w-4 animate-spin text-cyan" />
              ) : (
                <Download className="h-4 w-4 text-cyan" />
              )}
              <span className="hidden min-[400px]:inline">Brochure</span>
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("apply-form")}
              className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl bg-electric px-3.5 text-xs font-bold text-white shadow-glow min-[400px]:px-4"
            >
              <span>Apply</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
