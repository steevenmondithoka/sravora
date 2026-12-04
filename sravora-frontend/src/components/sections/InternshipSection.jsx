import { useEffect, useState } from "react";
import { AnimatePresence, animate, motion, useInView } from "framer-motion";
import { useRef } from "react";
import {
  Globe,
  Layout,
  Server,
  Layers,
  PenTool,
  Code2,
  Megaphone,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Sparkles,
  X,
  Upload,
  FileText,
  Image as ImageIcon,
  CreditCard,
  CalendarClock,
  MonitorSmartphone,
  GraduationCap,
  Info,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  QrCode,
  Tag,
} from "lucide-react";
import * as internshipData from "../../data/internships.js";
import { apiRequest } from "../../services/apiClient.js";
import Reveal from "../ui/Reveal.jsx";
import Button from "../ui/Button.jsx";
import PhotoMosaic, { ProgrammeRhythm } from "./PhotoMosaic.jsx";
import { internshipGallery } from "../../data/careerLife.js";

function CountUp({ value }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    const controls = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value]);

  return <span ref={ref}>{shown}</span>;
}

const fallbackBenefits = [
  "Hands-on project experience",
  "Practical technical training",
  "Mentorship and guidance",
  "Industry-relevant skills",
  "Project-based learning",
  "Certificate upon successful completion",
];

const fallbackDetails = [
  {
    id: "fee",
    label: "Programme Fee",
    value: "Shown per programme during application",
    note: "This is a paid training & internship programme where participants pay a programme fee via the SRAVORA Bank Scanner.",
    icon: "CreditCard",
  },
  {
    id: "duration",
    label: "Internship Duration",
    value: "Duration listed per track",
    note: "Exact cohort schedule and weekly commitment are managed by our admissions team.",
    icon: "CalendarClock",
  },
  {
    id: "format",
    label: "Training Format",
    value: "Online / Offline / Hybrid",
    note: "Mode of participation is confirmed per batch on each internship programme card.",
    icon: "MonitorSmartphone",
  },
];

const participantBenefits =
  internshipData.participantBenefits || fallbackBenefits;
const programmeDetails = internshipData.programmeDetails || fallbackDetails;

const detailIcons = {
  CreditCard,
  CalendarClock,
  MonitorSmartphone,
};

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

const inputClass =
  "mt-1.5 w-full rounded-xl border border-white/15 bg-[#05070C] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-electric focus:ring-2 focus:ring-electric/25 aria-[invalid=true]:border-red-500";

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

