import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Send,
  RotateCcw,
  AlertCircle,
  Mic,
  MicOff,
  Copy,
  Check,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { sendChatMessage } from "../../services/chatService.js";

const MAX_LEN = 1000;
const STORE_KEY = "sravora_chat_v1";

const SUGGESTIONS = {
  public: [
    "What services do you offer?",
    "Tell me about the internship programme",
    "How does a project start?",
    "How can I contact you?",
  ],
  student: [
    "How do I submit a task?",
    "Where can I download my certificate?",
    "How do I update my profile?",
  ],
  employee: [
    "How do I review student tasks?",
    "How do I give feedback to a student?",
  ],
  admin: [
    "How do I approve an application?",
    "How do I issue a certificate?",
    "Where can I see enquiries?",
  ],
  super_admin: [
    "How do I create an admin?",
    "Where are the audit logs?",
    "What can platform settings change?",
  ],
};

const KNOWN_PATHS =
  "about|services|industries|portfolio|process|careers|contact|login|verify-certificate|forgot-password|privacy-policy|terms-and-conditions";
const TOKEN_RE = new RegExp(
  `(\\*\\*[^*]+\\*\\*|https?:\\/\\/[^\\s)]+|[\\w.+-]+@[\\w-]+\\.[\\w.-]+|(?<![\\w/])\\/(?:${KNOWN_PATHS})(?:\\/[\\w-]+)?)`,
  "gi",
);
const linkCls =
  "font-semibold text-cyan underline decoration-cyan/40 underline-offset-2 hover:decoration-cyan";

function renderInline(text, onNavigate) {
  return text.split(TOKEN_RE).map((part, i) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("/")) {
      return (
        <Link key={i} to={part} onClick={onNavigate} className={linkCls}>
          {part}
        </Link>
      );
    }
    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className={linkCls}
        >
          {part}
        </a>
      );
    }
    if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(part)) {
      return (
        <a key={i} href={`mailto:${part}`} className={linkCls}>
          {part}
        </a>
      );
    }
    return part;
  });
}

