import { siteConfig } from "./site";

/** The small screens drawn in `src/components/home/FeaturePreviews.tsx`. */
export type PreviewName = "members" | "roles" | "activity" | "error";

export interface HomeLink {
  label: string;
  /** An address in the app, a part of this page (`#start`) or a full `https://` address. */
  href: string;
}

export interface HomeContent {
  /** Title in the browser tab and in search results. */
  pageTitle: string;
  hero: { title: string; text: string; actions: HomeLink[] };
  features: { title: string; text: string; items: { title: string; text: string; preview: PreviewName }[] };
  included: { title: string; text: string; items: { title: string; text: string }[] };
  start: { title: string; text: string; steps: string[]; codeTitle: string; code: string; link: HomeLink };
  questions: { title: string; items: { question: string; answer: string }[] };
  closing: { title: string; text: string; actions: HomeLink[] };
}

const createAccount: HomeLink = { label: "Create account", href: "/signup" };
const getCode: HomeLink = { label: "Get the code", href: siteConfig.githubUrl };

/**
 * All text of the homepage. Change it here; the design follows.
 *
 * - Add, remove or reorder `items` and `steps` freely.
 * - Empty a list (`items: []`) to hide that whole part of the page.
 * - The first action is the filled button. Links to /signup disappear by
 *   themselves while sign-up is closed in Site settings.
 * - Name, menu and footer links are in `site.ts`.
 * - Multi-tenancy off in Site settings does not change this text: the part
 *   about tenants is yours to rewrite.
 */
export const homeContent: HomeContent = {
  pageTitle: `${siteConfig.name}: a starting point for business apps`,

  hero: {
    title: "Start your business app with the hard parts done",
    text: "Accounts, roles, tenants, an activity log and error tracking, already working together. Your team adds the pages that make the product yours.",
    actions: [createAccount, getCode],
  },

  features: {
    title: "What your customers will ask for first",
    text: "These parts take weeks to build and are hard to add later. Here they are in place from the first day.",
    items: [
      {
        title: "Every customer in their own tenant",
        text: "A tenant has its own admins, operators and viewers, who join with an emailed invitation. They see its data, and nobody else does.",
        preview: "members",
      },
      {
        title: "You decide who can open what",
        text: "Give a role access page by page, in the app itself. The server checks it on every page, action and API route.",
        preview: "roles",
      },
      {
        title: "A record of who changed what",
        text: "Tenant admins see changes to members and data in their tenant, for the last 90 days.",
        preview: "activity",
      },
      {
        title: "An error ID instead of a screenshot",
        text: "A user passes on a short code. You search for it and see the line of code, the steps before it and how often it happened.",
        preview: "error",
      },
    ],
  },

  included: {
    title: "Also in the box",
    text: "The groundwork around it, connected and tested.",
    items: [
      { title: "Accounts", text: "Sign-up, sign-in, email verification and password reset, with limits on repeated attempts." },
      { title: "Admin console", text: "Create tenants, choose their admins, see every user, decide what each role can do, and open or close public sign-up." },
      { title: "Components", text: "Tables, forms, charts, calendars, boards, a PDF viewer and CSV import, on phone and desktop." },
      { title: "Writing", text: "An empty page for articles that saves by itself. Paste text from a website and its pictures come along." },
      { title: "Notifications", text: "A bell tells people about invitations, another role or a changed password." },
      { title: "Single sign-on", text: "People from another website of yours come in with one click, and are signed out with it." },
      { title: "Background tasks", text: "Long work goes on when people leave the page. They see how far it is, pause it, and hear when it is done." },
      { title: "Other systems", text: "Call your own Python service or a tool of others, and receive their news, signed and handled once." },
      { title: "Quick search", text: "Ctrl+K opens any page by typing a part of its name." },
      { title: "Forms", text: "One set of rules checks each field in the browser and again on the server." },
      { title: "File storage", text: "Optional uploads to Cloudflare R2." },
      { title: "Ready for AI agents", text: "Short rules, five skills and a feature generator take Codex, Cursor and Claude from your idea to a tested feature." },
    ],
  },

  start: {
    title: "Running on your computer in minutes",
    text: "You need Node.js 24 and Docker, or your own PostgreSQL.",
    steps: [
      "Copy the code and the example settings.",
      "Fill in a secret, as the guide shows.",
      "Install, create the database and start.",
      "Sign in with the local admin account and add your first page.",
    ],
    codeTitle: "Terminal",
    code: `git clone ${siteConfig.githubUrl}
cd alterbyte-saas-kit
cp .env.example .env
docker compose up -d db

# set BETTER_AUTH_SECRET in .env, then:
npm install
npm run db:setup
npm run dev`,
    link: { label: "Read the setup and deploy guide", href: `${siteConfig.githubUrl}#readme` },
  },

  questions: {
    title: "Questions",
    items: [
      {
        question: "What is not included?",
        answer: "Billing. It depends on your product and your customers, so it is left for you to choose.",
      },
      {
        question: "Where can I run it?",
        answer: "The guide covers Vercel with a PostgreSQL database such as Neon. It is a standard Next.js app, so other Node.js hosts can run it too.",
      },
      {
        question: "Do I need an email service?",
        answer: "Not while developing: emails are printed in your terminal. A public site needs one, for verification and password reset links.",
      },
      {
        question: "May I use it for a commercial product?",
        answer: "Yes. The code has the MIT license.",
      },
    ],
  },

  closing: {
    title: "Build the part only you can build",
    text: "Look around with an account of your own, or take the code and start.",
    actions: [createAccount, getCode],
  },
};
