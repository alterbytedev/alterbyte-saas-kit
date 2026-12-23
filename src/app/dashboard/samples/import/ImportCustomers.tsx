"use client";

import { CsvImport } from "@/components/ui";
import { importCustomers } from "./actions";
import { customerSchema } from "./schema";

export function ImportCustomers() {
  return (
    <CsvImport
      id="customers-file"
      schema={customerSchema}
      fields={[
        { key: "name", label: "Name", example: "Northwind Logistics", aliases: ["Company", "Customer"] },
        { key: "email", label: "Email", example: "office@northwind.example", aliases: ["E-mail address", "Mail"] },
        { key: "city", label: "City", example: "Rotterdam", aliases: ["Town", "Place"] },
        { key: "creditLimit", label: "Credit limit", example: "5000" },
      ]}
      exampleName="customers-example.csv"
      onImport={importCustomers}
    />
  );
}
