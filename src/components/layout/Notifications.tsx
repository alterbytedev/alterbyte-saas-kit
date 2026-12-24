"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NotificationMenu } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { hasRunningTasks } from "@/hooks/use-background-tasks";
import { apiFetch } from "@/lib/api";
import { markNotificationsRead } from "@/lib/server/notification-actions";
import type { FromApi, NotificationRow } from "@/lib/types";
import { formatAgo } from "@/lib/utils";

type Row = FromApi<NotificationRow>;

const EVERY_MS = 60_000;
/** While a background task of this person is running. */
const WAITING_MS = 5_000;

export interface NotificationsProps {
  userId: string;
  /** From the server, so the number is there at once. */
  initial: Row[];
}

/** The bell of the dashboard. `notify` on the server puts something in it. */
export function Notifications({ userId, initial }: NotificationsProps) {
  const queryClient = useQueryClient();
  const { run } = useServerAction();
  // With the person in it: the next one to sign in on this browser starts empty.
  const queryKey = ["notifications", userId];
  const { data } = useQuery({
    queryKey,
    queryFn: () => apiFetch<Row[]>("/api/notifications"),
    initialData: initial,
    // Not while the page is in the background. It asks when someone comes back.
    refetchInterval: () => (hasRunningTasks(queryClient) ? WAITING_MS : EVERY_MS),
    staleTime: EVERY_MS,
  });

  function read(ids: string[]) {
    queryClient.setQueryData<Row[]>(queryKey, (rows) => rows?.map((row) => (ids.includes(row.id) ? { ...row, isRead: true } : row)));
    run(async () => {
      try {
        return await markNotificationsRead(ids);
      } finally {
        // What the server has is right, also when it did not work.
        void queryClient.invalidateQueries({ queryKey });
      }
    });
  }

  return (
    <NotificationMenu
      notifications={data.map(({ id, title, text, href, isRead, createdAt }) => ({
        id,
        title,
        text: text ?? undefined,
        href: href ?? undefined,
        isRead,
        time: formatAgo(createdAt),
      }))}
      onRead={read}
    />
  );
}
