"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** "On this page" links that follow the reader. Each `id` belongs to a section on the page. */
export function SectionNav({ items }: { items: { id: string; label: string }[] }) {
  const [current, setCurrent] = useState(items[0]?.id);

  useEffect(() => {
    // A section is current once it reaches the top fifth of the screen.
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting);
        if (entry) setCurrent(entry.target.id);
      },
      { rootMargin: "-10% 0px -80% 0px" }
    );
    for (const { id } of items) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="On this page">
      <ul className="border-l border-border">
        {items.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={id === current ? "location" : undefined}
              className={cn(
                "-ml-px block border-l-2 border-transparent py-1 pl-3 text-muted-foreground hover:text-foreground pointer-coarse:py-2.5",
                id === current && "border-primary font-medium text-foreground"
              )}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