export default function InternshipSection() {
  const [modalOpen, setModalOpen] = useState(false);
  // step: 0 = Programme Details & Discount, 1 = Personal Details & Resume, 2 = Payment
  const [step, setStep] = useState(0);
  const [formValues, setFormValues] = useState(initialForm);
  const [resumeFile, setResumeFile] = useState(null);
  const [paymentFile, setPaymentFile] = useState(null);
  const [paymentPreviewUrl, setPaymentPreviewUrl] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedData, setSubmittedData] = useState(null);

  const [liveProgrammes, setLiveProgrammes] = useState([]);
  const [loadingProgrammes, setLoadingProgrammes] = useState(true);
  const [siteSettings, setSiteSettings] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingProgrammes(true);
    Promise.all([
      apiRequest("/internships/public").catch(() => null),
      apiRequest("/public/settings").catch(() => null),
    ])
      .then(([intRes, setRes]) => {
        if (!active) return;
        if (Array.isArray(intRes?.data?.internships)) {
          setLiveProgrammes(intRes.data.internships);
        }
        if (setRes?.data?.settings) {
          setSiteSettings(setRes.data.settings);
        }
      })
      .finally(() => {
        if (active) setLoadingProgrammes(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    };
  }, [paymentPreviewUrl]);

  const openModal = (prog = null, initialStep = 0) => {
    setErrors({});
    setSubmitError("");
    setSubmittedData(null);
    const chosen = prog || liveProgrammes[0] || null;
    setStep(chosen ? initialStep : 1);
    if (chosen) {
      setFormValues((prev) => ({
        ...prev,
        programmeId: chosen._id || "",
        domain: chosen.domain || chosen.title || "",
      }));
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
  };

  const resetForm = () => {
    setFormValues(initialForm);
    setResumeFile(null);
    setPaymentFile(null);
    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    setPaymentPreviewUrl("");
    setErrors({});
    setSubmitError("");
    setSubmittedData(null);
    setStep(0);
  };

  useEffect(() => {
    document.body.style.overflow = modalOpen ? "hidden" : "";
    const onKey = (e) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    if (modalOpen) {
      document.addEventListener("keydown", onKey);
    }
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [modalOpen]);

  const handleFieldChange = (field) => (e) => {
    const value = e.target.value;
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleProgrammeSelect = (e) => {
    const selectedId = e.target.value;
    const match = liveProgrammes.find((p) => p._id === selectedId);
    setFormValues((prev) => ({
      ...prev,
      programmeId: selectedId,
      domain: match ? match.domain : "",
    }));
    if (errors.domain) {
      setErrors((prev) => ({ ...prev, domain: undefined }));
    }
  };

  const handleResumeChange = (e) => {
    const file = e.target.files?.[0] || null;
    setResumeFile(file);
    if (errors.resume) {
      setErrors((prev) => ({ ...prev, resume: undefined }));
    }
  };

  const handlePaymentFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPaymentFile(file);
    if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
    setPaymentPreviewUrl(file ? URL.createObjectURL(file) : "");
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
      setFormValues(initialForm);
      setResumeFile(null);
      setPaymentFile(null);
      if (paymentPreviewUrl) URL.revokeObjectURL(paymentPreviewUrl);
      setPaymentPreviewUrl("");
      setErrors({});
    } catch (err) {
      setSubmitError(
        err.userMessage || "Failed to submit application. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedProgramme =
    liveProgrammes.find((p) => p._id === formValues.programmeId) ||
    liveProgrammes[0] ||
    null;

  const scannerImageSrc =
    siteSettings?.paymentScannerUrl ||
    siteSettings?.generatedUpiQrDataUrl ||
    "";

  const copyUpi = () => {
    if (!siteSettings?.paymentUpiId) return;
    navigator.clipboard.writeText(siteSettings.paymentUpiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const programmeHighlights =
    selectedProgramme?.learningObjectives?.length > 0
      ? selectedProgramme.learningObjectives
      : participantBenefits;

  const uniqueDomains = new Set(
    liveProgrammes.map((p) => (p.domain || "").trim()).filter(Boolean),
  );
  const uniqueFormats = [
    ...new Set(
      liveProgrammes
        .map((p) => p.trainingFormat)
        .filter((f) => f && f !== "To be announced"),
    ),
  ];
  const stats = [
    {
      icon: Layers,
      value: loadingProgrammes ? "…" : liveProgrammes.length,
      label: "Open programmes",
    },
    {
      icon: Code2,
      value: loadingProgrammes ? "…" : uniqueDomains.size,
      label: "Domains to choose from",
    },
    {
      icon: MonitorSmartphone,
      value: uniqueFormats.length ? uniqueFormats.join(" / ") : "Online",
      label: "Training format",
    },
    {
      icon: GraduationCap,
      value: "Certificate",
      label: "On successful completion",
    },
  ];
  const journey = [
    {
      icon: Layers,
      title: "Pick a track",
      text: "Browse programmes and open one to see duration, format and fee.",
    },
    {
      icon: FileText,
      title: "Apply online",
      text: "Share your details, resume and what you want to learn.",
    },
    {
      icon: CreditCard,
      title: "Pay & get verified",
      text: "Pay the programme fee and upload the payment screenshot.",
    },
    {
      icon: Sparkles,
      title: "Start building",
      text: "Your Student Dashboard is activated with tasks and a mentor.",
    },
  ];

  return (
    <section
      id="internships"
      className="section relative scroll-mt-32 overflow-hidden border-t border-white/10 bg-gradient-to-b from-[#05070C] via-[#090E1B] to-[#05070C]"
    >
      <div
        aria-hidden="true"
        className="aurora pointer-events-none absolute -right-32 top-24 h-96 w-96 rounded-full bg-electric/25 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="aurora pointer-events-none absolute -left-32 bottom-16 h-80 w-80 rounded-full bg-cyan/20 blur-[120px]"
      />

      <div className="container-x relative">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/10 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Paid Internship &amp; Training Programme</span>
            </p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
              Launch Your Tech Career With{" "}
              <span className="text-shimmer">SRAVORA</span>
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
              Gain practical experience, develop industry-relevant skills, and
              work on real-world projects with guidance from our team.
            </p>
          </Reveal>

          <Reveal delay={0.08} className="lg:text-right">
            <Button
              type="button"
              disabled={liveProgrammes.length === 0}
              onClick={() => openModal(liveProgrammes[0] || null, 0)}
              className="group relative w-full overflow-hidden shadow-lg shadow-electric/40 disabled:opacity-50 sm:w-auto"
            >
              <span
                aria-hidden="true"
                className="shimmer-sweep absolute inset-0"
              />
              <span className="relative">Apply for Internship</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Button>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <ul className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(({ icon: StatIcon, value, label }) => (
              <li
                key={label}
                className="glow-card min-w-0 list-none rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-electric/40 sm:p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-electric/30 to-cyan/20 text-cyan">
                  <StatIcon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 break-words text-xl font-extrabold leading-tight text-white sm:text-2xl lg:text-3xl">
                  {typeof value === "number" ? (
                    <CountUp value={value} />
                  ) : (
                    value
                  )}
                </p>
                <p className="mt-0.5 text-xs text-white/55">{label}</p>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="mt-6 rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.015] p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
              How it works
            </p>
            <ol className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {journey.map(({ icon: StepIcon, title, text }, i) => (
                <li
                  key={title}
                  className="relative list-none rounded-2xl border border-white/10 bg-[#05070C]/60 p-5 transition duration-300 hover:border-electric/40"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-cyan text-white shadow-glow ${
                        i % 2 ? "float-slower" : "float-slow"
                      }`}
                    >
                      <StepIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold text-white/40">
                      STEP 0{i + 1}
                    </span>
                  </div>
                  <h4 className="mt-3 text-base font-bold text-white">
                    {title}
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-white/60">
                    {text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </Reveal>

        <div className="mt-14">
          <PhotoMosaic
            eyebrow="Inside the programme"
            title="Where students learn by building"
            text="A hands-on environment with mentors, teammates and real project work."
            items={internshipGallery}
          />
          <ProgrammeRhythm />
        </div>

        {uniqueDomains.size > 0 && (
          <div className="marquee mt-10" aria-hidden="true">
            <div className="marquee-track">
              {[
                ...uniqueDomains,
                ...uniqueDomains,
                ...uniqueDomains,
                ...uniqueDomains,
              ].map((d, i) => (
                <span key={`${d}-${i}`} className="tech-chip">
                  <Sparkles className="h-3.5 w-3.5 text-cyan" />
                  {d}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-14">
          <Reveal>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h3 className="text-xl font-extrabold text-white sm:text-2xl">
                Available Internship Programmes
              </h3>
              <p className="text-sm text-white/45">
                Click any track to view full details, discount &amp; register
              </p>
            </div>
          </Reveal>

          {loadingProgrammes ? (
            <div className="mt-8 flex items-center gap-3 text-sm text-white/60">
              <Loader2 className="h-5 w-5 animate-spin text-cyan" />
              <span>Loading internship programmes…</span>
            </div>
          ) : liveProgrammes.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.025] p-6 text-sm text-white/65">
              No active internship batches are open right now. Please check back
              soon or reach out via our contact page.
            </div>
          ) : (
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {liveProgrammes.map((prog, i) => {
                const Icon = getDomainIcon(prog.domain);
                const hasFee = prog.programmeFee?.amount != null;
                return (
                  <Reveal key={prog._id} delay={(i % 4) * 0.05}>
                    <li className="h-full list-none">
                      <button
                        type="button"
                        onClick={() => openModal(prog, 0)}
                        className="glow-card group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0A0F1C] text-left transition duration-300 hover:-translate-y-1.5 hover:border-electric/60 hover:shadow-glow focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan"
                      >
                        <div className="relative aspect-[16/11] w-full overflow-hidden bg-gradient-to-br from-electric/35 via-[#0A0F1C] to-cyan/25 sm:aspect-[4/5]">
                          {prog.posterUrl ? (
                            <img
                              src={prog.posterUrl}
                              alt={`${prog.title} poster`}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="flex h-full w-full items-center justify-center"
                            >
                              <Icon className="h-20 w-20 text-white/20 transition duration-500 group-hover:scale-110 group-hover:text-cyan/60" />
                            </div>
                          )}
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#0A0F1C] via-[#0A0F1C]/10 to-transparent"
                          />
                          <span className="absolute left-3 top-3 max-w-[70%] truncate rounded-full border border-white/15 bg-black/60 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan backdrop-blur">
                            {prog.domain}
                          </span>
                          {prog.trainingFormat &&
                            prog.trainingFormat !== "To be announced" && (
                              <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white/85 backdrop-blur">
                                {prog.trainingFormat}
                              </span>
                            )}
                        </div>

                        <div className="flex flex-1 flex-col p-5">
                          <h4 className="text-lg font-extrabold leading-snug text-white">
                            {prog.title}
                          </h4>
                          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-white/60">
                            {prog.description}
                          </p>
                          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                            <div className="min-w-0">
                              <p className="inline-flex items-center gap-1.5 text-xs text-white/55">
                                <CalendarClock
                                  className="h-3.5 w-3.5 text-cyan"
                                  aria-hidden="true"
                                />
                                <span className="truncate">
                                  {prog.duration}
                                </span>
                              </p>
                              <p className="mt-1 truncate text-sm font-extrabold text-cyan">
                                {hasFee
                                  ? `${prog.programmeFee.currency || "INR"} ${prog.programmeFee.amount}`
                                  : prog.programmeFee?.feeNote}
                              </p>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-electric px-3.5 py-2 text-xs font-bold text-white transition group-hover:bg-cyan group-hover:text-[#05070C]">
                              <span>Apply</span>
                              <ArrowUpRight
                                className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                aria-hidden="true"
                              />
                            </span>
                          </div>
                        </div>
                      </button>
                    </li>
                  </Reveal>
                );
              })}
            </ul>
          )}
        </div>

        <Reveal delay={0.1}>
          <div className="mt-14 rounded-3xl border border-white/10 bg-[#080C17] p-6 sm:p-10">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  Learning Outcomes
                </p>
                <h3 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                  What Participants Get
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/60 sm:text-base">
                  Focused on practical technical execution, team collaboration,
                  and guided real-world development.
                </p>
                <p className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.025] p-3 text-xs leading-relaxed text-white/60">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-cyan"
                    aria-hidden="true"
                  />
                  <span>
                    This is an educational training and internship programme.
                    Completion provides practical experience and certification,
                    not guaranteed employment or job placement.
                  </span>
                </p>
              </div>

              <ul className="grid gap-3 sm:grid-cols-2">
                {participantBenefits.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm font-medium text-white/85"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-cyan"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>

        <div className="mt-14">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  Transparency
                </p>
                <h3 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                  Programme Fee and Duration
                </h3>
              </div>
              {liveProgrammes.length > 0 && (
                <Button
                  type="button"
                  onClick={() => openModal(liveProgrammes[0], 0)}
                  className="group"
                >
                  <span>Apply for Internship</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Button>
              )}
            </div>
          </Reveal>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {programmeDetails.map((detail, i) => {
              const Icon = detailIcons[detail.icon] || Info;
              return (
                <Reveal key={detail.id} delay={i * 0.06}>
                  <div className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.025] p-6">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#05070C] text-cyan">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <p className="text-xs font-bold uppercase tracking-widest text-white/55">
                        {detail.label}
                      </p>
                    </div>
                    <p className="mt-4 text-lg font-extrabold text-white">
                      {detail.value}
                    </p>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-white/60">
                      {detail.note}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {modalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="internship-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          >
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0A0F1C] p-6 shadow-2xl shadow-black sm:p-8"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-electric/70 to-transparent"
              />

              <div className="sticky top-0 z-20 -mx-6 -mt-6 flex items-start justify-between gap-4 border-b border-white/10 bg-[#0A0F1C]/95 px-6 pb-5 pt-6 backdrop-blur sm:-mx-8 sm:-mt-8 sm:px-8 sm:pt-8">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                    {step === 0
                      ? selectedProgramme?.domain ||
                        "Paid Internship & Training Programme"
                      : "Paid Internship & Training Programme"}
                  </p>
                  <h3
                    id="internship-modal-title"
                    className="mt-1 text-xl font-extrabold text-white sm:text-2xl"
                  >
                    {step === 0 && selectedProgramme
                      ? selectedProgramme.title
                      : "Internship Application"}
                  </h3>
                  {!submittedData && (
                    <ol
                      aria-label="Application progress"
                      className="mt-4 flex flex-wrap items-center gap-y-2 text-xs font-semibold"
                    >
                      {["Details", "Profile", "Payment"].map((label, i) => {
                        const state =
                          step > i ? "done" : step === i ? "active" : "todo";
                        return (
                          <li
                            key={label}
                            aria-current={
                              state === "active" ? "step" : undefined
                            }
                            className="flex items-center"
                          >
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition ${
                                state === "done"
                                  ? "bg-cyan text-[#05070C]"
                                  : state === "active"
                                    ? "bg-electric text-white shadow-glow"
                                    : "bg-white/10 text-white/45"
                              }`}
                            >
                              {state === "done" ? (
                                <Check
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                i + 1
                              )}
                            </span>
                            <span
                              className={`ml-2 ${
                                state === "todo"
                                  ? "text-white/40"
                                  : "text-white"
                              }`}
                            >
                              {label}
                            </span>
                            {i < 2 && (
                              <span
                                aria-hidden="true"
                                className={`mx-3 h-px w-6 sm:w-10 ${
                                  step > i ? "bg-cyan/60" : "bg-white/15"
                                }`}
                              />
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close application form"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {submittedData ? (
                <motion.div
                  role="status"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-6 rounded-2xl border border-cyan/40 bg-cyan/10 p-6 text-center sm:p-8"
                >
                  <CheckCircle2
                    className="mx-auto h-10 w-10 text-cyan"
                    aria-hidden="true"
                  />
                  <h4 className="mt-4 text-xl font-extrabold text-white">
                    Application &amp; Payment Proof Submitted
                  </h4>
                  <p className="mt-2 font-mono text-sm font-bold text-cyan">
                    Reference ID: {submittedData.applicationRefId}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-white/75">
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
                    credentials will be sent to {submittedData.email}.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={resetForm}
                    >
                      Submit another application
                    </Button>
                    <Button type="button" onClick={closeModal}>
                      Done
                    </Button>
                  </div>
                </motion.div>
              ) : step === 0 && selectedProgramme ? (
                <div className="mt-6 space-y-5">
                  {liveProgrammes.length > 1 && (
                    <div>
                      <label
                        htmlFor="preview-programme-switch"
                        className="text-xs font-semibold uppercase tracking-wider text-white/50"
                      >
                        Selected Track
                      </label>
                      <select
                        id="preview-programme-switch"
                        value={selectedProgramme._id}
                        onChange={handleProgrammeSelect}
                        className={inputClass}
                      >
                        {liveProgrammes.map((p) => (
                          <option
                            key={p._id}
                            value={p._id}
                            className="bg-[#0A0F1C] text-white"
                          >
                            {p.title} ({p.domain})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selectedProgramme.posterUrl && (
                    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#05070C]">
                      <img
                        src={selectedProgramme.posterUrl}
                        alt={`${selectedProgramme.title} poster`}
                        className="mx-auto max-h-[28rem] w-auto max-w-full object-contain"
                      />
                    </div>
                  )}

                  {/* Quick Summary Cards */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-white/10 bg-[#05070C] p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
                        <CalendarClock className="h-3.5 w-3.5 text-cyan" />
                        <span>Duration</span>
                      </p>
                      <p className="mt-1.5 text-sm font-bold text-white">
                        {selectedProgramme.duration || "To be announced"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#05070C] p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
                        <MonitorSmartphone className="h-3.5 w-3.5 text-cyan" />
                        <span>Format</span>
                      </p>
                      <p className="mt-1.5 text-sm font-bold text-white">
                        {selectedProgramme.trainingFormat || "Online"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#05070C] p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
                        <CreditCard className="h-3.5 w-3.5 text-cyan" />
                        <span>Programme Fee</span>
                      </p>
                      <p className="mt-1.5 text-sm font-bold text-cyan">
                        {selectedProgramme.programmeFee?.amount != null
                          ? `${selectedProgramme.programmeFee.currency || "INR"} ${selectedProgramme.programmeFee.amount}`
                          : selectedProgramme.programmeFee?.feeNote ||
                            "Shared prior to enrollment"}
                      </p>
                    </div>
                  </div>

                  {/* Full Description */}
                  <div className="rounded-2xl border border-white/10 bg-[#05070C] p-5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan">
                      Programme Overview
                    </h4>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-white/80">
                      {selectedProgramme.description}
                    </p>
                    <div className="mt-4 border-t border-white/10 pt-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-white/55">
                        Eligibility
                      </p>
                      <p className="mt-1 text-sm text-white/75">
                        {selectedProgramme.eligibility ||
                          "Open to college students, freshers, and aspiring developers eager to gain hands-on project experience."}
                      </p>
                    </div>
                  </div>

                  {/* Learning Objectives / Benefits */}
                  <div className="rounded-2xl border border-white/10 bg-[#05070C] p-5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-cyan">
                      What You Will Learn &amp; Receive
                    </h4>
                    <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                      {programmeHighlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs leading-relaxed text-white/80"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Discount & Register Callout */}
                  <div className="rounded-2xl border border-cyan/40 bg-gradient-to-r from-electric/20 via-[#0E1833] to-cyan/15 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/40 bg-cyan/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cyan">
                          <Tag className="h-3 w-3" aria-hidden="true" />
                          <span>Special Student Discount Available</span>
                        </span>
                        <h4 className="mt-2 text-base font-extrabold text-white">
                          Discounted Fee Open for This Cohort!
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-white/75">
                          {selectedProgramme.programmeFee?.feeNote &&
                          selectedProgramme.programmeFee.feeNote !==
                            "Fee details will be shared before enrollment"
                            ? selectedProgramme.programmeFee.feeNote
                            : "Special early-bird student discount is applied on this batch. Seats are limited—register now to lock in your spot!"}
                        </p>
                      </div>

                      {selectedProgramme.programmeFee?.amount != null && (
                        <div className="rounded-xl border border-white/15 bg-[#05070C]/80 px-4 py-2.5 text-center">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                            Offer Fee
                          </p>
                          <p className="text-lg font-extrabold text-cyan">
                            {selectedProgramme.programmeFee.currency || "INR"}{" "}
                            {selectedProgramme.programmeFee.amount}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/10 pt-4">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={closeModal}
                    >
                      Close
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setStep(1)}
                      className="group"
                    >
                      <span>Register Now</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Button>
                  </div>
                </div>
              ) : step === 1 ? (
                <form
                  onSubmit={handleNextToPayment}
                  noValidate
                  className="mt-6 space-y-4"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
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

                    <div>
                      <label
                        htmlFor="intern-email"
                        className="text-sm font-semibold text-white"
                      >
                        Email Address <span className="text-red-400">*</span>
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
                    <div>
                      <label
                        htmlFor="intern-phone"
                        className="text-sm font-semibold text-white"
                      >
                        Phone Number <span className="text-red-400">*</span>
                      </label>
                      <input
                        id="intern-phone"
                        type="tel"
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

                    <div>
                      <label
                        htmlFor="intern-programme"
                        className="text-sm font-semibold text-white"
                      >
                        Internship Programme{" "}
                        <span className="text-red-400">*</span>
                      </label>
                      <select
                        id="intern-programme"
                        value={formValues.programmeId}
                        onChange={handleProgrammeSelect}
                        aria-invalid={!!errors.domain}
                        className={inputClass}
                      >
                        <option value="" className="bg-[#0A0F1C] text-white">
                          Select a programme…
                        </option>
                        {liveProgrammes.map((p) => (
                          <option
                            key={p._id}
                            value={p._id}
                            className="bg-[#0A0F1C] text-white"
                          >
                            {p.title} ({p.domain})
                            {p.programmeFee?.amount != null
                              ? ` — ${p.programmeFee.currency || "INR"} ${p.programmeFee.amount}`
                              : ""}
                          </option>
                        ))}
                      </select>
                      {errors.domain && (
                        <p className="mt-1 text-xs text-red-400">
                          {errors.domain}
                        </p>
                      )}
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
                    <div>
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

                    <div>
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
                      Technical Skills <span className="text-red-400">*</span>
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
                      className={`mt-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3.5 transition ${
                        errors.resume
                          ? "border-red-500 bg-red-500/5"
                          : "border-white/20 bg-[#05070C] hover:border-cyan/60 hover:bg-white/[0.03]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-electric/15 text-cyan">
                          {resumeFile ? (
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Upload className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">
                            {resumeFile
                              ? resumeFile.name
                              : "Upload PDF, DOC, or DOCX file"}
                          </p>
                          <p className="text-xs text-white/45">
                            {resumeFile
                              ? `${(resumeFile.size / 1024).toFixed(0)} KB`
                              : "Max file size: 5 MB"}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white">
                        {resumeFile ? "Replace" : "Browse"}
                      </span>
                    </label>
                    <input
                      id="intern-resume"
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={handleResumeChange}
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
                    <label
                      htmlFor="intern-motivation"
                      className="text-sm font-semibold text-white"
                    >
                      Why do you want to join SRAVORA?{" "}
                      <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      id="intern-motivation"
                      rows={3}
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

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    {selectedProgramme ? (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setStep(0)}
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to Details</span>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={closeModal}
                      >
                        Cancel
                      </Button>
                    )}
                    <Button type="submit" className="group">
                      <span>Continue to Payment</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-6 space-y-5"
                >
                  <div className="rounded-2xl border border-cyan/30 bg-[#05070C] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-cyan">
                          Selected Programme
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-white">
                          {selectedProgramme?.title || formValues.domain}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-white/50">Programme Fee</p>
                        <p className="text-base font-extrabold text-cyan">
                          {selectedProgramme?.programmeFee?.amount != null
                            ? `${selectedProgramme.programmeFee.currency || "INR"} ${selectedProgramme.programmeFee.amount}`
                            : selectedProgramme?.programmeFee?.feeNote ||
                              "Pay programme fee"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid items-center gap-5 sm:grid-cols-[200px_1fr]">
                      <div className="flex flex-col items-center justify-center rounded-2xl border border-white/15 bg-white p-3">
                        {scannerImageSrc ? (
                          <img
                            src={scannerImageSrc}
                            alt="SRAVORA Technologies Bank Payment Scanner"
                            className="h-44 w-44 object-contain"
                          />
                        ) : (
                          <div className="flex h-44 w-44 flex-col items-center justify-center text-center text-xs text-slate-600">
                            <QrCode className="mb-2 h-10 w-10 text-slate-400" />
                            <span>
                              Bank scanner not configured yet. Contact{" "}
                              {siteSettings?.supportEmail ||
                                "hello@sravoratechnologies.com"}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2.5 text-xs text-white/75">
                        <p className="text-sm font-bold text-white">
                          Scan &amp; Pay to{" "}
                          {siteSettings?.paymentAccountName ||
                            "SRAVORA Technologies"}
                        </p>
                        {siteSettings?.paymentUpiId && (
                          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
                            <span className="text-white/50">UPI ID:</span>
                            <span className="font-mono font-bold text-cyan">
                              {siteSettings.paymentUpiId}
                            </span>
                            <button
                              type="button"
                              onClick={copyUpi}
                              className="ml-auto inline-flex items-center gap-1 rounded border border-white/15 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-white/10"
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
                          <p className="whitespace-pre-line rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-white/70">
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
                      className={`mt-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3.5 transition ${
                        errors.paymentScreenshot
                          ? "border-red-500 bg-red-500/5"
                          : "border-white/20 bg-[#05070C] hover:border-cyan/60 hover:bg-white/[0.03]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-electric/15 text-cyan">
                          <ImageIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">
                            {paymentFile
                              ? paymentFile.name
                              : "Upload PNG, JPG, JPEG, or WEBP screenshot"}
                          </p>
                          <p className="text-xs text-white/45">
                            {paymentFile
                              ? `${(paymentFile.size / 1024).toFixed(0)} KB`
                              : "Max file size: 5 MB"}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white">
                        {paymentFile ? "Replace" : "Browse"}
                      </span>
                    </label>
                    <input
                      id="intern-payment-screenshot"
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      onChange={handlePaymentFileChange}
                      aria-invalid={!!errors.paymentScreenshot}
                      className="sr-only"
                    />
                    {errors.paymentScreenshot && (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.paymentScreenshot}
                      </p>
                    )}

                    {paymentPreviewUrl && (
                      <div className="mt-3 overflow-hidden rounded-xl border border-white/15 bg-[#05070C] p-2">
                        <img
                          src={paymentPreviewUrl}
                          alt="Payment screenshot preview"
                          className="mx-auto max-h-48 rounded-lg object-contain"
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

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setStep(1)}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back to Form</span>
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="disabled:opacity-60"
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
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
