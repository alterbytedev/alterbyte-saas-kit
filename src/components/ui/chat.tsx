"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "./avatar";
import { Button } from "./button";
import { Textarea } from "./textarea";

export interface ChatMessage {
  id: string;
  author: string;
  initials: string;
  text: string;
  /** Already formatted: "09:12". */
  time: string;
  /** Heading above the first message of a day: "Today". */
  day: string;
  isMine: boolean;
}

interface ChatProps {
  /** Who it is with, for screen readers. */
  label: string;
  /** Oldest first. */
  messages: ChatMessage[];
  onSend: (text: string) => void;
  placeholder?: string;
  /** Give it a height. */
  className?: string;
}

/** Messages back and forth, newest at the bottom, with a field to answer. */
export function Chat({ label, messages, onSend, placeholder = "Write a message", className }: ChatProps) {
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [lastId]);

  function send() {
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  }

  function onKeyDown(event: KeyboardEvent) {
    // Enter also ends a word in Japanese and Chinese. Phones have no other key for a new line.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    send();
  }

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-col", className)}>
      <div ref={list} role="log" aria-label={label} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        {messages.map(({ id, author, initials, text: content, time, day, isMine }, index) => {
          const previous = messages[index - 1];
          const isNewDay = day !== previous?.day;
          const isNewAuthor = isNewDay || author !== previous?.author;
          return (
            <div key={id}>
              {isNewDay && <p className="py-3 text-center text-xs text-muted-foreground">{day}</p>}
              <div className={cn("flex items-end gap-2", isNewAuthor ? "mt-3" : "mt-1", isMine && "flex-row-reverse")}>
                {!isMine && <Avatar size="sm" className={cn(!isNewAuthor && "invisible")}><AvatarFallback>{initials}</AvatarFallback></Avatar>}
                <div className={cn("max-w-[80%] rounded-lg px-3 py-2", isMine ? "bg-primary text-primary-foreground" : "bg-accent")}>
                  {isNewAuthor && <p className={cn("text-xs font-medium", isMine && "sr-only")}>{author}</p>}
                  <p className="whitespace-pre-wrap wrap-anywhere">{content}</p>
                  <p className={cn("text-right text-xs", isMine ? "text-primary-foreground/80" : "text-muted-foreground")}>{time}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-end gap-2 border-t border-border p-3">
        <Textarea aria-label={placeholder} placeholder={placeholder} rows={1} value={text} onChange={(event) => setText(event.target.value)} onKeyDown={onKeyDown} className="field-sizing-content max-h-40 min-h-8" />
        <Button size="icon" aria-label="Send" disabled={!text.trim()} onClick={send}><SendHorizontal /></Button>
      </div>
    </div>
  );
}
