"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { Button } from "./button";

/** Shows after a long way down the page, and takes the person back to the top. */
export function BackToTop({ after = 480 }: { after?: number }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > after);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [after]);

  if (!visible) return null;
  return (
    <Button
      type="button"
      size="icon"
      variant="outline"
      aria-label="Back to top"
      className="fixed right-4 bottom-4 z-40 bg-background shadow-md"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <ArrowUp aria-hidden />
    </Button>
  );
}
