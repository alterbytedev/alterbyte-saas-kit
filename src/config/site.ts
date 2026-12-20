/** Names and links shared by the public header, footer and dashboard shell. */
export const siteConfig = {
  name: "Alterbyte",
  description:
    "Authentication, roles and an admin console, ready for your product on day one.",
  githubUrl: "https://github.com/ramadlana/nextjs-saas-boilerplate-ts",
} as const;

export const marketingNavLinks = [
  { href: "/home#features", label: "Features" },
  { href: "/home/userguide", label: "Developer guide" },
  { href: "/dashboard", label: "Dashboard" },
] as const;
