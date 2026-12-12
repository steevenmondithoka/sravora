// Only the changed part: rename the nav label (route stays /portfolio so existing links keep working).
export const navLinks = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Services", to: "/services", children: true },
  { label: "Industries", to: "/industries" },
  { label: "Our Work", to: "/portfolio" },
  { label: "Pricing", to: "/pricing" },
  { label: "Careers", to: "/careers" },
  { label: "Contact", to: "/contact" },
];
export const legalLinks = [
  { label: "Privacy policy", to: "/privacy-policy" },
  { label: "Terms and conditions", to: "/terms-and-conditions" },
];

// Placeholders: replace before launch.
export const company = {
  email: "hello@sravoratechnologies.com",
  phone: "+91 7893834064",
  address: "Hyderabad, Telangana, India",
  linkedin: "https://www.linkedin.com/company/sravoratechnologies",
  instagram: "https://www.instagram.com/sravoratechnologies",
};
