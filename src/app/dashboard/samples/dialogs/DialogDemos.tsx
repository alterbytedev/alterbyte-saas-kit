"use client";

import { useState } from "react";
import { Copy, Download, Mail, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import {
  Button,
  Choice,
  Combobox,
  ConfirmDialog,
  DescriptionList,
  Form,
  FormField,
  Input,
  ListGroup,
  ListGroupItem,
  Modal,
  ModalActions,
  Popover,
  PopoverClose,
  SidePanel,
  SubmitButton,
  Textarea,
} from "@/components/ui";
import { countries } from "../inputs/data";

const announcementSchema = z.object({
  title: z.string().trim().min(1, "Enter a title"),
  text: z.string().trim().min(1, "Write the announcement"),
});
const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  country: z.string().min(1, "Choose a country"),
});
const renameSchema = z.object({ name: z.string().trim().min(1, "Enter a name") });

/** Which dialog is open, with a handler that closes it. */
function useDialog<T extends string>() {
  const [open, setOpen] = useState<T>();
  return {
    show: setOpen,
    close: () => setOpen(undefined),
    props: (name: T) => ({
      open: open === name,
      onOpenChange: (isOpen: boolean) => setOpen(isOpen ? name : undefined),
    }),
  };
}

const terms = [
  ["Access", "Each person signs in with their own account. Accounts are not shared, also not for a short time."],
  ["Data", "Customer data stays in the app. Exports are deleted from your device once the work is done."],
  ["Devices", "Devices lock by themselves after five minutes and have the latest updates installed."],
  ["Reporting", "Report a lost device or a strange message to the service desk on the same day."],
  ["Leaving", "Access ends on the last working day. Open work is handed over to the team lead before then."],
];

export function CentredDialogs() {
  const dialog = useDialog<"sm" | "default" | "lg" | "xl">();
  return (
    <>
      <Button variant="outline" onClick={() => dialog.show("sm")}>Small</Button>
      <Button variant="outline" onClick={() => dialog.show("default")}>Default</Button>
      <Button variant="outline" onClick={() => dialog.show("lg")}>Large, scrolling</Button>
      <Button variant="outline" onClick={() => dialog.show("xl")}>Extra large</Button>

      <Modal {...dialog.props("sm")} size="sm" title="Link copied" description="Anyone in your company can open it.">
        <ModalActions><Button onClick={dialog.close}>Done</Button></ModalActions>
      </Modal>
      <Modal {...dialog.props("default")} title="Keep me signed in" description="You stay signed in on this device for 30 days.">
        <ModalActions>
          <Button variant="outline" onClick={dialog.close}>Not now</Button>
          <Button onClick={dialog.close}>Stay signed in</Button>
        </ModalActions>
      </Modal>
      <Modal
        {...dialog.props("lg")}
        size="lg"
        title="Terms of use"
        footer={
          <>
            <Button variant="outline" onClick={dialog.close}>Decline</Button>
            <Button onClick={dialog.close}>Accept</Button>
          </>
        }
      >
        {[...terms, ...terms.map(([title, text]) => [`${title} for guests`, text])].map(([title, text]) => (
          <section key={title}>
            <h3 className="font-semibold">{title}</h3>
            <p className="text-muted-foreground">{text}</p>
          </section>
        ))}
      </Modal>
      <Modal
        {...dialog.props("xl")}
        size="xl"
        title="Compare versions"
        footer={<Button onClick={dialog.close}>Close comparison</Button>}
      >
        <div className="grid gap-6 md:grid-cols-2">
          {[["Version 4, live", "30 days", "12"], ["Version 5, draft", "14 days", "15"]].map(([title, days, lines]) => (
            <section key={title} className="space-y-2">
              <h3 className="font-semibold">{title}</h3>
              <DescriptionList items={[{ label: "Payment terms", value: days }, { label: "Line items", value: lines }, { label: "Currency", value: "USD" }]} />
            </section>
          ))}
        </div>
      </Modal>
    </>
  );
}

