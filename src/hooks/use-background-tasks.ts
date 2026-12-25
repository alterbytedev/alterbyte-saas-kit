"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { BackgroundTaskRow, FromApi } from "@/lib/types";

type Task = FromApi<BackgroundTaskRow>;

const KEY = ["background-tasks"];
const NEWS_MS = 700;
const isRunning = ({ status }: Task) => status === "running";

/** The longer someone waits, the less a second matters. An hour takes some 300 requests instead of 3600. */
export function getPace(waitedMs: number, fastestMs = 1000): number {
  return Math.min(15_000, Math.max(fastestMs, waitedMs / 20));
}

/** For the bell: ask more often while this person waits for something, also on another page. Null when nothing runs. */
export function getNewsPace(client: QueryClient): number | null {
  const starts = client.getQueryData<Task[]>(KEY)?.filter(isRunning).map(({ createdAt }) => Date.parse(createdAt)) ?? [];
  return starts.length > 0 ? getPace(Date.now() - Math.max(...starts), 5000) : null;
}

/**
 * The own tasks, asked while one is running, every second at first, and not at all when none
 * is. `start` a kind from `src/config/background-tasks.ts`; `change` pauses, resumes or cancels.
 */
export function useBackgroundTasks() {
  const client = useQueryClient();
  const [since, setSince] = useState(() => Date.now());
  const { data: tasks, isPending } = useQuery({
    queryKey: KEY,
    queryFn: () => apiFetch<Task[]>("/api/tasks"),
    refetchInterval: ({ state }) => (state.data?.some(isRunning) ? getPace(Date.now() - since) : false),
    staleTime: 0,
  });

  // The news is in the bell. Fetch it now instead of at the next minute. The server saves
  // the end of a task just before its news, so give it a moment.
  const running = tasks?.filter(isRunning).length ?? 0;
  const before = useRef(0);
  useEffect(() => {
    const isLess = running < before.current;
    before.current = running;
    if (!isLess) return;
    const timer = setTimeout(() => client.invalidateQueries({ queryKey: ["notifications"] }), NEWS_MS);
    return () => clearTimeout(timer);
  }, [running, client]);

  const { mutate, isPending: isBusy } = useMutation({
    mutationFn: ({ path, body }: { path: string; body: object }) => apiFetch(path, { method: "POST", body: JSON.stringify(body) }),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setSince(Date.now());
      return client.invalidateQueries({ queryKey: KEY });
    },
  });

  return {
    tasks: tasks ?? [],
    isLoading: isPending,
    isBusy,
    start: (kind: string, input?: object) => mutate({ path: "/api/tasks", body: { kind, input } }),
    change: (id: string, action: "pause" | "resume" | "cancel") => mutate({ path: `/api/tasks/${id}`, body: { action } }),
  };
}
