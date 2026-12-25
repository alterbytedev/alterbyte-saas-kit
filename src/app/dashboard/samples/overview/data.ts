/**
 * Everything the sample dashboard shows, made up and the same on every visit.
 * Replace each part with a function of your own service that returns the same shape.
 */
import type { ChartPoint } from "@/components/ui/charts";

const moneyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
export const money = (value: number) => moneyFormat.format(value);

const shortFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
/** "$4.2M", for a chart or a figure with little room. */
export const shortMoney = (value: number) => shortFormat.format(value);

export type PeriodKey = "month" | "quarter" | "year";

export interface Period {
  label: string;
  /** What the change is compared with. */
  before: string;
  /** Name of one point of the chart. */
  unit: string;
  goal: number;
  /** Revenue now and in the period before. */
  revenue: ChartPoint[];
  orders: number[];
  ordersBefore: number;
  /** Share of deliveries on time, in percent. */
  onTime: number[];
  onTimeBefore: number;
  regions: ChartPoint[];
}

export const regionNames = ["Europe", "Asia Pacific", "Americas"];
const regionShares = [[0.46, 0.31, 0.23], [0.44, 0.33, 0.23], [0.45, 0.32, 0.23], [0.42, 0.35, 0.23]];

const round = (value: number) => Math.round(value / 100) * 100;
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function makePeriod(
  { now, earlier, labels, groups, ...rest }: Pick<Period, "label" | "before" | "unit" | "goal" | "ordersBefore" | "onTime" | "onTimeBefore"> & {
    now: number[];
    earlier: number[];
    labels: string[];
    /** Names of the parts of the period, for the regions. */
    groups: string[];
  }
): Period {
  const size = now.length / groups.length;
  return {
    ...rest,
    revenue: now.map((value, i) => ({ label: labels[i], values: [value, earlier[i]] })),
    orders: now.map((value, i) => Math.round(value / (1180 + ((i * 37) % 90)))),
    regions: groups.map((label, i) => {
      const total = sum(now.slice(i * size, (i + 1) * size));
      return { label, values: regionShares[i % regionShares.length].map((share) => round(total * share)) };
    }),
  };
}

/** A busy week with quiet weekends, growing a little. */
const daily = (base: number, growth: number) =>
  Array.from({ length: 28 }, (_, i) => round((base + i * growth) * [1.02, 1.16, 1.09, 1.21, 1.04, 0.62, 0.55][i % 7] * (1 + (((i * 7) % 5) - 2) / 60)));

export const periods: Record<PeriodKey, Period> = {
  month: makePeriod({
    label: "4 weeks",
    before: "vs the 4 weeks before",
    unit: "day",
    goal: 18000,
    now: daily(16400, 170),
    earlier: daily(15600, 70),
    labels: Array.from({ length: 28 }, (_, i) => `Day ${i + 1}`),
    groups: ["Week 1", "Week 2", "Week 3", "Week 4"],
    ordersBefore: 371,
    onTime: [93.1, 94.2, 93.8, 95.1, 94.7, 96.0, 96.4],
    onTimeBefore: 94.1,
  }),
  quarter: makePeriod({
    label: "Quarter",
    before: "vs last quarter",
    unit: "week",
    goal: 115000,
    now: [98400, 101200, 97800, 108600, 112300, 109700, 118900, 116200, 121800, 126400, 124100, 132700],
    earlier: [94100, 95600, 97200, 96300, 99800, 102400, 101100, 104600, 103200, 107900, 106400, 110300],
    labels: Array.from({ length: 12 }, (_, i) => `Week ${i + 1}`),
    groups: ["Month 1", "Month 2", "Month 3"],
    ordersBefore: 1004,
    onTime: [91.8, 92.6, 92.1, 93.9, 94.4, 94.0, 95.3],
    onTimeBefore: 92.7,
  }),
  year: makePeriod({
    label: "Year",
    before: "vs last year",
    unit: "month",
    goal: 400000,
    now: [342000, 351500, 379200, 368400, 391800, 407300, 384600, 398900, 421700, 438200, 461900, 489300],
    earlier: [318400, 322900, 341600, 337200, 349800, 356100, 344700, 352300, 368900, 377400, 389200, 401800],
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    groups: ["Q1", "Q2", "Q3", "Q4"],
    ordersBefore: 3622,
    onTime: [90.2, 91.0, 90.6, 92.4, 93.1, 93.8, 94.6],
    onTimeBefore: 91.3,
  }),
};