function MessageBody({ text, onNavigate }) {
  const lines = text.split("\n").filter((l) => l.trim() !== "");
  const blocks = [];
  let list = [];
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul${blocks.length}`} className="my-1.5 space-y-1 pl-4">
          {list.map((li, i) => (
            <li key={i} className="list-disc marker:text-cyan">
              {renderInline(li, onNavigate)}
            </li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  lines.forEach((line) => {
    const m = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (m) list.push(m[1]);
    else {
      flush();
      blocks.push(
        <p key={`p${blocks.length}`} className="[&:not(:first-child)]:mt-2">
          {renderInline(line, onNavigate)}
        </p>,
      );
    }
  });
  flush();
  return <>{blocks}</>;
}

/**
 * Siri-inspired luminous 3D glass sphere with organic color waves.
 * state: "idle" | "thinking" | "listening"
 */
function SravsOrb({ size = 40, state = "idle" }) {
  const active = state !== "idle";
  const speed = state === "listening" ? 2.4 : state === "thinking" ? 3.2 : 8;

  return (
    <span
      style={{ width: size, height: size }}
      className="relative inline-flex shrink-0 items-center justify-center rounded-full select-none"
      aria-hidden="true"
    >
      {/* Ambient outer halo */}
      <motion.span
        animate={
          active
            ? { scale: [1, 1.3, 1], opacity: [0.65, 0.28, 0.65] }
            : { scale: [1, 1.12, 1], opacity: [0.4, 0.2, 0.4] }
        }
        transition={{
          duration: active ? 1.4 : 3.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className={`absolute inset-0 rounded-full blur-md ${
          state === "listening"
            ? "bg-gradient-to-tr from-emerald-400 via-cyan to-electric"
            : "bg-gradient-to-tr from-electric via-cyan to-violet-500"
        }`}
      />

      {/* Spherical glass container */}
      <span className="relative h-full w-full overflow-hidden rounded-full bg-[#071128] shadow-[inset_0_0_12px_rgba(255,255,255,0.22)] ring-1 ring-white/25">
        {/* Wave blob 1 (Electric Blue) */}
        <motion.span
          animate={{
            rotate: [0, 360],
            scale: active ? [1, 1.25, 0.95, 1] : [1, 1.1, 1],
          }}
          transition={{ duration: speed, repeat: Infinity, ease: "linear" }}
          className="absolute -left-[15%] -top-[15%] h-[85%] w-[85%] rounded-full bg-[#2563eb] opacity-90 mix-blend-screen blur-[6px]"
        />
        {/* Wave blob 2 (Cyan) */}
        <motion.span
          animate={{
            rotate: [360, 0],
            x: active ? [-3, 4, -3] : [-1, 2, -1],
            y: active ? [3, -3, 3] : [1, -1, 1],
          }}
          transition={{
            duration: speed * 0.85,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -bottom-[15%] -right-[10%] h-[82%] w-[82%] rounded-full bg-[#06b6d4] opacity-90 mix-blend-screen blur-[6px]"
        />
        {/* Wave blob 3 (Violet / Emerald when listening) */}
        <motion.span
          animate={{
            rotate: [180, -180],
            scale: active ? [0.9, 1.25, 0.9] : [0.95, 1.08, 0.95],
          }}
          transition={{
            duration: speed * 1.15,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className={`absolute left-[15%] top-[20%] h-[70%] w-[70%] rounded-full opacity-80 mix-blend-screen blur-[6px] ${
            state === "listening" ? "bg-emerald-400" : "bg-violet-500"
          }`}
        />
        {/* Luminous core */}
        <motion.span
          animate={
            active
              ? { scale: [0.85, 1.15, 0.85], opacity: [0.7, 1, 0.7] }
              : { scale: [0.92, 1.04, 0.92], opacity: [0.55, 0.75, 0.55] }
          }
          transition={{
            duration: active ? 1.1 : 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute inset-[24%] rounded-full bg-white/80 blur-[4px]"
        />
        {/* Top glass specular highlight */}
        <span className="absolute inset-x-[14%] top-[6%] h-[28%] rounded-full bg-gradient-to-b from-white/55 to-transparent" />
      </span>
    </span>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={copied ? "Copied" : "Copy reply"}
      title={copied ? "Copied" : "Copy"}
      className="flex h-6 w-6 items-center justify-center rounded-md text-white/40 opacity-0 transition hover:bg-white/10 hover:text-white group-hover:opacity-100 focus:opacity-100"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-400" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

function loadStored() {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch {
    return [];
  }
}

export default function ChatWidget({ mode = "public" }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadStored);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const sendRef = useRef(null);
  const inPortal = mode === "portal";

  const speechSupported = useMemo(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
    [],
  );

  const firstName = user?.fullName?.split(" ")[0];
  const chips = useMemo(
    () => SUGGESTIONS[user?.role] || SUGGESTIONS.public,
    [user?.role],
  );

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      /* storage unavailable */
    }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) {
      recognitionRef.current?.abort?.();
      setListening(false);
      return undefined;
    }
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const mobile = window.innerWidth < 640;
    if (mobile) document.body.style.overflow = "hidden";
    const t = setTimeout(() => inputRef.current?.focus(), 220);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      clearTimeout(t);
    };
  }, [open]);

  // New session identity (login/logout) starts a fresh conversation.
  const roleRef = useRef(user?.role);
  useEffect(() => {
    if (roleRef.current !== user?.role) {
      roleRef.current = user?.role;
      setMessages([]);
      setError("");
    }
  }, [user?.role]);

  const resetTextareaHeight = () => {
    if (inputRef.current) inputRef.current.style.height = "auto";
  };

  const send = useCallback(
    async (text, baseMessages = messages) => {
      const content = text.trim().slice(0, MAX_LEN);
      if (!content || loading) return;
      const next = [...baseMessages, { role: "user", content }];
      setMessages(next);
      setInput("");
      resetTextareaHeight();
      setError("");
      setLoading(true);
      try {
        const reply = await sendChatMessage(next);
        setMessages((m) => [...m, { role: "assistant", content: reply }]);
      } catch (err) {
        setError(err.userMessage || "Something went wrong. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [messages, loading],
  );

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const toggleVoice = () => {
    if (!speechSupported || loading) return;

    if (listening) {
      recognitionRef.current?.stop?.();
      setListening(false);
      return;
    }

    const SpeechRec =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalTranscript = "";

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += chunk;
        else interim += chunk;
      }
      const combined = (finalTranscript || interim).trim().slice(0, MAX_LEN);
      setInput(combined);
    };

    rec.onerror = () => {
      setListening(false);
    };

    rec.onend = () => {
      setListening(false);
      const spoken = finalTranscript.trim();
      if (spoken) {
        sendRef.current?.(spoken);
      }
    };

    recognitionRef.current = rec;
    setError("");
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const retry = () => {
    const last = messages[messages.length - 1];
    if (last?.role !== "user") return;
    send(last.content, messages.slice(0, -1));
  };

  const reset = () => {
    recognitionRef.current?.abort?.();
    setListening(false);
    setMessages([]);
    setError("");
    setInput("");
    resetTextareaHeight();
  };

  const orbState = listening ? "listening" : loading ? "thinking" : "idle";
  const statusText = listening
    ? "Listening…"
    : loading
      ? "Thinking…"
      : "Online · Ready when you call";

  // Internship details page has a sticky Apply bar on mobile — lift the launcher above it.
  const onInternshipDetails = /^\/internships\/[^/]+\/?$/.test(pathname);
  const launcherPos = inPortal
    ? "bottom-24 right-4 lg:bottom-6 lg:right-6"
    : onInternshipDetails
      ? "bottom-24 right-4 sm:bottom-24 lg:bottom-6 lg:right-6"
      : "bottom-5 right-4 sm:bottom-6 sm:right-6";

  return (
    <>
      {/* Sravs Floating Orb Launcher */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="launcher"
            type="button"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            whileHover={{ scale: 1.07, y: -2 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 380, damping: 24 }}
            aria-label="Ask Sravs"
            className={`group fixed ${launcherPos} z-40 flex h-[58px] w-[58px] items-center justify-center rounded-full bg-[#070e21]/90 shadow-[0_14px_38px_-6px_rgba(6,182,212,0.5)] ring-1 ring-white/20 backdrop-blur-xl`}
          >
            {/* Slide-out "Hey Sravs" tooltip on hover */}
            <span className="pointer-events-none absolute right-[70px] hidden translate-x-2 whitespace-nowrap rounded-full border border-white/15 bg-[#091124]/95 px-3.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-xl backdrop-blur-md transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 sm:block">
              Hey Sravs
            </span>
            <SravsOrb size={46} />
            <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full border-2 border-[#05070C] bg-emerald-400">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Sravs Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.section
            key="panel"
            role="dialog"
            aria-label="Sravs AI assistant"
            initial={{ opacity: 0, y: 26, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="fixed inset-0 z-[55] flex h-[100dvh] flex-col overflow-hidden border-white/10 bg-[#060a14]/95 backdrop-blur-2xl sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[630px] sm:max-h-[calc(100vh-3rem)] sm:w-[405px] sm:rounded-3xl sm:border sm:shadow-[0_32px_90px_-15px_rgba(0,0,0,0.95)]"
          >
            {/* Dynamic top ambient aura */}
            <motion.div
              aria-hidden="true"
              animate={{
                opacity: orbState === "idle" ? 0.16 : 0.34,
                scale: orbState === "idle" ? 1 : 1.15,
              }}
              transition={{ duration: 0.5 }}
              className={`pointer-events-none absolute -top-24 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full blur-3xl ${
                listening ? "bg-emerald-400" : "bg-cyan"
              }`}
            />

            {/* Header */}
            <header className="relative flex shrink-0 items-center gap-3 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3.5">
              <SravsOrb size={38} state={orbState} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[15px] font-bold tracking-tight text-white">
                    Sravs
                  </p>
                  <span className="rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-cyan">
                    SRAVORA AI
                  </span>
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/60">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      listening
                        ? "animate-ping bg-emerald-400"
                        : loading
                          ? "animate-pulse bg-cyan"
                          : "bg-emerald-400"
                    }`}
                  />
                  {statusText}
                </p>
              </div>
              {messages.length > 0 && (
                <motion.button
                  type="button"
                  onClick={reset}
                  whileHover={{ rotate: -45 }}
                  whileTap={{ scale: 0.9 }}
                  aria-label="Start a new chat"
                  title="New chat"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                </motion.button>
              )}
              <motion.button
                type="button"
                onClick={() => setOpen(false)}
                whileTap={{ scale: 0.9 }}
                aria-label="Close Sravs"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </header>

            {/* Body */}
            <div
              className="portal-scroll relative flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-4 py-4"
              aria-live="polite"
            >
              {/* Siri-style Empty Hero */}
              {messages.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28 }}
                  className="flex min-h-full flex-col items-center justify-center py-4 text-center"
                >
                  <SravsOrb size={74} state={orbState} />

                  <h3 className="mt-5 text-lg font-bold tracking-tight text-white">
                    {firstName
                      ? `Hey ${firstName}, I'm Sravs`
                      : "Hey there, I'm Sravs"}
                  </h3>
                  <p className="mt-1.5 max-w-[270px] text-xs leading-relaxed text-white/60">
                    {user
                      ? "Your SRAVORA assistant. Ask me about your portal, tasks, certificates, or our company."
                      : "Your SRAVORA assistant. Ask about our services, internship programme, careers, or contact info."}
                  </p>

                  {/* Quick Prompt Cards */}
                  <div className="mt-6 w-full space-y-2 text-left">
                    {chips.map((c, idx) => (
                      <motion.button
                        key={c}
                        type="button"
                        onClick={() => send(c)}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.08 + idx * 0.05 }}
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.98 }}
                        className="group flex w-full items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-white/85 transition hover:border-cyan/35 hover:bg-white/[0.07] hover:text-white"
                      >
                        <span className="truncate">{c}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-white/35 transition group-hover:text-cyan" />
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                /* Conversation Thread */
                messages.map((m, i) =>
                  m.role === "user" ? (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.18 }}
                      className="flex justify-end"
                    >
                      <div className="max-w-[82%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-gradient-to-br from-electric to-[#3b82f6] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white shadow-[0_8px_24px_-8px_rgba(37,99,235,0.55)] ring-1 ring-white/15">
                        {m.content}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.22 }}
                      className="group max-w-[90%]"
                    >
                      <div className="mb-1 flex items-center justify-between px-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan/80">
                          Sravs
                        </span>
                        <CopyButton text={m.content} />
                      </div>
                      <div className="break-words rounded-2xl rounded-tl-sm border border-white/[0.08] bg-white/[0.045] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white/90 shadow-sm">
                        <MessageBody
                          text={m.content}
                          onNavigate={() =>
                            window.innerWidth < 640 && setOpen(false)
                          }
                        />
                      </div>
                    </motion.div>
                  ),
                )
              )}

              {/* Siri Wave Thinking Indicator */}
              {loading && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-cyan/20 bg-white/[0.045] px-3.5 py-2.5"
                  aria-label="Sravs is thinking"
                >
                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3].map((bar) => (
                      <motion.span
                        key={bar}
                        animate={{
                          scaleY: [0.4, 1.35, 0.4],
                          opacity: [0.45, 1, 0.45],
                        }}
                        transition={{
                          duration: 0.85,
                          repeat: Infinity,
                          delay: bar * 0.14,
                          ease: "easeInOut",
                        }}
                        className="h-3.5 w-[3px] rounded-full bg-gradient-to-t from-electric to-cyan"
                      />
                    ))}
                  </div>
                  <span className="text-xs font-medium text-white/65">
                    Sravs is thinking…
                  </span>
                </motion.div>
              )}

              {/* Error */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-2 rounded-2xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                  <div className="min-w-0 flex-1">
                    <p>{error}</p>
                    {messages[messages.length - 1]?.role === "user" && (
                      <button
                        type="button"
                        onClick={retry}
                        className="mt-1.5 font-semibold text-white underline underline-offset-2"
                      >
                        Try again
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
              <div ref={endRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="shrink-0 border-t border-white/[0.08] bg-white/[0.02] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <div
                className={`flex items-end gap-1.5 rounded-2xl border bg-white/[0.04] px-2 py-1.5 transition ${
                  listening
                    ? "border-emerald-400/50 bg-emerald-500/[0.06] ring-2 ring-emerald-400/15"
                    : "border-white/10 focus-within:border-cyan/45 focus-within:bg-white/[0.06] focus-within:ring-2 focus-within:ring-cyan/10"
                }`}
              >
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  maxLength={MAX_LEN}
                  onChange={(e) => {
                    setInput(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 110)}px`;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  placeholder={
                    listening ? "Listening… speak now" : "Ask Sravs…"
                  }
                  aria-label="Message Sravs"
                  className="max-h-[110px] min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-white placeholder-white/40 focus:outline-none"
                />

                {speechSupported && (
                  <motion.button
                    type="button"
                    onClick={toggleVoice}
                    disabled={loading}
                    whileTap={{ scale: 0.9 }}
                    aria-label={listening ? "Stop listening" : "Speak to Sravs"}
                    title={listening ? "Stop listening" : "Speak to Sravs"}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                      listening
                        ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                        : "text-white/55 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {listening ? (
                      <MicOff className="h-4 w-4 animate-pulse" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                  </motion.button>
                )}

                <motion.button
                  type="submit"
                  disabled={loading || !input.trim()}
                  whileTap={!loading && input.trim() ? { scale: 0.9 } : {}}
                  aria-label="Send message"
                  className="portal-btn-primary h-9 w-9 shrink-0 !rounded-xl !p-0 disabled:opacity-35"
                >
                  <Send className="h-4 w-4" />
                </motion.button>
              </div>
              <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-white/35">
                <span>
                  Sravs can make mistakes. For quotes, contact
                  hello@sravoratechnologies.com.
                </span>
                {input.length > 750 && (
                  <span className="tabular-nums text-white/50">
                    {input.length}/{MAX_LEN}
                  </span>
                )}
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
