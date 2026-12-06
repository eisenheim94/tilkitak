"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type RevealState = "hidden" | "shown";

interface RevealProps {
  as?: keyof React.JSX.IntrinsicElements;
  /** Milliseconds to wait before the fade starts, for staggering siblings. */
  delay?: number;
  className?: string;
  children?: React.ReactNode;
}

function atEndOfDocument(): boolean {
  const root = document.documentElement;
  return window.scrollY + window.innerHeight >= root.scrollHeight - 1;
}

// One observer for every Reveal on the page. Created on first use, in the browser only.
let sharedObserver: IntersectionObserver | null = null;

function observer(): IntersectionObserver {
  sharedObserver ??= new IntersectionObserver((entries, io) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      (entry.target as HTMLElement).dataset.reveal = "shown" satisfies RevealState;
      io.unobserve(entry.target);
    }
    // The page cannot scroll any further: whatever is still hidden was jumped over or sits
    // above the screen, so show it all rather than leave holes.
    if (atEndOfDocument()) {
      for (const el of document.querySelectorAll<HTMLElement>("[data-reveal=hidden]")) {
        el.dataset.reveal = "shown" satisfies RevealState;
        io.unobserve(el);
      }
    }
  });
  return sharedObserver;
}

/**
 * Fades its children in (opacity 0 to 1, 16 px up to rest, 500 ms) the first time they
 * enter the viewport. The server renders them visible: only after hydration, and only for
 * blocks that start below the fold, does the effect mark them hidden and watch them, so
 * nothing stays invisible without JavaScript. Under reduced motion the 16 px offset is
 * dropped and only the fade remains. In print every block is fully visible. Reaching the end
 * of the page reveals whatever is still hidden.
 *
 * The brief allows `animation-timeline: view()`; it is not used because a view timeline is
 * tied to scroll position: it is not a 500 ms fade, it cannot take a delay and it hides the
 * block again when the reader scrolls back up.
 */
export function Reveal({ as = "div", delay = 0, className, children }: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const Tag = as as React.ElementType;

  useEffect(() => {
    const el = ref.current;
    if (!el || el.dataset.reveal === "shown") return;
    // Already on screen (or above it) at mount: leave it visible, no flash.
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.dataset.reveal = "shown" satisfies RevealState;
      return;
    }
    el.dataset.reveal = "hidden" satisfies RevealState;
    const io = observer();
    io.observe(el);
    return () => io.unobserve(el);
  }, []);

  return (
    <Tag
      ref={ref}
      style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}
      className={cn(
        "data-[reveal=hidden]:translate-y-4 data-[reveal=hidden]:opacity-0 motion-reduce:data-[reveal=hidden]:translate-y-0",
        "print:data-[reveal=hidden]:translate-y-0 print:data-[reveal=hidden]:opacity-100",
        "data-[reveal=shown]:transition-[opacity,translate] data-[reveal=shown]:duration-500 data-[reveal=shown]:ease-(--ease-out) data-[reveal=shown]:delay-(--reveal-delay)",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