export function FullScreenDialog() {
  const dialog = useDialog<"full">();
  return (
    <>
      <Button variant="outline" onClick={() => dialog.show("full")}>Write an announcement</Button>
      <Modal
        {...dialog.props("full")}
        side="full"
        title="New announcement"
        footer={
          <>
            <Button variant="outline" onClick={dialog.close}>Save draft</Button>
            <Button type="submit" form="announcement">Publish</Button>
          </>
        }
      >
        <Form
          id="announcement"
          key={String(dialog.props("full").open)}
          schema={announcementSchema}
          className="mx-auto w-full max-w-2xl space-y-4"
          onSuccess={() => {
            dialog.close();
            toast.success("Announcement published");
          }}
        >
          <FormField name="title" label="Title"><Input /></FormField>
          <FormField name="text" label="Text"><Textarea className="min-h-64" /></FormField>
        </Form>
      </Modal>
    </>
  );
}

export function EdgePanels() {
  const dialog = useDialog<"right" | "left" | "top" | "bottom">();
  const [country, setCountry] = useState<string | null>(null);

  function save() {
    dialog.close();
    toast.success("Contact added");
  }

  return (
    <>
      <Button variant="outline" onClick={() => dialog.show("right")}>Right</Button>
      <Button variant="outline" onClick={() => dialog.show("left")}>Left</Button>
      <Button variant="outline" onClick={() => dialog.show("top")}>Top</Button>
      <Button variant="outline" onClick={() => dialog.show("bottom")}>Bottom</Button>

      <SidePanel {...dialog.props("right")} title="Add contact" description="The page behind stays in place, so nothing is lost.">
        <Form key={String(dialog.props("right").open)} schema={contactSchema} className="space-y-4" onSuccess={save}>
          <FormField name="name" label="Name"><Input /></FormField>
          <FormField name="country" label="Country">
            <Combobox options={countries} value={country} onValueChange={setCountry} placeholder="Search countries" />
          </FormField>
          <ModalActions>
            <Button variant="outline" onClick={dialog.close}>Cancel</Button>
            <SubmitButton>Add contact</SubmitButton>
          </ModalActions>
        </Form>
      </SidePanel>
      <SidePanel {...dialog.props("left")} side="left" title="Help topics">
        <ListGroup>
          {["Getting started", "Invoices", "Users and roles"].map((topic) => (
            <ListGroupItem key={topic} title={topic} onClick={dialog.close} />
          ))}
        </ListGroup>
      </SidePanel>
      <Modal {...dialog.props("top")} side="top" title="Search everything">
        <Input aria-label="Search" placeholder="Customer, invoice or ticket" />
      </Modal>
      <Modal {...dialog.props("bottom")} side="bottom" title="Share report">
        <ListGroup>
          <ListGroupItem icon={Copy} title="Copy link" onClick={dialog.close} />
          <ListGroupItem icon={Mail} title="Send by email" onClick={dialog.close} />
          <ListGroupItem icon={Download} title="Download as PDF" onClick={dialog.close} />
        </ListGroup>
      </Modal>
    </>
  );
}

export function QuestionDialogs() {
  const dialog = useDialog<"rename" | "delete">();
  return (
    <>
      <Button variant="outline" onClick={() => dialog.show("rename")}>Short question</Button>
      <Button variant="destructive" onClick={() => dialog.show("delete")}>Confirm a deletion</Button>

      <Modal {...dialog.props("rename")} title="Rename report">
        <Form
          key={String(dialog.props("rename").open)}
          schema={renameSchema}
          className="space-y-4"
          onSuccess={() => {
            dialog.close();
            toast.success("Report renamed");
          }}
        >
          <FormField name="name" label="Name">
            <Input defaultValue="Sales by region" />
          </FormField>
          <ModalActions>
            <Button variant="outline" onClick={dialog.close}>Cancel</Button>
            <SubmitButton>Rename</SubmitButton>
          </ModalActions>
        </Form>
      </Modal>
      <ConfirmDialog
        {...dialog.props("delete")}
        title="Delete report"
        description={'Delete "Sales by region"? This cannot be undone.'}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={async () => {
          await new Promise((resolve) => setTimeout(resolve, 800));
          toast.success("Report deleted");
        }}
      />
    </>
  );
}

export function FilterPopover() {
  return (
    <Popover
      trigger={<Button variant="outline"><SlidersHorizontal />Columns</Button>}
      title="Columns"
      description="Choose what the table shows."
    >
      <div className="space-y-2">
        <Choice type="checkbox" label="Region" defaultChecked />
        <Choice type="checkbox" label="Due date" defaultChecked />
        <Choice type="checkbox" label="Owner" />
      </div>
      <PopoverClose><Button className="w-full" variant="outline">Done</Button></PopoverClose>
    </Popover>
  );
}
