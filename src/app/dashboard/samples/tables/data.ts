export interface Invoice {
  id: string;
  customer: string;
  region: string;
  status: "paid" | "open" | "overdue";
  due: Date;
  amount: number;
}

const customers = ["Northwind Logistics", "Helix Biotech", "Sagara Foods", "Aster Insurance", "Brightline Energy", "Kappa Retail", "Meridian Health", "Orchid Travel"];
const regions = ["Asia Pacific", "Europe", "Americas"];

/** 34 made-up invoices that are the same on every visit. */
export const invoices: Invoice[] = Array.from({ length: 34 }, (_, i) => ({
  id: `INV-${2041 + i}`,
  customer: customers[(i * 5) % customers.length],
  region: regions[i % regions.length],
  status: i % 7 === 3 ? "overdue" : i % 3 === 0 ? "open" : "paid",
  due: new Date(Date.UTC(2026, 10, 3 + i)),
  amount: 1200 + ((i * 3719) % 18400),
}));

const moneyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
export const money = (value: number) => moneyFormat.format(value);

export const budget = [
  {
    team: "Engineering",
    rows: [
      { item: "Cloud hosting", planned: 84000, actual: 91200 },
      { item: "Software licences", planned: 36000, actual: 33450 },
      { item: "Contractors", planned: 52000, actual: 48900 },
    ],
  },
  {
    team: "Operations",
    rows: [
      { item: "Office rent", planned: 61000, actual: 61000 },
      { item: "Travel", planned: 18000, actual: 22700 },
    ],
  },
];

export const orders = [
  {
    id: "SO-8812",
    customer: "Helix Biotech",
    placed: new Date(Date.UTC(2026, 11, 2)),
    lines: [
      { product: "Lab freezer, 400 L", quantity: 2, price: 4150 },
      { product: "Sample rack, steel", quantity: 24, price: 38 },
    ],
  },
  {
    id: "SO-8809",
    customer: "Sagara Foods",
    placed: new Date(Date.UTC(2026, 10, 29)),
    lines: [{ product: "Label printer", quantity: 5, price: 620 }],
  },
  {
    id: "SO-8797",
    customer: "Kappa Retail",
    placed: new Date(Date.UTC(2026, 10, 24)),
    lines: [
      { product: "Barcode scanner", quantity: 40, price: 145 },
      { product: "Charging dock", quantity: 10, price: 89 },
      { product: "Spare battery", quantity: 40, price: 22 },
    ],
  },
];
