"use client";

import { useState } from "react";
import { Bold, ChevronDown, Copy, Italic, LayoutGrid, List, RefreshCw, Send, Trash2, Underline } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  ButtonGroup,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  SegmentedControl,
} from "@/components/ui";

export function LoadingButtons() {
  const [busy, setBusy] = useState<string>();

  /** Stand-in for a request. */
  async function work(name: string) {
    setBusy(name);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setBusy(undefined);
  }

  return (
    <>
      <Button loading={busy === "save"} onClick={() => work("save")}>
        {busy === "save" ? "Saving…" : "Save"}
      </Button>
      <Button variant="outline" loading={busy === "send"} onClick={() => work("send")}>
        <Send />
        Send
      </Button>
      <Button variant="outline" size="icon" aria-label="Refresh" loading={busy === "refresh"} onClick={() => work("refresh")}>
        <RefreshCw />
      </Button>
    </>
  );
}

export function GroupedButtons() {
  return (
    <>
      <ButtonGroup label="Period">
        <Button variant="outline">Previous</Button>
        <Button variant="outline">Today</Button>
        <Button variant="outline">Next</Button>
      </ButtonGroup>
      <ButtonGroup label="Publish">
        <Button onClick={() => toast.success("Published")}>Publish</Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button size="icon" aria-label="More ways to publish" className="border-l-primary-foreground/30" />}
          >
            <ChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem onClick={() => toast.success("Planned for tomorrow")}>Publish tomorrow</DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast.success("Draft saved")}>Save as draft</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>
          Actions
          <ChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-44">
          <DropdownMenuItem onClick={() => toast.success("Copied")}><Copy />Copy</DropdownMenuItem>
          <DropdownMenuItem onClick={() => toast.success("Sent")}><Send />Send</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => toast.success("Deleted")}><Trash2 />Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

const formats = [
  { key: "bold", label: "Bold", icon: Bold },
  { key: "italic", label: "Italic", icon: Italic },
  { key: "underline", label: "Underline", icon: Underline },
];

export function Toggles() {
  const [on, setOn] = useState(["bold"]);
  const [period, setPeriod] = useState("week");
  const [view, setView] = useState("list");

  return (
    <>
      <ButtonGroup label="Text style">
        {formats.map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            variant="outline"
            size="icon"
            aria-label={label}
            aria-pressed={on.includes(key)}
            onClick={() => setOn(on.includes(key) ? on.filter((k) => k !== key) : [...on, key])}
          >
            <Icon />
          </Button>
        ))}
      </ButtonGroup>
      <SegmentedControl
        label="Period"
        value={period}
        onValueChange={setPeriod}
        options={[
          { value: "day", label: "Day" },
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
        ]}
      />
      <SegmentedControl
        label="View"
        value={view}
        onValueChange={setView}
        options={[
          { value: "list", label: <><List aria-hidden="true" /><span className="sr-only">List</span></> },
          { value: "grid", label: <><LayoutGrid aria-hidden="true" /><span className="sr-only">Grid</span></> },
        ]}
      />
    </>
  );
}
