// Placeholders: replace names/quotes with real, approved client feedback.
// Photos are online stock portraits (randomuser.me). Swap for real client photos before launch.
// If an image fails to load, the component falls back to initials.
const photos = [
  "https://randomuser.me/api/portraits/men/32.jpg",
  "https://randomuser.me/api/portraits/women/44.jpg",
  "https://randomuser.me/api/portraits/men/75.jpg",
  "https://randomuser.me/api/portraits/women/68.jpg",
  "https://randomuser.me/api/portraits/men/46.jpg",
  "https://randomuser.me/api/portraits/women/26.jpg",
];
const img = (n) => photos[n - 1];

export const testimonials = [
  {
    id: "t1",
    image: img(1),
    name: "Client One",
    role: "Founder",
    company: "E-commerce client",
    project: "E-commerce",
    quote:
      "They turned a rough idea into a working online store in weeks. Orders went up and our team finally stopped chasing spreadsheets.",
  },
  {
    id: "t2",
    image: img(2),
    name: "Client Two",
    role: "Director",
    company: "Education client",
    project: "Education",
    quote:
      "Students and teachers picked it up without any training. Clear screens, fast pages, and support whenever we needed it.",
  },
  {
    id: "t3",
    image: img(3),
    name: "Client Three",
    role: "Operations Head",
    company: "Custom software client",
    project: "Custom software",
    quote:
      "Our internal tool replaced three separate systems. They listened first, built second, and delivered on the date they promised.",
  },
  {
    id: "t4",
    image: img(4),
    name: "Client Four",
    role: "Co-founder",
    company: "Web app client",
    project: "Web applications",
    quote:
      "The app feels fast and polished. Our customers noticed the difference from day one.",
  },
  {
    id: "t5",
    image: img(5),
    name: "Client Five",
    role: "Managing Partner",
    company: "Retail client",
    project: "E-commerce",
    quote:
      "Honest estimates, regular updates and no surprises at the end. That is rare, and we will work with them again.",
  },
  {
    id: "t6",
    image: img(6),
    name: "Client Six",
    role: "Principal",
    company: "Training institute",
    project: "Education",
    quote:
      "Enrolments moved online smoothly. The dashboard gives us in a minute what used to take a whole afternoon.",
  },
];