/** Share of the revenue. */
export const channels = [
  { label: "Online shop", share: 0.41 },
  { label: "Account managers", share: 0.29 },
  { label: "Partners", share: 0.18 },
  { label: "Phone and email", share: 0.12 },
];

export type OrderState = "waiting" | "packing" | "shipped" | "late";

export interface Order {
  id: string;
  customer: string;
  city: string;
  owner: string;
  state: OrderState;
  /** Days from today; below zero is late. */
  due: number;
  amount: number;
  /** Steps that are done, of the four in `orderSteps`. */
  step: number;
  items: { name: string; count: number }[];
}

export const orderSteps = ["Paid", "Picked", "Packed", "On its way"];

const customers = [
  ["Northwind Logistics", "Hamburg"], ["Helix Biotech", "Basel"], ["Sagara Foods", "Jakarta"], ["Aster Insurance", "Dublin"],
  ["Brightline Energy", "Oslo"], ["Kappa Retail", "Milan"], ["Meridian Health", "Toronto"], ["Orchid Travel", "Singapore"],
  ["Fjord Outdoor", "Bergen"], ["Lumen Studios", "Lisbon"], ["Pacific Tools", "Sydney"],
];
const owners = ["Amara Osei", "Daniel Reyes", "Ingrid Solberg", "Kenji Mori", "Leila Haddad"];
const products = ["Barcode scanner", "Label printer", "Charging dock", "Packing table", "Pallet scale", "Safety vest, size L"];
const states: OrderState[] = ["packing", "late", "waiting", "shipped", "packing", "waiting", "shipped", "late", "packing", "shipped"];

export const orders: Order[] = Array.from({ length: 24 }, (_, i) => {
  const [customer, city] = customers[(i * 4) % customers.length];
  const state = states[i % states.length];
  return {
    id: `SO-${9148 - i * 3}`,
    customer,
    city,
    owner: owners[(i * 3) % owners.length],
    state,
    due: state === "late" ? -1 - (i % 3) : (i * 2) % 9,
    amount: 940 + ((i * 4273) % 16800),
    step: { waiting: 1, packing: 2, late: 2, shipped: 4 }[state],
    items: [
      { name: products[i % products.length], count: 2 + ((i * 7) % 18) },
      { name: products[(i + 2) % products.length], count: 1 + ((i * 5) % 9) },
    ],
  };
});

export const pipeline = [
  { label: "New enquiries", value: 1284 },
  { label: "Qualified", value: 742 },
  { label: "Offer sent", value: 391 },
  { label: "Negotiation", value: 206 },
  { label: "Won", value: 148 },
];

export const sellers = [
  { name: "Ingrid Solberg", initials: "IS", region: "Nordics", deals: 41, revenue: 412200, goal: 380000 },
  { name: "Kenji Mori", initials: "KM", region: "Japan and Korea", deals: 36, revenue: 349800, goal: 356000 },
  { name: "Amara Osei", initials: "AO", region: "West Africa", deals: 33, revenue: 317400, goal: 305000 },
  { name: "Daniel Reyes", initials: "DR", region: "Americas", deals: 24, revenue: 226700, goal: 320000 },
  { name: "Leila Haddad", initials: "LH", region: "Middle East", deals: 14, revenue: 100900, goal: 250000 },
];

export const goals = [
  { label: "Revenue goal", value: 87, detail: "$4.8M of $5.5M", tone: "primary" },
  { label: "Customers who stay", value: 94, detail: "Goal is 92%", tone: "success" },
  { label: "First reply in time", value: 71, detail: "Goal is 90%", tone: "warning" },
] as const;

