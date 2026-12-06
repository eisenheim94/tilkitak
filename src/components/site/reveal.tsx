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

// One observer for every Reveal on the page. Created on first use, in the browser only.
let sharedObserver: IntersectionObserver | null = null;

function observer(): IntersectionObserver {
  sharedObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.reveal = "shown" satisfies RevealState;
        sharedObserver?.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  return sharedObserver;
}

/**
 * Fades its children in (opacity 0 to 1, 16 px up to rest, 500 ms) the first time they
 * enter the viewport. The server renders them visible: only after hydration, and only for
 * blocks that start below the fold, does the effect mark them hidden and watch them, so
 * nothing stays invisible without JavaScript. Under reduced motion the 16 px offset is
 * dropped and only the fade remains.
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
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as React.CSSProperties) : undefined}
      className={cn(
        "data-[reveal=hidden]:translate-y-4 data-[reveal=hidden]:opacity-0 motion-reduce:data-[reveal=hidden]:translate-y-0",
        "data-[reveal=shown]:transition-[opacity,translate] data-[reveal=shown]:duration-500 data-[reveal=shown]:ease-(--ease-out) data-[reveal=shown]:delay-(--reveal-delay,0ms)",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
