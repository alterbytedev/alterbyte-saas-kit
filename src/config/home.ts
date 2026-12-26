import { homeAreas } from "./home-features";
import { siteConfig } from "./site";

/** The small screens drawn in `src/components/home/PreviewScreens.tsx`. */
export type PreviewName =
  | "members"
  | "roles"
  | "secondStep"
  | "signInSettings"
  | "payments"
  | "provider"
  | "tasks"
  | "bell"
  | "chart"
  | "feed"
  | "editor"
  | "files"
  | "survey"
  | "answers"
  | "error"
  | "speed";

export interface HomeItem {
  title: string;
  text: string;
}

/** One tab with features. A phone shows only the first preview. */
export interface HomeArea extends HomeItem {
  /** Short: two of them stand next to each other on a phone. */
  tab: string;
  previews: [PreviewName, PreviewName];
  items: HomeItem[];
}

/** One way the app and the other system talk, with the code of both sides. */
export interface HomeTalk {
  tab: string;
  text: string;
  messages: { from: "app" | "service"; text: string }[];
  appCode: string;
  serviceCode: string;
}

export interface HomeLink {
  label: string;
  /** An address in the app, a part of this page (`#start`) or a full `https://` address. */
  href: string;
}

export interface HomeContent {
  /** Title in the browser tab and in search results. */
  pageTitle: string;
  hero: { title: string; text: string; actions: HomeLink[] };
  features: { title: string; text: string; areas: HomeArea[] };
  systems: { title: string; text: string; app: string; service: string; talks: HomeTalk[]; items: HomeItem[] };
  building: {
    title: string;
    text: string;
    /** One step: what a person types, and what the AI does with it. */
    steps: { title: string; prompts: string[]; runs: string[] }[];
    shortcut: { text: string; command: string };
    items: HomeItem[];
  };
  start: { title: string; text: string; steps: string[]; codeTitle: string; code: string; link: HomeLink };
  questions: { title: string; items: { question: string; answer: string }[] };
  closing: { title: string; text: string; actions: HomeLink[] };
}

const createAccount: HomeLink = { label: "Create account", href: "/signup" };
const getCode: HomeLink = { label: "Get the code", href: siteConfig.githubUrl };

