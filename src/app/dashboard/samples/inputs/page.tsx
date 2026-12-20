import type { Metadata } from "next";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, FormField, Input, InputGroup, InputGroupText, Kbd, PasswordInput } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import { Example } from "../Example";
import { ActiveFilters, Amounts, Choices, OneTimeCode } from "./InputDemos";

export const metadata: Metadata = { title: "Inputs" };

const stack = "max-w-md space-y-4";

export default async function InputsPage() {
  await requirePageAccess("/dashboard/samples/inputs");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Inputs"
        description="Fields beyond the basic ones. Text, dates, choices and files are on the Forms page."
      />
      <div className="grid gap-8 lg:grid-cols-2">
        <Example title="Field with text, icon or button" uses="InputGroup" className={stack}>
          <InputGroup>
            <InputGroupText><Search aria-hidden="true" /></InputGroupText>
            <Input type="search" aria-label="Search customers" placeholder="Search customers" />
            <InputGroupText className="bg-transparent! border-0!"><Kbd>/</Kbd></InputGroupText>
          </InputGroup>
          <FormField id="site" label="Website">
            <InputGroup>
              <InputGroupText>https://</InputGroupText>
              <Input id="site" placeholder="company.com" />
            </InputGroup>
          </FormField>
          <FormField id="weight" label="Weight">
            <InputGroup>
              <Input id="weight" inputMode="decimal" defaultValue="12.5" className="text-right tabular-nums" />
              <InputGroupText>kg</InputGroupText>
            </InputGroup>
          </FormField>
          <FormField id="voucher" label="Voucher" error="This voucher has expired.">
            <InputGroup>
              <Input id="voucher" defaultValue="SPRING26" aria-invalid />
              <Button variant="secondary">Apply</Button>
            </InputGroup>
          </FormField>
        </Example>
        <Example title="Search in a list" uses="Combobox, MultiCombobox" className={stack}>
          <Choices />
        </Example>
        <Example title="Amounts" uses="NumberInput, Slider" className={stack}>
          <Amounts />
        </Example>
        <Example title="Passwords and codes" uses="PasswordInput, CodeInput" className={stack}>
          <FormField id="sample-password" label="New password" hint="At least 8 characters">
            <PasswordInput id="sample-password" autoComplete="new-password" />
          </FormField>
          <OneTimeCode />
        </Example>
        <Example title="Chosen values" uses="Chip" className="space-y-2">
          <ActiveFilters />
        </Example>
        <Example title="Not editable" uses="disabled, readOnly" className={stack}>
          <FormField id="customer-id" label="Customer number" hint="Can be selected and copied">
            <Input id="customer-id" readOnly defaultValue="C-20418" className="bg-muted" />
          </FormField>
          <FormField id="plan" label="Plan" hint="Only an administrator can change this">
            <Input id="plan" disabled defaultValue="Business" />
          </FormField>
        </Example>
      </div>
    </div>
  );
}
