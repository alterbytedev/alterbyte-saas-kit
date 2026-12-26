/** Names and links shared by the public header, footer and dashboard shell. The homepage text is in `home.ts`. */
export const siteConfig = {
  name: "Alterbyte",
  description:
    "Tenants, sign-in, payments, background work and a link to Python, ready for your product on day one.",
  githubUrl: "https://github.com/alterbytedev/alterbyte-saas-kit",
} as const;

export const marketingNavLinks = [
  { href: "/home#features", label: "Features" },
  { href: "/home#systems", label: "Python link" },
  { href: "/home#start", label: "Get started" },
  { href: "/home/userguide", label: "Developer guide" },
  { href: "/dashboard", label: "Dashboard" },
] as const;