/**
 * All text of the homepage. Change it here; the design follows. The features are in `home-features.ts`.
 *
 * - Add, remove or reorder `areas`, `talks`, `items` and `steps` freely.
 * - Empty the main list of a part (`areas: []`, `talks: []`, `steps: []`) to hide that whole part of the page.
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
    text: "Customers, sign-in, payments, background work, notifications and a link to your Python scripts, already working together. Your team adds the pages that make the product yours.",
    actions: [createAccount, getCode],
  },

  features: {
    title: "Everything that is already in it",
    text: "These parts take months to build and are hard to add later. Pick an area to see what you get.",
    areas: homeAreas,
  },

  systems: {
    title: "Your app and your Python scripts, talking to each other",
    text: "People use the app, in TypeScript. Next to it runs a Python service for calculations, models and automation. They send each other signed messages, in both directions.",
    app: "The app, TypeScript",
    service: "Your service, Python",
    talks: [
      {
        tab: "Quick question",
        text: "Someone is waiting for the answer: a price, a check, a calculation.",
        messages: [
          { from: "app", text: "How many days is this delivery?" },
          { from: "service", text: "1 day" },
        ],
        appCode: `const { days } = await callSystem(
  automation,
  "/delivery-days",
  {
    answer: z.object({ days: z.number() }),
    body: { country, kilos },
  }
);`,
        serviceCode: `@app.post("/delivery-days")
def delivery_days(_: SignedId, parcel: Parcel):
    days = jobs.delivery_days(
        parcel.country, parcel.kilos
    )
    return {"days": days}`,
      },
      {
        tab: "Long work",
        text: "A forecast, an import, a model, of seconds or of hours. The app shows the progress, and the bell rings at the end.",
        messages: [
          { from: "app", text: "Do this job of 3 hours" },
          { from: "service", text: "Accepted" },
          { from: "service", text: "50% done" },
          { from: "service", text: "Finished" },
        ],
        appCode: `await callSystem(automation, "/jobs", {
  answer: z.object({
    accepted: z.literal(true),
  }),
  body: { seconds: input.seconds, callback },
  key: \`task-\${id}-\${attempt}\`,
});`,
        serviceCode: `def run_for(seconds, on_progress):
    step = min(max(seconds / 20, 1), 60)
    done = 0.0
    while done < seconds:
        time.sleep(min(step, seconds - done))
        done += step
        on_progress(min(int(done * 100 / seconds), 100))`,
      },
      {
        tab: "News",
        text: "A script finds something, also at night. The app hears it, saves it and tells the right people.",
        messages: [
          { from: "service", text: "Only 3 desk lamps left" },
          { from: "app", text: "Received" },
        ],
        appCode: `export const stockLow = defineEvent({
  data: stockSchema,
  handle: async (stock) => () =>
    notify([stock.userId], {
      title: \`\${stock.product} is almost sold out\`,
    }),
});`,
        serviceCode: `send_event(
    "stock.low",
    {
        "userId": user_id,
        "product": "Desk lamp",
        "left": 3,
    },
    event_id=f"stock-{day}",
)`,
      },
    ],
    items: [
      { title: "Signed both ways", text: "Each side checks that a message is real and recent. Strangers are refused." },
      { title: "Handled once", text: "The same message sent twice, after a lost connection, does no harm." },
      { title: "Tools of others too", text: "Call any API with its key and receive its webhooks in the same way." },
      { title: "API document", text: "An OpenAPI file of the routes that others may call, for Postman or a code generator." },
      { title: "Not only Python", text: "The messages are plain HTTP with JSON, so any language can join." },
      { title: "Ready to run", text: "The Python service comes with examples, tests and its own Docker file." },
    ],
  },

  building: {
    title: "From idea to feature in three steps",
    text: "You write what you want in your own words. The project has rules that tell Claude Code, Cursor and Codex which steps to follow, and which scripts to run.",
    steps: [
      {
        title: "Agree on what it is",
        prompts: ["Make a spec for invoices: number, customer, amount, due date.", "OK"],
        runs: [
          "Starts the spec with npm run generate:spec",
          "Asks at most three questions, and waits",
          "After your OK, splits the work into tasks",
        ],
      },
      {
        title: "Build it in small steps",
        prompts: ["Next task of invoices."],
        runs: [
          "First builds the list with npm run generate:feature",
          "Changes what your spec says differently, and tests it",
          "Stops after one task",
        ],
      },
      {
        title: "Have it checked",
        prompts: ["Review this branch."],
        runs: ["Reads what changed", "Lists the mistakes", "Repairs the ones you choose"],
      },
    ],
    shortcut: {
      text: "Only a simple list? One command writes the table, page, forms, access and tests, without AI:",
      command: "npm run generate:feature invoice number:text amount:money",
    },
    items: [
      { title: "Five skills", text: "Fixed steps for a feature, its next task, a bug, a review and another system." },
      { title: "Specs you can read", text: "Before code there is one page that says what will be built, and who may use it." },
      { title: "Tests that watch the rules", text: "Access, data of tenants, layout, speed and use with a keyboard are checked. A new table without a spec fails." },
      { title: "Guides for people", text: "Clear documents for every part, from the first start to a new version online." },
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
        answer: "SAML, and working without internet. Payments are in it, but you bring your own Stripe or Xendit account.",
      },
      {
        question: "Where can I run it?",
        answer: "On Vercel, on your own Ubuntu or Debian server with one script, or anywhere that runs Docker. It needs a PostgreSQL database; the script installs one.",
      },
      {
        question: "Do I need an email service?",
        answer: "Not while developing: emails are printed in your terminal. A public site needs one, for verification and password reset links.",
      },
      {
        question: "Do I have to use all of it?",
        answer: "No. Payments, passkeys, the second step, single sign-on, file storage and the Python service stay off until you set them up.",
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
