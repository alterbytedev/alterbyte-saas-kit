/** Names and links shared by the public header, footer and dashboard shell. */
export const siteConfig = {
  name: "alterbyte-saas-kit",
  githubUrl: "https://github.com/ramadlana/nextjs-saas-boilerplate-ts",
} as const;

export const marketingNavLinks = [
  { href: "/home#categories", label: "Features" },
  { href: "/home/userguide", label: "User Guide" },
  { href: "/dashboard", label: "Dashboard" },
] as const;
