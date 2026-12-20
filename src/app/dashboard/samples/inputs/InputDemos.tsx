"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button, Chip, CodeInput, Combobox, FormField, MultiCombobox, NumberInput, Slider } from "@/components/ui";
import { countries, skills } from "./data";

export function Choices() {
  const [country, setCountry] = useState<string | null>("Indonesia");
  const [chosen, setChosen] = useState(["Logistics", "Data analysis"]);
  return (
    <>
      <FormField id="country" label="Country" hint="Type to search">
        <Combobox id="country" options={countries} value={country} onValueChange={setCountry} placeholder="Choose a country" />
      </FormField>
      <FormField id="skills" label="Skills" hint="Choose as many as you need">
        <MultiCombobox id="skills" options={skills} value={chosen} onValueChange={setChosen} placeholder="Add a skill" />
      </FormField>
    </>
  );
}

export function Amounts() {
  const [discount, setDiscount] = useState(15);
  return (
    <>
      <FormField id="seats" label="Seats" hint="1 to 50">
        <NumberInput id="seats" defaultValue={5} min={1} max={50} />
      </FormField>
      <FormField
        id="discount"
        label="Discount"
        labelAction={<output htmlFor="discount" className="tabular-nums">{discount}%</output>}
      >
        <Slider id="discount" max={40} step={5} value={discount} onChange={(event) => setDiscount(Number(event.target.value))} />
      </FormField>
    </>
  );
}

export function OneTimeCode() {
  return (
    <FormField id="code" label="Code from your email" hint="Six digits. You can paste it.">
      <CodeInput id="code" onComplete={(code) => toast.success(`Code ${code} entered`)} />
    </FormField>
  );
}

const allFilters = ["Status: Open", "Region: Asia Pacific", "Owner: Hannah Vogel"];

export function ActiveFilters() {
  const [filters, setFilters] = useState(allFilters);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.map((filter) => (
        <Chip key={filter} label={filter} onRemove={() => setFilters(filters.filter((f) => f !== filter))} />
      ))}
      <Button variant="ghost" size="sm" onClick={() => setFilters(filters.length ? [] : allFilters)}>
        {filters.length ? "Clear all" : "Bring back"}
      </Button>
    </div>
  );
}
