export const statuses = {
  new: { label: "New", tone: "neutral" },
  progress: { label: "In progress", tone: "warning" },
  waiting: { label: "Waiting for customer", tone: "neutral" },
  solved: { label: "Solved", tone: "success" },
} as const;
export type TicketStatus = keyof typeof statuses;
export const statusKeys = Object.keys(statuses) as TicketStatus[];

export const priorities = { 1: "Urgent", 2: "High", 3: "Normal" } as const;

export interface Message {
  id: string;
  from: string;
  time: string;
  text: string;
}

export interface Ticket {
  id: string;
  subject: string;
  customer: string;
  owner: string;
  status: TicketStatus;
  priority: keyof typeof priorities;
  /** Hours left to answer. Below zero is late. */
  hoursLeft: number;
  messages: Message[];
}

export const agents = ["Unassigned", "Dimas Ardi", "Hannah Vogel", "Priya Nair"];

const t = (
  id: number,
  subject: string,
  customer: string,
  owner: number,
  status: TicketStatus,
  priority: Ticket["priority"],
  hoursLeft: number,
  text: string
): Ticket => ({
  id: `T-${id}`,
  subject,
  customer,
  owner: agents[owner],
  status,
  priority,
  hoursLeft,
  messages: [{ id: "1", from: customer, time: "18 Dec, 09:12", text }],
});

export const initialTickets: Ticket[] = [
  t(1048, "Cannot export the monthly report", "Northwind Logistics", 0, "new", 1, -2, "The export stops at 80% and shows no message. We need the report for our board meeting today."),
  t(1047, "Invoice shows the wrong tax rate", "Sagara Foods", 1, "progress", 2, 3, "Invoice INV-2051 uses 10% where it should be 11%."),
  t(1045, "Add two more administrators", "Helix Biotech", 2, "waiting", 3, 20, "Please give Maria and Tom the administrator role."),
  t(1044, "Sign-in email never arrives", "Kappa Retail", 3, "progress", 1, 1, "Three people in our Osaka store do not receive the verification email."),
  t(1041, "Change the billing address", "Aster Insurance", 0, "new", 3, 26, "We moved offices. The new address is in the attached letter."),
  t(1039, "Dashboard is slow after 5 pm", "Meridian Health", 1, "waiting", 2, 12, "Pages take about ten seconds to open every evening."),
  t(1036, "Question about the API limit", "Brightline Energy", 2, "solved", 3, 0, "Is the limit per user or for the whole company?"),
  t(1034, "Remove a former employee", "Orchid Travel", 3, "solved", 2, 0, "Please remove access for j.lind as soon as possible."),
];
