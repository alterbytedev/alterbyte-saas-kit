"use client";

import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Avatar, AvatarFallback, Button, Chat, type ChatMessage } from "@/components/ui";
import { cn } from "@/lib/utils";

interface Conversation {
  id: string;
  name: string;
  initials: string;
  company: string;
  unread: number;
  messages: ChatMessage[];
}

type Line = [isMine: boolean, day: string, time: string, text: string];

const talk = (name: string, initials: string, lines: Line[]): ChatMessage[] =>
  lines.map(([isMine, day, time, text], index) => ({
    id: `${initials}${index}`,
    author: isMine ? "You" : name,
    initials: isMine ? "ME" : initials,
    isMine,
    day,
    time,
    text,
  }));

const initial: Conversation[] = [
  {
    id: "amara", name: "Amara Okafor", initials: "AO", company: "Acme Ltd", unread: 2,
    messages: talk("Amara Okafor", "AO", [
      [false, "Yesterday", "15:02", "Hi! Can the pallets for Hull leave a day earlier?"],
      [true, "Yesterday", "15:20", "I will ask the planning. How many are there?"],
      [false, "Yesterday", "15:21", "18, all of them are ready."],
      [true, "Today", "08:45", "It works. They leave on Tuesday at 7:00.\nThe driver calls half an hour before."],
      [false, "Today", "09:10", "Perfect, thank you."],
      [false, "Today", "09:12", "Could you send the papers to the new address? It is in the agreement."],
    ]),
  },
  {
    id: "kenji", name: "Kenji Mori", initials: "KM", company: "Osaka Parts", unread: 0,
    messages: talk("Kenji Mori", "KM", [
      [false, "Monday", "10:30", "The invoice has the wrong VAT number."],
      [true, "Monday", "11:05", "Sorry about that. A new one is on its way."],
    ]),
  },
  { id: "laila", name: "Laila Haddad", initials: "LH", company: "Haddad Foods", unread: 0, messages: talk("Laila Haddad", "LH", [[false, "2 January", "16:48", "Do you also store chilled goods?"]]) },
];

export function Inbox() {
  const [conversations, setConversations] = useState(initial);
  const [openId, setOpenId] = useState("amara");
  /** A phone shows the list or one conversation. */
  const [isReading, setIsReading] = useState(false);
  const current = conversations.find(({ id }) => id === openId)!;

  function open(id: string) {
    setOpenId(id);
    setIsReading(true);
    setConversations((prev) => prev.map((item) => (item.id === id ? { ...item, unread: 0 } : item)));
  }

  function send(text: string) {
    const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    const message: ChatMessage = { id: crypto.randomUUID(), author: "You", initials: "ME", isMine: true, day: "Today", time, text };
    setConversations((prev) => prev.map((item) => (item.id === openId ? { ...item, messages: [...item.messages, message] } : item)));
  }

  return (
    <div className="grid h-[calc(100dvh-10rem)] min-h-96 overflow-hidden rounded-lg border border-border md:grid-cols-[18rem_1fr]">
      <ul aria-label="Conversations" className={cn("divide-y divide-border overflow-y-auto border-border md:border-r", isReading && "max-md:hidden")}>
        {conversations.map(({ id, name, initials, company, unread, messages }) => (
          <li key={id}>
            <button
              type="button"
              aria-current={id === openId || undefined}
              onClick={() => open(id)}
              className={cn("flex w-full cursor-pointer gap-3 px-3 py-3 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", id === openId && "md:bg-primary-soft")}
            >
              <Avatar><AvatarFallback>{initials}</AvatarFallback></Avatar>
              <span className="min-w-0 flex-1">
                <span className="flex justify-between gap-2">
                  <span className={cn("truncate", unread > 0 ? "font-semibold" : "font-medium")}>{name}</span>
                  {unread > 0 && <span className="shrink-0 rounded-full bg-primary px-1.5 text-xs leading-5 font-medium text-primary-foreground tabular-nums">{unread}<span className="sr-only"> new</span></span>}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{company}</span>
                <span className="block truncate text-muted-foreground">{messages.at(-1)?.text}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <section aria-label={current.name} className={cn("flex min-h-0 min-w-0 flex-col", !isReading && "max-md:hidden")}>
        <div className="flex min-h-12 items-center gap-2 border-b border-border px-3">
          <Button variant="ghost" size="icon" aria-label="Back to all conversations" className="md:hidden" onClick={() => setIsReading(false)}><ChevronLeft /></Button>
          <h2 className="font-semibold">{current.name}</h2>
          <p className="truncate text-muted-foreground">{current.company}</p>
        </div>
        <Chat key={openId} label={`Messages with ${current.name}`} messages={current.messages} onSend={send} placeholder={`Write to ${current.name}`} className="flex-1" />
      </section>
    </div>
  );
}
