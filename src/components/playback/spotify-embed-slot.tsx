"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useEmbedHostRegistration } from "./playback-provider";

/**
 * The Spotify API replaces the element it is given with an iframe, so the host
 * is created by hand inside a React-owned wrapper and React never renders into it.
 */
export function SpotifyEmbedSlot({ className }: { className?: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const register = useEmbedHostRegistration();

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const host = document.createElement("div");
    wrapper.appendChild(host);
    register(host);
    return () => {
      register(null);
      wrapper.replaceChildren();
    };
  }, [register]);

  return <div ref={wrapperRef} className={cn("h-[352px] min-w-[280px]", className)} />;
}
