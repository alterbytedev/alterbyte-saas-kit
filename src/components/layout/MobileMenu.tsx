"use client";

import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

interface MobileMenuProps {
  title: string;
  side?: "left" | "right";
  children: ReactNode;
}

/**
 * Hamburger button with a slide-in panel, for screens below `md`. The panel
 * closes as soon as a link is tapped, so the loading bar is in plain view.
 */
export function MobileMenu({ title, side = "left", children }: MobileMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Menu />
      </Button>
      <Modal open={open} onOpenChange={setOpen} title={title} side={side}>
        <div
          className="flex flex-1 flex-col"
          onClick={(event) => {
            if ((event.target as Element).closest("a")) setOpen(false);
          }}
        >
          {children}
        </div>
      </Modal>
    </div>
  );
}
