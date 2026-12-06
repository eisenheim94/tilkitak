"use client";

import { useRef, useState } from "react";
import { usePlayback } from "@/components/playback/playback-provider";
import { cn } from "@/lib/utils";
import { NowPlayingAnnouncer, PlayerView } from "./player-view";
import { ShelfView } from "./shelf-view";

/**
 * The hero: the shelf and the player in one place. Both views are always mounted and stacked
 * in one grid cell; the inactive one is faded out and made inert, never display: none or
 * visibility: hidden, because a Spotify embed that is hidden that way never becomes ready.
 * Once its fade-out has ended, the inactive player view is also clipped to no height so it does
 * not stretch the stage on narrow screens, where the player view is taller than the shelf.
 * The transition between the views is a plain cross-fade here.
 */
export function HeroStage() {
  const { state, back } = usePlayback();
  const inPlayer = state.view === "player";

  // The player view collapses only after its fade has ended; opening it un-collapses it in the
  // same render, so it never starts a fade-in clipped.
  const [collapsed, setCollapsed] = useState(true);
  if (inPlayer && collapsed) setCollapsed(false);

  // Handed to the shelf to player flight: the chosen record's slide and the platter.
  const activeSlideRef = useRef<HTMLElement | null>(null);
  const discRef = useRef<HTMLDivElement | null>(null);

  return (
    <section
      id="stage"
      data-view={state.view}
      data-status={state.status}
      aria-label="Нові релізи"
      onKeyDown={(e) => {
        if (e.key === "Escape" && inPlayer) back();
      }}
      className="relative grid min-h-[calc(100dvh-68px)] overflow-x-clip *:col-start-1 *:row-start-1"
    >
      <div
        inert={inPlayer}
        className={cn(
          "transition-opacity duration-250 ease-(--ease-out)",
          inPlayer && "pointer-events-none opacity-0",
        )}
      >
        <ShelfView activeSlideRef={activeSlideRef} />
      </div>
      <div
        inert={!inPlayer}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === "opacity" && !inPlayer) {
            setCollapsed(true);
          }
        }}
        className={cn(
          "transition-opacity duration-250 ease-(--ease-out)",
          !inPlayer && "pointer-events-none opacity-0",
          collapsed && !inPlayer && "max-h-0 overflow-hidden",
        )}
      >
        <PlayerView discRef={discRef} />
      </div>
      <NowPlayingAnnouncer />
    </section>
  );
}
