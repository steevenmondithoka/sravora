import { CHAT_KNOWLEDGE } from "./chatKnowledge.js";

// Deliberately conservative offline fallback.
// Do not use token-overlap scoring: it often selects unrelated knowledge lines.
const sections = new Map();
let currentSection = "";

for (const line of CHAT_KNOWLEDGE.split(/\r?\n/)) {
  if (line.startsWith("## ")) {
    currentSection = line.slice(3).trim();
    sections.set(currentSection, []);
  } else if (line.startsWith("- ") && currentSection) {
    sections.get(currentSection).push(line.slice(2).trim());
  }
}

function section(name) {
  return sections.get(name) || [];
}

function bullets(lines) {
  return lines.length ? lines.map((line) => `- ${line}`).join("\n") : "";
}

const UNKNOWN =
  "I don't have a reliable answer to that in my current SRAVORA information, and I don't want to guess. Please contact hello@sravoratechnologies.com or use /contact so the team can confirm.";

export function fallbackReply(messages = [], user = null) {
  const latest = String(messages.at(-1)?.content || "").trim();
  const q = latest.toLowerCase().replace(/\s+/g, " ");

  if (!q) return "Please send your question again so I can help.";

  if (
    /^(hi|hello|hey|hii|namaste|good morning|good afternoon|good evening)[!. ]*$/.test(
      q,
    )
  ) {
    return "Hello! 👋 I'm the SRAVORA Assistant. I can help with our services, projects, training and internship programme, careers, and portal guidance. What would you like to know?";
  }

  if (/^(thanks|thank you|thx|thank you so much)[!. ]*$/.test(q)) {
    return "You're welcome! If you have another question about SRAVORA, feel free to ask.";
  }

  if (
    /\b(password|forgot password|reset password|can't log in|cannot log in|login issue|sign in issue)\b/.test(
      q,
    )
  ) {
    return "You can sign in at /login. If you forgot your password, use /forgot-password. Never share your password or OTP in this chat.";
  }

  const prevUserText = messages
    .slice(0, -1)
    .filter((m) => m.role === "user")
    .slice(-2)
    .map((m) => String(m.content || "").toLowerCase())
    .join(" ");

  const asksInternshipFollowup =
    /\b(fee|fees|price|cost|payment|paid|free|stipend|duration|how long|months|weeks|start date|batch date|schedule|online|offline|hybrid|mode|format|apply|application|register|registration|enrol|enroll|tracks?|domains?|eligibility)\b/.test(
      q,
    );
  const prevMentionedInternship =
    /\b(internship|internships|training|programme|program|batch|trainee)\b/.test(
      prevUserText,
    );
  const mentionsServiceTopic =
    /\b(website|web app|mobile app|ecommerce|e-commerce|saas|software|project|services?)\b/.test(
      q,
    );

  const mentionsInternship =
    /\b(internship|internships|training|programme|program|enrol|enroll|batch|trainee)\b/.test(
      q,
    ) ||
    (asksInternshipFollowup &&
      prevMentionedInternship &&
      !mentionsServiceTopic);

  const mentionsCertificate =
    /\b(certificates?|verify certificate|certificate verification)\b/.test(q);

  // Route certificate verification separately unless the user is asking about internship certificates
  if (mentionsCertificate && !mentionsInternship) {
    return "You can verify a certificate at /verify-certificate using its certificate ID. A signed-in student can download an issued certificate from the Certificates section of the Student Portal. I cannot access private certificate records from this chat.";
  }

  if (
    /\b(contact|phone|call|email|office|address|where are you|located|location|reach you)\b/.test(
      q,
    ) &&
    !mentionsInternship
  ) {
    const company = section("Company");
    const contact = company.filter((line) =>
      /\b(Email:|Phone:|based in\b)/i.test(line),
    );
    return contact.length
      ? `${bullets(contact)}\n\nYou can also send the team a message at /contact.`
      : "You can reach us at hello@sravoratechnologies.com or through /contact.";
  }

  if (mentionsInternship) {
    const programme = section(
      "Paid Training & Internship Programme (apply on /careers)",
    );
    if (!programme.length) return UNKNOWN;

    const asksFee = /\b(fee|fees|price|cost|payment|paid|free|stipend)\b/.test(
      q,
    );
    const asksDuration =
      /\b(duration|how long|months|weeks|start date|batch date|schedule)\b/.test(
        q,
      );
    const asksMode = /\b(online|offline|hybrid|mode|format)\b/.test(q);
    const asksApply =
      /\b(apply|application|register|registration|join|enrol|enroll)\b/.test(q);
    const asksBenefits = /\b(certificates?|benefits?|included|outcome)\b/.test(
      q,
    );

    const selected = [];
    if (asksFee)
      selected.push(
        ...programme.filter((line) => /^Programme Fee:/i.test(line)),
      );
    if (asksDuration)
      selected.push(
        ...programme.filter((line) => /^Internship Duration:/i.test(line)),
      );
    if (asksMode)
      selected.push(
        ...programme.filter((line) => /^Training Format:/i.test(line)),
      );
    if (asksBenefits)
      selected.push(
        ...programme.filter((line) => /^Participant benefits:/i.test(line)),
      );

    if (!selected.length || asksApply) {
      selected.push(
        ...programme.filter((line) =>
          /^(Frontend Development|Backend Development|Full Stack Development|Web Development|UI\/UX Design|Software Development|Digital Marketing|Participant benefits):/i.test(
            line,
          ),
        ),
      );
    }

    const unique = [...new Set(selected)];
    const closing = asksApply
      ? "\n\nYou can find the programme information and apply on /careers."
      : "\n\nFor the latest cohort details, contact the team through /contact.";
    return `${bullets(unique.length ? unique : programme)}${closing}`;
  }

  if (
    /\b(jobs?|careers?|vacanc(?:y|ies)|openings?|open positions|hiring|recruit(?:ing|ment)?)\b/.test(
      q,
    )
  ) {
    const openings = section("Job openings");
    return openings.length
      ? `The careers page is /careers. Currently listed openings:\n${bullets(openings)}\n\nPlease check /careers for the latest availability before applying.`
      : "Please check /careers for current job openings.";
  }

  if (
    /\b(services?|what do you offer|what can you build|what do you do|web app|website|mobile app|ecommerce|e-commerce|saas|custom software|api|maintenance|ai solution)\b/.test(
      q,
    )
  ) {
    const services = section("Services (page: /services/<slug>)");
    return services.length
      ? `SRAVORA's services include:\n${bullets(services)}\n\nSee /services for details.`
      : UNKNOWN;
  }

  if (
    /\b(quote|pricing|price|cost|budget|estimate|hire you|start a project)\b/.test(
      q,
    )
  ) {
    return "Project pricing and timelines depend on scope. A project starts with a discovery conversation followed by a written scope and proposal. Please share your requirements via /contact or hello@sravoratechnologies.com.";
  }

  if (/\b(portfolio|projects|previous work|your work|case studies)\b/.test(q)) {
    const projects = section("Portfolio (page: /portfolio/<slug>)");
    return projects.length
      ? `The projects listed in SRAVORA's portfolio knowledge are:\n${bullets(projects)}\n\nBrowse /portfolio for details.`
      : UNKNOWN;
  }

  if (
    /\b(process|workflow|methodology|how do you work|how does a project start|project steps)\b/.test(
      q,
    )
  ) {
    const steps = section("How we work");
    return steps.length
      ? `SRAVORA's project process is:\n${bullets(steps)}\n\nYou can discuss a project through /contact.`
      : UNKNOWN;
  }

  if (
    /\b(technolog(?:y|ies)|tech stack|framework|programming language|tools do you use|react|node)\b/.test(
      q,
    )
  ) {
    const stack = section("Technology");
    return stack.length
      ? `The website lists these technology groups:\n${bullets(stack)}`
      : UNKNOWN;
  }

  if (
    /\b(vision|mission|values|who is sravora|what is sravora|about sravora|about the company)\b/.test(
      q,
    )
  ) {
    const company = section("Company").filter((line) =>
      /^(SRAVORA Technologies|Tagline:|Vision:|Mission:|Value -)/i.test(line),
    );
    return company.length
      ? `${bullets(company)}\n\nMore about the company: /about.`
      : UNKNOWN;
  }

  if (
    user?.role &&
    /\b(portal|dashboard|tab|milestone|submit|profile|enquir(?:y|ies)|audit log|platform setting|admin|mentee|feedback)\b/.test(
      q,
    )
  ) {
    const portalGuidance = {
      student:
        "In the Student Portal, Overview shows your progress and status; Milestones & Tasks is where you view milestones and submit work with a summary or link; Certificates contains downloads once issued; and My Profile lets you update your details.",
      employee:
        "In the Employee Portal, you can view your overview, manage assigned tasks and students or mentees, and provide feedback. I cannot view your assigned records from this chat.",
      admin:
        "The Admin Portal includes Applications, Students, Internships, Employees, Tasks, Certificates, and Enquiries, subject to your assigned permissions. I cannot view or change individual records from this chat.",
      super_admin:
        "The Super Admin console includes Analytics, Admins and permissions, Students, Employees, Audit Logs, and Platform Settings. I cannot view or change private records from this chat.",
    };
    if (portalGuidance[user.role]) return portalGuidance[user.role];
  }

  // Never guess from loose word overlap. This is intentionally an honest handoff.
  return UNKNOWN;
}
