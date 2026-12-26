import type { HomeArea } from "./home";

/**
 * Every feature on the homepage, by area. One area is one tab, one item is one feature.
 * Lines between `samples:start` and `samples:end` go away with `npm run samples:remove`.
 */
export const homeAreas: HomeArea[] = [
  {
    tab: "People",
    title: "Every customer in their own space",
    text: "Each customer is a tenant with its own people, roles and data. Nobody sees what belongs to another tenant.",
    previews: ["members", "roles"],
    items: [
      { title: "Many tenants, or one", text: "Serve many customers from one app, or turn it off and run it for one company." },
      { title: "Invitations by email", text: "Tenant admins invite their own people and see who has not joined yet." },
      { title: "Four roles", text: "Super admin, tenant admin, operator and viewer, ready to use." },
      { title: "Access page by page", text: "Decide in the app what each role may open and change. The server checks it every time." },
      { title: "Activity log", text: "Who changed what in a tenant, for the last 90 days." },
      { title: "Admin console", text: "All tenants, users, roles and site settings in one place, for super admins." },
      { title: "Look as someone else", text: "See the app as a user sees it, to help them faster. A bar at the top shows that you are doing it." },
      { title: "Quick search", text: "Ctrl+K opens any page by typing a part of its name." },
    ],
  },
  {
    tab: "Sign-in",
    title: "Safe sign-in, as strict as you need",
    text: "The usual ways to sign in work from the start. Turn on the stricter ones in Site settings when your customers ask for them.",
    previews: ["secondStep", "signInSettings"],
    items: [
      { title: "Accounts", text: "Sign-up, email verification and password reset. Open to everyone, or by invitation only." },
      { title: "Second step", text: "A code from an app on the phone, with backup codes for when the phone is lost." },
      { title: "Passkeys", text: "Sign in with a fingerprint, a face or a security key instead of a password." },
      { title: "Single sign-on", text: "People come in from your other website with one click, and are signed out with it." },
      { title: "Limits on attempts", text: "Someone who keeps guessing passwords or codes is stopped for a while." },
      { title: "Checked on the server", text: "Every page, action and API route checks access itself. Hiding a button is never the only lock." },
      { title: "Safe by default", text: "Security headers with a Content Security Policy, and passwords hashed with Argon2id." },
      { title: "One check for each field", text: "The same rules check a form in the browser and again on the server." },
    ],
  },
  {
    tab: "Payments",
    title: "Take payments abroad and in Indonesia",
    text: "Choose Stripe or Xendit in Site settings. Nothing is charged until you do.",
    previews: ["payments", "provider"],
    items: [
      { title: "Stripe", text: "Cards from anywhere, in dollars, once or every month." },
      { title: "Xendit", text: "Rupiah by bank transfer, e-wallet or card, as one-time payments." },
      { title: "Subscriptions", text: "Customers cancel by themselves and keep what they paid for until the month is over. With Stripe." },
      { title: "Status by itself", text: "The provider tells the app when a payment is done, failed or expired. Each message is checked first." },
      { title: "Your plans in one file", text: "Names and prices in dollars and rupiah, easy to change." },
      { title: "Keys stay secret", text: "They live in the settings of your server, never in the database or on a screen." },
    ],
  },
  {
    tab: "Background work",
    title: "Long work goes on while people do something else",
    text: "A report or an import does not keep anyone waiting. The app shows how far it is and tells people when it is done.",
    previews: ["tasks", "bell"],
    items: [
      { title: "Background tasks", text: "Start one and leave the page. It goes on, also after a new version of the app." },
      { title: "Progress and control", text: "See the percentage, pause, resume, cancel, or try again when it failed." },
      { title: "Notifications", text: "A bell for finished work, invitations, another role or a changed password." },
      { title: "Timed jobs", text: "Work that runs every night or every ten minutes, on Vercel or on your own server." },
      { title: "Live updates", text: "A page can change by itself when something new comes in, without a refresh." },
      { title: "Emails", text: "Invitations, verification and password links, through any SMTP service." },
    ],
  },
  {
    tab: "Screens",
    title: "The screens a business app needs, already built",
    text: "More than 70 components that look alike and work on a phone, with a keyboard and with a screen reader.",
    previews: ["chart", "feed"],
    items: [
      { title: "Tables", text: "Search, sort, filter and pages, for ten rows or many thousands." },
      { title: "Infinite scroll", text: "A list that loads more as people scroll, with a button for those who cannot." },
      { title: "Charts", text: "Lines, bars, donuts and small trends, with the exact figures at hand." },
      { title: "Forms", text: "Dates, choices, sliders, codes and uploads, and long forms in steps." },
      { title: "Calendar and board", text: "A month with events, and cards you drag from column to column." },
      { title: "Chat and comments", text: "Messages between people, and remarks next to a record." },
      { title: "Messages and help", text: "Banners, dialogs, empty pages, questions that fold open, and a clear page for a wrong address." },
      // samples:start
      { title: "Finished example pages", text: "A dashboard, inbox, tickets, invoice, pricing and record page to copy. One command removes them all." },
      // samples:end
    ],
  },
  {
    tab: "Files and writing",
    title: "Documents, pictures and text without another tool",
    text: "People write, upload, read and sign inside your app.",
    previews: ["editor", "files"],
    items: [
      { title: "Article editor", text: "It saves by itself. Paste text from a website or Google Docs and the pictures come along." },
      { title: "Upload", text: "Drag files in and see how far they are. The app checks what a file really is." },
      { title: "File viewer", text: "Look at PDF files and pictures without downloading them." },
      { title: "File storage", text: "Keep uploads in Cloudflare R2. Optional." },
      { title: "Import a spreadsheet", text: "Match the columns of a CSV file, see the mistakes, then import." },
      { title: "Export", text: "Download answers and lists as a CSV file for Excel." },
      { title: "Signatures", text: "Sign with a finger, a mouse or a typed name." },
      { title: "Print and QR codes", text: "Pages that print neatly, and QR codes for links." },
    ],
  },
  {
    tab: "Public pages",
    title: "Open pages for people without an account",
    text: "Your customers, visitors and search engines see a site that is fast and easy to find.",
    previews: ["survey", "answers"],
    items: [
      // samples:start
      { title: "Survey", text: "A form anyone can fill in on a phone. Answers appear live for your team and download as CSV." },
      // samples:end
      { title: "Public forms", text: "Limits against spam, clear errors, and each answer kept with the right tenant." },
      { title: "A homepage of your own", text: "This page, with all its text in two files. Change the words and the design follows." },
      { title: "Two languages", text: "Translate a page into English and Indonesian. Visitors switch by themselves." },
      { title: "Found by search engines", text: "A sitemap for your public pages, while the private ones stay out." },
      { title: "Install as an app", text: "People put your site on the home screen of their phone, with your icon." },
      { title: "Cookie notice", text: "A short note about cookies that people close once." },
      { title: "Speed of real visits", text: "Measures how fast pages open for your visitors, without another service." },
    ],
  },
  {
    tab: "Running it",
    title: "Easy to put online, easy to look after",
    text: "One script or one push puts it online. When something goes wrong, you see what and where.",
    previews: ["error", "speed"],
    items: [
      { title: "Error log", text: "A user passes on a short ID. You see the line of code, the steps before it and how often it happened." },
      { title: "Your own server", text: "One script sets up the database, https and a backup every night." },
      { title: "Vercel", text: "Import the repository, paste the settings, and every push goes online." },
      { title: "Docker", text: "One image for any server that runs containers." },
      { title: "Tested with a full database", text: "Every page and function is measured with 20,000 people and 50,000 projects." },
      { title: "Health check", text: "One address that tells your monitoring whether the site is up." },
    ],
  },
];
