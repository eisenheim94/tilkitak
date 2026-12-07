"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

const OUT_MS = 150;
const IN_MS = 250;
// A strong ease-out spends nearly all of a 150 ms dissolve in its first 40 ms, so the blur is
// hardly seen on the way out; the plain ease keeps it on screen. The entry keeps the ease-out.
const OUT_EASING = "ease";
const BLURRED = "blur(6px)";
const CLEAR = "blur(0px)";

type Phase = "idle" | "out" | "in";

function easeOut(): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--ease-out").trim();
  return value || "cubic-bezier(0.23, 1, 0.32, 1)";
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Swaps what the element in `ref` shows through blur: the old value dissolves (150 ms, ease,
 * to transparent and blurred 6 px), then the new one comes out of the blur (250 ms, ease-out).
 * Returns the value to render. Values that arrive while the old one dissolves are never shown:
 * only the last comes in, so a fast swipe does not flicker through every record. A change while
 * the new value comes in dissolves it from where it is. Under reduced motion only the fade
 * remains, like everywhere else on the page.
 */
export function useBlurSwap<T>(value: T, ref: RefObject<HTMLElement | null>): T {
  const [shown, setShown] = useState(value);
  const [entries, setEntries] = useState(0);
  const latest = useRef(value);
  const phase = useRef<Phase>("idle");
  const animation = useRef<Animation | null>(null);

  // A new value: dissolve what is shown, starting from how it looks now.
  useLayoutEffect(() => {
    latest.current = value;
    // The dissolve under way ends with whatever value is latest by then.
    if (phase.current === "out") return;
    if (phase.current === "idle" && Object.is(value, shown)) return;
    const el = ref.current;
    if (!el) return;
    const now = getComputedStyle(el);
    const reduce = reducedMotion();
    const from: Keyframe = reduce
      ? { opacity: now.opacity }
      : { opacity: now.opacity, filter: now.filter === "none" ? CLEAR : now.filter };
    const to: Keyframe = reduce ? { opacity: 0 } : { opacity: 0, filter: BLURRED };
    animation.current?.cancel();
    phase.current = "out";
    const out = el.animate([from, to], { duration: OUT_MS, easing: OUT_EASING, fill: "forwards" });
    animation.current = out;
    out.onfinish = () => {
      setShown(latest.current);
      // Counted, so a return to the value already shown still comes back in.
      setEntries((n) => n + 1);
    };
  }, [value, shown, ref]);

  // The latest value is rendered: bring it out of the blur.
  useLayoutEffect(() => {
    if (entries === 0) return;
    const el = ref.current;
    if (!el) return;
    // A change that landed as the dissolve ended (handled, not yet committed) is still hidden by
    // its held last frame: show that value instead. The update renders again before paint.
    if (!Object.is(latest.current, shown)) {
      setShown(latest.current);
      setEntries((n) => n + 1);
      return;
    }
    const reduce = reducedMotion();
    const from: Keyframe = reduce ? { opacity: 0 } : { opacity: 0, filter: BLURRED };
    const to: Keyframe = reduce ? { opacity: 1 } : { opacity: 1, filter: CLEAR };
    // Drops the dissolve's held last frame; the entry starts from that same look.
    animation.current?.cancel();
    phase.current = "in";
    const entry = el.animate([from, to], { duration: IN_MS, easing: easeOut() });
    animation.current = entry;
    entry.onfinish = () => {
      if (animation.current !== entry) return;
      animation.current = null;
      phase.current = "idle";
    };
  }, [entries, shown, ref]);

  useEffect(() => {
    const running = animation;
    return () => running.current?.cancel();
  }, []);

  return shown;
}
