// Placeholder people and quotes: replace with real, approved client feedback before launch.
// Photos are real portrait photography from Unsplash (900x1125 for the big portrait, 160px for small avatars).
// Swap an id to change a face. If a photo fails to load, the component shows initials instead.
const u = (id, w, h) =>
  `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&crop=faces&q=85&auto=format`;
const person = (id) => ({ image: u(id, 900, 1125), thumb: u(id, 160, 160) });

const photo = {
  rahul: "photo-1507003211169-0a1dd7228f2d",
  ananya: "photo-1494790108377-be9c29b29330",
  vikram: "photo-1500648767791-00dcc994a43e",
  priya: "photo-1438761681033-6461ffad8d80",
  arjun: "photo-1472099645785-5658abf4ff4e",
  meera: "photo-1544005313-94ddf0286df2",
};

export const testimonials = [
  {
    id: "t1",
    ...person(photo.rahul),
    name: "Rahul Mehta",
    role: "Founder",
    company: "Urban Loom",
    project: "E-commerce",
    quote:
      "They turned a rough idea into a working online store in weeks. Orders went up and our team finally stopped chasing spreadsheets.",
  },
  {
    id: "t2",
    ...person(photo.ananya),
    name: "Ananya Reddy",
    role: "Director",
    company: "BrightPath Academy",
    project: "Education",
    quote:
      "Students and teachers picked it up without any training. Clear screens, fast pages, and support whenever we needed it.",
  },
  {
    id: "t3",
    ...person(photo.vikram),
    name: "Vikram Nair",
    role: "Operations Head",
    company: "Nexa Logistics",
    project: "Custom software",
    quote:
      "Our internal tool replaced three separate systems. They listened first, built second, and delivered on the date they promised.",
  },
  {
    id: "t4",
    ...person(photo.priya),
    name: "Priya Sharma",
    role: "Co-founder",
    company: "Kyro Labs",
    project: "Web applications",
    quote:
      "The app feels fast and polished. Our customers noticed the difference from day one.",
  },
  {
    id: "t5",
    ...person(photo.arjun),
    name: "Arjun Patel",
    role: "Managing Partner",
    company: "Patel & Sons Retail",
    project: "E-commerce",
    quote:
      "Honest estimates, regular updates and no surprises at the end. That is rare, and we will work with them again.",
  },
  {
    id: "t6",
    ...person(photo.meera),
    name: "Meera Iyer",
    role: "Principal",
    company: "Spark Training Institute",
    project: "Education",
    quote:
      "Enrolments moved online smoothly. The dashboard gives us in a minute what used to take a whole afternoon.",
  },
];
