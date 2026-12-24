"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Search } from "lucide-react";
import { Button, CommandPalette, Kbd, LoadingBar, type CommandItem } from "@/components/ui";
import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { dashboardNav, getVisibleNav } from "@/config/nav";
import { useSignOut } from "@/hooks/use-sign-out";
import type { Permission } from "@/lib/rbac";
import { getPageName } from "@/lib/tenant-words";

const never = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

/** Opens any page of the menu by name, with Ctrl+K or ⌘K. New pages in `config/nav.ts` are in it by themselves. */
export function QuickSearch({ userPermissions }: { userPermissions: readonly Permission[] }) {
  const words = useTenantWords();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const { signOut } = useSignOut();
  const mac = useSyncExternalStore(never, isMac, () => false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      // In an editor these keys make a link.
      if (event.defaultPrevented) return;
      event.preventDefault();
      // Not on top of a form or question that is open.
      if (!document.querySelector("dialog[open]")) setOpen(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const items: CommandItem[] = [
    ...getVisibleNav(dashboardNav, userPermissions).flatMap(({ label: group = "Pages", items: pages }) =>
      pages.map(({ href, icon, ...page }) => ({
        id: href.replaceAll("/", "-"),
        label: getPageName(page, words),
        icon,
        group,
        onSelect: () => startTransition(() => router.push(href)),
      }))
    ),
    { id: "sign-out", label: "Sign out", icon: LogOut, group: "Account", keywords: "log out leave", onSelect: signOut },
  ];

  return (
    <>
      {pending && <LoadingBar />}
      <Button variant="ghost" aria-label="Search pages" aria-keyshortcuts="Control+K Meta+K" className="text-muted-foreground max-lg:w-8 max-lg:px-0 pointer-coarse:max-lg:w-10" onClick={() => setOpen(true)}>
        <Search />
        <span className="max-lg:hidden">Search</span>
        <span className="max-lg:hidden"><Kbd>{mac ? "⌘K" : "Ctrl K"}</Kbd></span>
      </Button>
      <CommandPalette open={open} onOpenChange={setOpen} title="Go to" placeholder="Search pages" items={items} />
    </>
  );
}
