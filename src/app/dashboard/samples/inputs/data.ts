import type { ComboboxOption } from "@/components/ui";

const names = [
  "Australia", "Brazil", "Canada", "Denmark", "Egypt", "France", "Germany", "India", "Indonesia",
  "Italy", "Japan", "Kenya", "Malaysia", "Mexico", "Netherlands", "New Zealand", "Norway",
  "Philippines", "Singapore", "South Africa", "South Korea", "Spain", "Sweden", "Thailand",
  "United Kingdom", "United States", "Vietnam",
];

export const countries: ComboboxOption[] = names.map((name) => ({ value: name, label: name }));

export const skills: ComboboxOption[] = [
  "Accounting", "Customer service", "Data analysis", "Logistics", "Negotiation", "Project management", "Quality control",
].map((name) => ({ value: name, label: name }));