export const stock = [
  { place: "Hamburg", used: 78 },
  { place: "Singapore", used: 92 },
  { place: "Toronto", used: 54 },
  { place: "Lisbon", used: 98 },
  { place: "Sydney", used: 41 },
];

export const approvals = [
  { id: "a1", title: "Discount of 15% for Kappa Retail", detail: "Daniel Reyes, $18,400 order" },
  { id: "a2", title: "Refund for Aster Insurance", detail: "Leila Haddad, $2,150" },
  { id: "a3", title: "New supplier: Pacific Tools", detail: "Kenji Mori, 3 documents" },
  { id: "a4", title: "Overtime in Hamburg", detail: "Amara Osei, 24 hours" },
];

export const shipments = [
  { id: "s1", title: "Helix Biotech", detail: "2 pallets to Basel", state: "pick", who: "IS" },
  { id: "s2", title: "Orchid Travel", detail: "14 boxes to Singapore", state: "pick", who: "KM" },
  { id: "s3", title: "Fjord Outdoor", detail: "6 boxes to Bergen", state: "pick", who: "AO" },
  { id: "s4", title: "Sagara Foods", detail: "4 pallets to Jakarta", state: "pack", who: "DR" },
  { id: "s5", title: "Meridian Health", detail: "9 boxes to Toronto", state: "pack", who: "LH" },
  { id: "s6", title: "Kappa Retail", detail: "3 pallets to Milan", state: "load", who: "IS" },
  { id: "s7", title: "Lumen Studios", detail: "5 boxes to Lisbon", state: "load", who: "AO" },
  { id: "s8", title: "Northwind Logistics", detail: "7 pallets to Hamburg", state: "load", who: "KM" },
  { id: "s9", title: "Brightline Energy", detail: "1 pallet to Oslo", state: "gone", who: "DR" },
  { id: "s10", title: "Pacific Tools", detail: "11 boxes to Sydney", state: "gone", who: "LH" },
];

/** `day` counts from today, so the calendar is never empty. */
export const plans = [
  { id: "p1", title: "Stock count in Hamburg", day: -9, days: 2, tone: "neutral" },
  { id: "p2", title: "Offer for Meridian Health", day: -4, time: "10:00", tone: "primary" },
  { id: "p3", title: "Weekly sales meeting", day: 0, time: "09:30", tone: "primary" },
  { id: "p4", title: "Truck to Jakarta leaves", day: 1, time: "14:00", tone: "success" },
  { id: "p5", title: "Invoices of the month", day: 3, tone: "warning" },
  { id: "p6", title: "Visit of Kappa Retail", day: 5, time: "11:00", tone: "primary" },
  { id: "p7", title: "Trade fair in Milan", day: 8, days: 3, tone: "success" },
  { id: "p8", title: "Contract with the carrier ends", day: 12, tone: "destructive" },
] as const;

export const costs = [
  {
    id: "operations", label: "Operations", planned: 640000,
    teams: [
      { id: "warehouses", label: "Warehouses", items: [{ label: "Rent", value: 148000 }, { label: "Wages", value: 121500 }, { label: "Energy", value: 38400 }] },
      { id: "transport", label: "Transport", items: [{ label: "Carriers", value: 164200 }, { label: "Fuel", value: 41900 }, { label: "Repairs", value: 17300 }] },
    ],
  },
  {
    id: "commercial", label: "Commercial", planned: 410000,
    teams: [
      { id: "sales", label: "Sales", items: [{ label: "Wages", value: 172600 }, { label: "Commission", value: 48900 }, { label: "Travel", value: 26700 }] },
      { id: "marketing", label: "Marketing", items: [{ label: "Advertising", value: 88300 }, { label: "Trade fairs", value: 52100 }, { label: "Agency", value: 31400 }] },
    ],
  },
  {
    id: "technology", label: "Technology", planned: 300000,
    teams: [
      { id: "product", label: "Product", items: [{ label: "Wages", value: 139800 }, { label: "Contractors", value: 37200 }] },
      { id: "systems", label: "Systems", items: [{ label: "Hosting", value: 46700 }, { label: "Licences", value: 28900 }] },
    ],
  },
];
