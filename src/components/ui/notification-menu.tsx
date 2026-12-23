"use client";

import { useState } from "react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Link } from "./link";
import { usePopupContainer } from "./popup-container";

export interface Notification {
  id: string;
  title: string;
  text?: string;
  /** Already formatted: "10 minutes ago". */
  time: string;
  isRead: boolean;
  /** The page it is about. */
  href?: string;
}

interface NotificationMenuProps {
  notifications: Notification[];
  /** Someone opened it, or marked all. Save it for the person, so another device knows too. */
  onRead: (ids: string[]) => void;
}

/** Bell with what happened while someone was away. Only for things they have to know or do. */
export function NotificationMenu({ notifications, onRead }: NotificationMenuProps) {
  const [open, setOpen] = useState(false);
  const container = usePopupContainer();
  const unread = notifications.filter(({ isRead }) => !isRead).map(({ id }) => id);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger
        render={
          <Button variant="ghost" size="icon" className="relative" aria-label={unread.length > 0 ? `Notifications, ${unread.length} new` : "Notifications"}>
            <Bell />
            {unread.length > 0 && (
              <span aria-hidden="true" className="absolute top-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[0.625rem] font-semibold text-background tabular-nums">
                {unread.length > 9 ? "9+" : unread.length}
              </span>
            )}
          </Button>
        }
      />
      <PopoverPrimitive.Portal container={container}>
        <PopoverPrimitive.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-50">
          <PopoverPrimitive.Popup className="flex max-h-[min(28rem,var(--available-height))] w-88 max-w-(--available-width) flex-col rounded-lg border border-border bg-popover text-sm text-popover-foreground shadow-md outline-none">
            <div className="flex min-h-11 items-center justify-between gap-2 border-b border-border px-3">
              <PopoverPrimitive.Title className="font-semibold">Notifications</PopoverPrimitive.Title>
              {unread.length > 0 && <Button variant="link" size="sm" className="px-0" onClick={() => onRead(unread)}>Mark all as read</Button>}
            </div>
            <ul className="divide-y divide-border overflow-y-auto overscroll-contain">
              {notifications.map(({ id, title, text, time, isRead, href }) => {
                const content = (
                  <>
                    <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", isRead ? "bg-transparent" : "bg-primary")} />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block wrap-anywhere", !isRead && "font-medium")}>
                        {!isRead && <span className="sr-only">New: </span>}
                        {title}
                      </span>
                      {text && <span className="line-clamp-2 text-muted-foreground">{text}</span>}
                      <span className="block text-xs text-muted-foreground">{time}</span>
                    </span>
                  </>
                );
                const className = "flex w-full cursor-pointer gap-2.5 px-3 py-2.5 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";
                const read = () => !isRead && onRead([id]);
                return (
                  <li key={id}>
                    {href ? (
                      <Link href={href} className={className} onClick={() => { read(); setOpen(false); }}>{content}</Link>
                    ) : (
                      <button type="button" className={className} onClick={read}>{content}</button>
                    )}
                  </li>
                );
              })}
              {notifications.length === 0 && <li className="px-3 py-8 text-center text-muted-foreground">Nothing new.</li>}
            </ul>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
