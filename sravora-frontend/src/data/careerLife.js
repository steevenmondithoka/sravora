// Photo + FAQ content for the Careers page and the Internship section.
//
// IMAGES: drop real photos into  sravora-frontend/public/images/internship/
// and  sravora-frontend/public/images/life/  using the file names below
// (JPG/WebP, ~1600px wide, under ~300 KB each). Until a file exists, the tile
// shows a designed placeholder, so nothing ever looks broken.
// Edit titles, captions and alt text to describe your actual photos.

export const internshipGallery = [
  {
    src: "/images/internship/pair-programming.png",
    alt: "Interns pair programming at a shared workstation with a mentor nearby",
    tag: "Build",
    icon: "Code2",
    title: "Building together",
    caption: "Students work through real project tasks with a mentor close by.",
  },
  {
    src: "/images/internship/mentor-review.png",
    alt: "A mentor reviewing an intern's work on screen",
    tag: "Mentorship",
    icon: "Users",
    title: "Mentor reviews",
    caption: "Clear, practical feedback on code and design.",
  },
  {
    src: "/images/internship/team-session.png",
    alt: "Interns collaborating around a table during a team session",
    tag: "Teamwork",
    icon: "MessageSquare",
    title: "Team sessions",
    caption: "Plan, discuss and unblock each other.",
  },
  {
    src: "/images/internship/demo-day.jpg",
    alt: "An intern presenting a project demo to the group",
    tag: "Showcase",
    icon: "Rocket",
    title: "Demo time",
    caption: "Present what you built and explain your decisions.",
  },
  {
    src: "/images/internship/certificate.jpg",
    alt: "Interns celebrating completion of the programme",
    tag: "Milestone",
    icon: "Award",
    title: "Completion",
    caption: "Finish the programme and earn your certificate.",
  },
];

export const lifeGallery = [
  {
    src: "/images/life/collaboration.jpg",
    alt: "SRAVORA team members collaborating at a desk",
    tag: "Collaboration",
    icon: "Users",
    title: "Small team, shared ownership",
    caption: "Everyone sees the work from idea to launch.",
  },
  {
    src: "/images/life/design-review.jpg",
    alt: "Team reviewing a product design on a monitor",
    tag: "Craft",
    icon: "Layers",
    title: "Design and code reviews",
    caption: "Quality is a team habit.",
  },
  {
    src: "/images/life/focus.jpg",
    alt: "Engineer focused on building a feature",
    tag: "Focus",
    icon: "Code2",
    title: "Deep work time",
    caption: "Room to think and build well.",
  },
  {
    src: "/images/life/discussion.jpg",
    alt: "Team discussing an approach around a whiteboard",
    tag: "Ideas",
    icon: "Lightbulb",
    title: "Open conversations",
    caption: "Good ideas can come from anyone.",
  },
  {
    src: "/images/life/learning.jpg",
    alt: "Team members learning together",
    tag: "Growth",
    icon: "Sparkles",
    title: "Always learning",
    caption: "Mentoring and knowledge sharing, every week.",
  },
];

export const careerFaqs = [
  {
    q: "Do I need experience to apply?",
    a: "Each full-time role lists what we look for. If you are a student or fresher, the internship programme is built for you.",
  },
  {
    q: "What if no open role fits me?",
    a: "Send a general application and tell us what you want to work on. We read every application.",
  },
  {
    q: "Can I apply to more than one role?",
    a: "Pick the role that fits best. If more than one interests you, mention it in the About you field of your application.",
  },
  {
    q: "How does the internship programme work?",
    a: "It is a paid training and internship programme: participants pay a programme fee, shown on each programme card, and receive a certificate on successful completion. It does not guarantee employment or placement.",
  },
  {
    q: "What happens after I apply?",
    a: "Our team reviews your profile and skills. If there is a fit, we get in touch to talk, and you hear back about the outcome either way.",
  },
];
