import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Info,
  Loader2,
  MonitorSmartphone,
  QrCode,
  Tag,
  Upload,
} from "lucide-react";
import useSeo from "../hooks/useSeo.js";
import PageHeader from "../components/ui/PageHeader.jsx";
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

export default function InternshipDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [programme, setProgramme] = useState(null);
  const [allProgrammes, setAllProgrammes] = useState([]);
  const [siteSettings, setSiteSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [downloadingBrochure, setDownloadingBrochure] = useState(false);
  const [brochureError, setBrochureError] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Application Form State: step 1 = Applicant Details & Resume, step 2 = Payment
  const [step, setStep] = useState(1);
  const [formValues, setFormValues] = useState(initialForm);
  const [resumeFile, setResumeFile] = useState(null);
  const [paymentFile, setPaymentFile] = useState(null);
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
    } catch (err) {
      setBrochureError(
        err.userMessage || "Unable to download the brochure right now.",
      );
    } finally {
      setDownloadingBrochure(false);
    }
  };

  const scrollToForm = () => {
    document
      .getElementById("apply-form")
      ?.scrollIntoView({ behavior: "smooth" });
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
    scrollToForm();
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
      scrollToForm();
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

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-[#05070C] text-white">
        <div className="flex items-center gap-3 text-sm text-white/70">
          <Loader2 className="h-5 w-5 animate-spin text-cyan" />
          <span>Loading internship details…</span>
        </div>
      </div>
    );
  }

  if (loadError || !programme) {
    return (
      <section className="section bg-[#05070C] text-white">
        <div className="container-x max-w-2xl text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
          <h1 className="mt-4 text-3xl font-extrabold">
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

  return (
    <div className="bg-[#05070C] text-white">
      <PageHeader
        title={programme.title}
        text={`${programme.domain} · ${programme.duration || "Duration TBA"} · ${programme.trainingFormat || "Online"}`}
        crumbs={[
          { label: "Careers", to: "/careers" },
          { label: "Internships", to: "/careers#internships" },
          { label: programme.title },
        ]}
      >
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            onClick={scrollToForm}
            className="group shadow-lg shadow-electric/30"
          >
            <span>Proceed to Application Form</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Button>

          <Button
            type="button"
            variant="onDark"
            disabled={downloadingBrochure}
            onClick={handleDownloadBrochure}
          >
            {downloadingBrochure ? (
              <Loader2 className="h-4 w-4 animate-spin text-cyan" />
            ) : (
              <Download className="h-4 w-4 text-cyan" />
            )}
            <span>
              {downloadingBrochure
                ? "Preparing Brochure…"
                : "Download Brochure (PDF)"}
            </span>
          </Button>
        </div>

        {brochureError && (
          <p className="mt-3 text-xs text-red-300">{brochureError}</p>
        )}
      </PageHeader>

      {/* ───────── Section 1: All Programme Details & Brochure Download ───────── */}
      <section className="section border-b border-white/10 bg-gradient-to-b from-[#05070C] via-[#090E1B] to-[#05070C]">
        <div className="container-x">
          {allProgrammes.length > 1 && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0A0F1C] px-5 py-3.5">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan">
                <GraduationCap className="h-4 w-4" />
                <span>Switch Internship Track</span>
              </span>
              <select
                aria-label="Switch internship programme"
                value={programme._id}
                onChange={handleProgrammeSwitch}
                className="rounded-xl border border-white/15 bg-[#05070C] px-3.5 py-2 text-sm text-white outline-none focus:border-electric"
              >
                {allProgrammes.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title} ({p.domain})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
            {/* Left Column: Poster + Brochure Card */}
            <Reveal className="space-y-6 lg:sticky lg:top-24">
              {programme.posterUrl && (
                <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#0A0F1C] p-3 shadow-2xl shadow-black/70">
                  <img
                    src={programme.posterUrl}
                    alt={`${programme.title} poster`}
                    className="mx-auto max-h-[30rem] w-full rounded-2xl object-contain"
                  />
                </div>
              )}

              {/* Brochure Download Card */}
              <div className="rounded-3xl border border-cyan/30 bg-gradient-to-br from-[#0D162D] via-[#090F1E] to-[#072631] p-6 shadow-xl">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan/15 text-cyan">
                    <FileText className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan">
                      Programme Brochure
                    </p>
                    <h2 className="mt-1 text-lg font-extrabold text-white">
                      Download Official PDF Brochure
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                      Save the full syllabus overview, schedule details,
                      eligibility, fee breakdown, and enrollment steps for{" "}
                      <strong className="text-white">{programme.title}</strong>.
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  disabled={downloadingBrochure}
                  onClick={handleDownloadBrochure}
                  className="mt-5 w-full"
                >
                  {downloadingBrochure ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Preparing PDF…</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      <span>Download Brochure (PDF)</span>
                    </>
                  )}
                </Button>
              </div>
            </Reveal>

            {/* Right Column: Complete Programme Information */}
            <div className="space-y-6">
              {/* 3 Key Info Cards */}
              <Reveal>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/50">
                      <CalendarClock className="h-4 w-4 text-cyan" />
                      <span>Duration</span>
                    </p>
                    <p className="mt-2 text-base font-extrabold text-white">
                      {programme.duration || "To be announced"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/50">
                      <MonitorSmartphone className="h-4 w-4 text-cyan" />
                      <span>Training Format</span>
                    </p>
                    <p className="mt-2 text-base font-extrabold text-white">
                      {programme.trainingFormat || "Online"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0A0F1C] p-5">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/50">
                      <CreditCard className="h-4 w-4 text-cyan" />
                      <span>Programme Fee</span>
                    </p>
                    <p className="mt-2 text-base font-extrabold text-cyan">
                      {feeDisplay}
                    </p>
                  </div>
                </div>
              </Reveal>

              {/* Overview & Eligibility */}
              <Reveal delay={0.05}>
                <div className="rounded-3xl border border-white/10 bg-[#0A0F1C] p-6 sm:p-8">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                    Programme Overview
                  </p>
                  <h2 className="mt-2 text-2xl font-extrabold text-white">
                    About This Track
                  </h2>
                  <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-white/80 sm:text-base">
                    {programme.description}
                  </p>

                  <div className="mt-6 border-t border-white/10 pt-5">
                    <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white/55">
                      Eligibility
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/75">
                      {programme.eligibility ||
                        "Open to college students, freshers, and aspiring developers eager to gain hands-on project experience."}
                    </p>
                  </div>
                </div>
              </Reveal>

              {/* Learning Objectives & Benefits */}
              <Reveal delay={0.1}>
                <div className="rounded-3xl border border-white/10 bg-[#0A0F1C] p-6 sm:p-8">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                    Curriculum &amp; Outcomes
                  </p>
                  <h2 className="mt-2 text-xl font-extrabold text-white sm:text-2xl">
                    What You Will Learn &amp; Receive
                  </h2>
                  <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                    {highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#05070C] p-3.5 text-sm text-white/85"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {programme.learningObjectives?.length > 0 && (
                    <div className="mt-6 border-t border-white/10 pt-5">
                      <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-white/55">
                        Included Participant Benefits
                      </h3>
                      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                        {participantBenefits.map((b) => (
                          <li
                            key={b}
                            className="flex items-center gap-2 text-xs text-white/70"
                          >
                            <Check className="h-3.5 w-3.5 shrink-0 text-cyan" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="mt-5 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.025] p-3 text-xs leading-relaxed text-white/60">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan" />
                    <span>
                      This is a paid educational training and internship
                      programme. Completion provides hands-on project experience
                      and a verified certificate, not guaranteed employment.
                    </span>
                  </p>
                </div>
              </Reveal>

              {/* Discount / Offer Callout */}
              <Reveal delay={0.14}>
                <div className="rounded-3xl border border-cyan/40 bg-gradient-to-r from-electric/20 via-[#0E1833] to-cyan/15 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/40 bg-cyan/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cyan">
                        <Tag className="h-3 w-3" />
                        <span>Student Cohort Offer</span>
                      </span>
                      <h3 className="mt-2 text-lg font-extrabold text-white">
                        Ready to Apply for {programme.title}?
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-white/75">
                        {programme.programmeFee?.feeNote &&
                        programme.programmeFee.feeNote !==
                          "Fee details will be shared before enrollment"
                          ? programme.programmeFee.feeNote
                          : "Seats are limited per cohort. Fill out the application form below to reserve your seat."}
                      </p>
                    </div>
                    {hasFee && (
                      <div className="rounded-2xl border border-white/15 bg-[#05070C]/85 px-5 py-3 text-center">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">
                          Programme Fee
                        </p>
                        <p className="text-xl font-extrabold text-cyan">
                          {feeDisplay}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Section 2: Application Form ───────── */}
      <section id="apply-form" className="section scroll-mt-24 bg-[#05070C]">
        <div className="container-x max-w-3xl">
          <Reveal>
            <div className="rounded-3xl border border-white/15 bg-[#0A0F1C] p-6 shadow-2xl shadow-black/70 sm:p-10">
              <div className="border-b border-white/10 pb-6">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan">
                  Step-by-Step Enrollment
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                  Apply for {programme.title}
                </h2>

                {!submittedData && !applicationsPaused && (
                  <ol
                    aria-label="Application progress"
                    className="mt-5 flex flex-wrap items-center gap-y-2 text-xs font-semibold"
                  >
                    {["Applicant Details & Resume", "Payment & Proof"].map(
                      (label, i) => {
                        const stepNum = i + 1;
                        const state =
                          step > stepNum
                            ? "done"
                            : step === stepNum
                              ? "active"
                              : "todo";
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
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                stepNum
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
                            {i === 0 && (
                              <span
                                aria-hidden="true"
                                className={`mx-3 h-px w-8 sm:w-12 ${
                                  step > 1 ? "bg-cyan/60" : "bg-white/15"
                                }`}
                              />
                            )}
                          </li>
                        );
                      },
                    )}
                  </ol>
                )}
              </div>

              {applicationsPaused ? (
                <div className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-6 text-sm text-amber-100">
                  Internship applications are temporarily paused. Please check
                  back soon or reach out at{" "}
                  <span className="font-semibold text-white">
                    {siteSettings?.supportEmail ||
                      "hello@sravoratechnologies.com"}
                  </span>
                  .
                </div>
              ) : submittedData ? (
                <div
                  role="status"
                  className="mt-6 rounded-2xl border border-cyan/40 bg-cyan/10 p-6 text-center sm:p-8"
                >
                  <CheckCircle2 className="mx-auto h-10 w-10 text-cyan" />
                  <h3 className="mt-4 text-xl font-extrabold text-white">
                    Application &amp; Payment Proof Submitted
                  </h3>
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
                    <Button to="/careers#internships">
                      Back to Internships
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
                        Selected Programme
                      </label>
                      <input
                        id="intern-programme"
                        type="text"
                        readOnly
                        value={`${programme.title} (${programme.domain})`}
                        className={`${inputClass} cursor-not-allowed opacity-80`}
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
                            <FileText className="h-4 w-4" />
                          ) : (
                            <Upload className="h-4 w-4" />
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

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                    <Button
                      type="button"
                      variant="secondary"
                      to="/careers#internships"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>All Internships</span>
                    </Button>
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
                          {programme.title}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-white/50">Programme Fee</p>
                        <p className="text-base font-extrabold text-cyan">
                          {feeDisplay}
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
                          <ImageIcon className="h-4 w-4" />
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

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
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
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
