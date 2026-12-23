"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { DatePicker, DateRangePicker, Form, FormField, Input, SubmitButton, type DayRange } from "@/components/ui";
import { useToday } from "@/hooks/use-today";
import { addDays, weekday } from "@/lib/dates";
import { formatDate } from "@/lib/utils";

const leaveSchema = z.object({
  reason: z.string().trim().min(2, "Say what it is for"),
  // Text of a day. `z.date()` works too: `parseForm` converts it.
  day: z.iso.date("Choose a day"),
});

export function DateForm() {
  const today = useToday();
  return (
    <Form schema={leaveSchema} onSuccess={({ day }) => toast.success(`Asked for ${formatDate(day)}`)} className="space-y-4">
      <FormField name="reason" label="Reason"><Input /></FormField>
      <FormField name="day" label="Day off" hint="Working days, from tomorrow">
        <DatePicker min={today && addDays(today, 1)} isDisabled={(day) => weekday(day) > 4} />
      </FormField>
      <SubmitButton>Ask</SubmitButton>
    </Form>
  );
}

export function RangeDemo() {
  const [range, setRange] = useState<DayRange | null>(null);
  return (
    <div className="space-y-2">
      <DateRangePicker aria-label="Period of the report" value={range} onValueChange={setRange} />
      <p className="text-muted-foreground">{range ? `From ${formatDate(range.from)} to ${formatDate(range.to)}` : "All time"}</p>
    </div>
  );
}

export function HolidayDemo() {
  const today = useToday();
  const [range, setRange] = useState<DayRange | null>(null);
  return <DateRangePicker aria-label="Holiday" placeholder="First to last day" hasPresets={false} min={today} value={range} onValueChange={setRange} />;
}
