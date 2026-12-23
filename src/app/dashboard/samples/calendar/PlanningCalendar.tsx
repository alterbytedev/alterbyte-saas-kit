"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  Button,
  DatePicker,
  DescriptionList,
  Form,
  FormField,
  Input,
  Modal,
  ModalActions,
  MonthCalendar,
  NativeSelect,
  NativeSelectOption,
  SidePanel,
  Skeleton,
  SubmitButton,
  type CalendarEvent,
} from "@/components/ui";
import { useToday } from "@/hooks/use-today";
import { addDays, formatLongDay, startOfMonth, type Day } from "@/lib/dates";

const kinds = { meeting: "Meeting", delivery: "Delivery", absence: "Absence", deadline: "Deadline" } as const;
const toneOf = { meeting: "primary", delivery: "success", absence: "neutral", deadline: "destructive" } as const;
type Kind = keyof typeof kinds;
type Appointment = CalendarEvent & { kind: Kind };

const schema = z
  .object({
    title: z.string().trim().min(2, "Enter a title"),
    kind: z.enum(["meeting", "delivery", "absence", "deadline"]),
    start: z.iso.date("Choose a day"),
    end: z.iso.date().optional(),
    time: z.string().optional(),
  })
  .refine(({ start, end }) => !end || end >= start, { path: ["end"], message: "The last day is before the first" });

/** Around today, so the sample is never empty. */
function getSamples(today: Day): Appointment[] {
  const first = startOfMonth(today);
  const list: [Kind, string, number, number?, string?][] = [
    ["meeting", "Planning for the month", 1, undefined, "09:30"],
    ["delivery", "Pallets from Gdansk", 5, undefined, "07:00"],
    ["absence", "Kenji on holiday", 8, 11],
    ["meeting", "Call with Northwind", 9, undefined, "14:00"],
    ["deadline", "Send the VAT return", 14],
    ["meeting", "Interview", 14, undefined, "11:00"],
    ["delivery", "Shrink wrap", 14, undefined, "08:15"],
    ["meeting", "Safety round", 14, undefined, "15:30"],
    ["absence", "Office closed", 23, 24],
  ];
  return list.map(([kind, title, start, end, time], index) => ({
    id: String(index),
    kind,
    title,
    time,
    start: addDays(first, start),
    end: end === undefined ? undefined : addDays(first, end),
    tone: toneOf[kind],
  }));
}

export function PlanningCalendar() {
  const today = useToday();
  return today ? <Planning today={today} /> : <Skeleton className="h-128" />;
}

function Planning({ today }: { today: Day }) {
  const [events, setEvents] = useState(() => getSamples(today));
  const [opened, setOpened] = useState<Appointment>();
  const [adding, setAdding] = useState<Day>();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Calendar"
        description="Select a day to add something, or an entry to see it."
        actions={<Button onClick={() => setAdding(today)}><Plus /> Add</Button>}
      />
      <MonthCalendar events={events} onSelectDay={setAdding} onSelectEvent={(event) => setOpened(events.find(({ id }) => id === event.id))} />

      <Modal open={opened !== undefined} onOpenChange={() => setOpened(undefined)} title={opened?.title ?? ""}>
        {opened && (
          <>
            <DescriptionList
              items={[
                { label: "Kind", value: kinds[opened.kind] },
                { label: opened.end ? "First day" : "Day", value: formatLongDay(opened.start) },
                ...(opened.end ? [{ label: "Last day", value: formatLongDay(opened.end) }] : []),
                ...(opened.time ? [{ label: "Time", value: opened.time }] : []),
              ]}
            />
            <ModalActions>
              <Button
                variant="destructive"
                onClick={() => {
                  setEvents((prev) => prev.filter(({ id }) => id !== opened.id));
                  setOpened(undefined);
                  toast.success("Removed");
                }}
              >
                Remove
              </Button>
            </ModalActions>
          </>
        )}
      </Modal>

      <SidePanel open={adding !== undefined} onOpenChange={() => setAdding(undefined)} title="Add to the calendar">
        <Form
          key={adding}
          schema={schema}
          onSuccess={({ kind, ...values }) => {
            setEvents((prev) => [...prev, { ...values, kind, id: crypto.randomUUID(), tone: toneOf[kind] }]);
            setAdding(undefined);
            toast.success("Added");
          }}
          className="space-y-4"
        >
          <FormField name="title" label="Title"><Input /></FormField>
          <FormField name="kind" label="Kind">
            <NativeSelect className="w-full">
              {Object.entries(kinds).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
            </NativeSelect>
          </FormField>
          <FormField name="start" label="Day"><DatePicker defaultValue={adding} /></FormField>
          <FormField name="end" label="Last day" hint="Only when it takes longer than a day"><DatePicker /></FormField>
          <FormField name="time" label="Time" hint="Optional"><Input type="time" /></FormField>
          <ModalActions>
            <Button variant="outline" onClick={() => setAdding(undefined)}>Cancel</Button>
            <SubmitButton>Add</SubmitButton>
          </ModalActions>
        </Form>
      </SidePanel>
    </div>
  );
}
