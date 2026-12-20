"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

interface CarouselProps {
  /** What the slides show, for screen readers. */
  label: string;
  /** One element per slide. */
  children: ReactNode;
  /** Width of a slide. "sm:basis-1/2 lg:basis-1/3" shows several at once. */
  slideClassName?: string;
}

/**
 * Slides people swipe or step through. It never moves by itself. Use it for
 * pictures or optional reading; what everyone must see belongs on the page.
 */
export function Carousel({ label, children, slideClassName }: CarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const [view, setView] = useState({ index: 0, stops: Children.count(children) });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const read = () => {
      const size = el.scrollWidth / el.children.length;
      setView({
        index: Math.round(el.scrollLeft / size),
        stops: Math.round((el.scrollWidth - el.clientWidth) / size) + 1,
      });
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", read);
      observer.disconnect();
    };
  }, [children]);

  function goTo(index: number) {
    const el = track.current;
    el?.scrollTo({ left: (el.scrollWidth / el.children.length) * index });
  }

  return (
    <section aria-roledescription="carousel" aria-label={label} className="min-w-0 space-y-2">
      <ul
        ref={track}
        tabIndex={0}
        className="-mx-1 flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:scroll-smooth"
      >
        {Children.map(children, (slide) => (
          <li className={cn("min-w-0 shrink-0 basis-full snap-start px-1", slideClassName)}>{slide}</li>
        ))}
      </ul>
      {view.stops > 1 && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex">
            {Array.from({ length: view.stops }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Go to slide ${index + 1}`}
                aria-current={index === view.index || undefined}
                onClick={() => goTo(index)}
                className="group flex size-6 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10"
              >
                <span className="size-2 rounded-full bg-input group-hover:bg-muted-foreground group-aria-current:bg-primary" />
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            <Button variant="outline" size="icon" aria-label="Previous slide" disabled={view.index === 0} onClick={() => goTo(view.index - 1)}>
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="icon" aria-label="Next slide" disabled={view.index >= view.stops - 1} onClick={() => goTo(view.index + 1)}>
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
