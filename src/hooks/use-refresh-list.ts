"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

/**
 * After a server action changed rows that a `ServerTable` shows: reads the list
 * again, and the parts of the page that the server made. Waits for the list, so
 * a button can stay busy until the change is on the screen.
 */
export function useRefreshList(resource: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  return async () => {
    router.refresh();
    await queryClient.invalidateQueries({ queryKey: [resource] });
  };
}
