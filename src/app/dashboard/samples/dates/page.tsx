import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { FormField, Input } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import { Example } from "../Example";
import { DateForm, HolidayDemo, RangeDemo } from "./DateDemos";

export const metadata: Metadata = { title: "Dates" };

export default async function DatesPage() {
  await requirePageAccess("/dashboard/samples/dates");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader title="Dates" description="Pick a day or a period. The arrow keys, Page Up and Page Down work in every calendar." />
      <div className="grid gap-8 lg:grid-cols-2">
        <Example title="A day in a form" uses="DatePicker" description="With days that cannot be chosen, and an error when it is empty." className="max-w-xs">
          <DateForm />
        </Example>
        <div className="space-y-8">
          <Example title="A period" uses="DateRangePicker" description="Ready-made ones save time in reports." className="max-w-xs">
            <RangeDemo />
          </Example>
          <Example title="A period in the future" uses="hasPresets={false}" className="max-w-xs">
            <HolidayDemo />
          </Example>
          <Example title="A date far away" uses={'Input type="date"'} description="People type a birthday faster than they find it." className="max-w-xs">
            <FormField id="birthday" label="Date of birth"><Input id="birthday" type="date" autoComplete="bday" /></FormField>
          </Example>
        </div>
      </div>
    </div>
  );
}
