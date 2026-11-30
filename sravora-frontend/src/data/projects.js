export const categories = [
  "All",
  "E-commerce",
  "Education",
  "Custom software",
  "Web app",
];

export const projects = [
  {
    slug: "minikart",
    title: "MiniKart",
    type: "E-commerce platform",
    kind: "shop",
    category: "E-commerce",
    image:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80",
    imageAlt: "Online store checkout and digital retail commerce workflow",
    blurb:
      "An online store with catalogue browsing, cart, checkout and order management.",
    tags: ["E-commerce", "Web app"],
    overview:
      "MiniKart is an online store covering the core shopping journey: browsing a catalogue, building a cart, checking out and managing orders.",
    features: [
      "Product catalogue with browsing and search",
      "Shopping cart and checkout flow",
      "Order management",
      "Responsive storefront",
    ],
    tech: ["React", "Tailwind CSS", " Node.js", "mongoDB", "Express"],
    demo: "",
    repo: "",
  },
  {
    slug: "attendance-management-system",
    title: "Attendance Management System",
    type: "Custom software",
    kind: "table",
    category: "Custom software",
    image:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
    imageAlt: "Analytics and reporting dashboard on a laptop screen",
    blurb:
      "A system for recording attendance, managing records and producing reports.",
    tags: ["Custom software", "Dashboards"],
    overview:
      "A system for recording attendance, maintaining records and producing reports, designed to replace manual registers and spreadsheets.",
    features: [
      "Attendance recording",
      "Record management",
      "Report generation",
      "Dashboard views",
    ],
    tech: ["React", "Node.js", "PostgreSQL"],
    demo: "",
    repo: "",
  },
  {
    slug: "e-learning-platform",
    title: "E-learning Platform",
    type: "Education technology",
    kind: "learn",
    category: "Education",
    image:
      "https://images.unsplash.com/photo-1501504905252-473c47e087f8?auto=format&fit=crop&w=1200&q=80",
    imageAlt: "Digital learning workspace with laptop and study notes",
    blurb:
      "A learning platform for organising courses, lessons and learner progress.",
    tags: ["EdTech", "Web app"],
    overview:
      "A learning platform for organising courses and lessons and following learner progress.",
    features: [
      "Course and lesson organisation",
      "Learner progress tracking",
      "Responsive learner interface",
      "Admin management",
    ],
    tech: ["React", "Tailwind CSS", " Node.js", "mongoDB", "Express"],
    demo: "",
    repo: "",
  },
  {
    slug: "Festival-Events",
    title: "Festival Events",
    type: "Web application",
    kind: "cards",
    category: "Web app",
    image:
      "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80",
    imageAlt: "Clean modern web interface displayed on a laptop",
    blurb: "A modern web application with a clean, responsive interface.",
    tags: ["Web app", "UI/UX"],
    overview:
      "Ornate is a web application focused on a clean, responsive interface and clear visual hierarchy.",
    features: [
      "Responsive layouts",
      "Reusable component design",
      "Accessible interface patterns",
    ],
    tech: ["React", "Tailwind CSS", " Node.js", "mongoDB", "Express"],
    demo: "",
    repo: "",
  },
];
