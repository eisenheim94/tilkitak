"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePlayback } from "@/components/playback/playback-provider";
import { cn } from "@/lib/utils";
import { FlyingVinyl } from "./flying-vinyl";
import { measureFlight, type FlightSpec } from "./measure-flight";
import { NowPlayingAnnouncer, PlayerView } from "./player-view";
import { ShelfView } from "./shelf-view";
import "./stage-motion.css";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** The longest the player's layers take to leave (the cross-fade under reduced motion is shorter). */
const LEAVE_MS = 300;
/** Slightly longer than that, so the collapse can never wait for an event that did not come. */
const COLLAPSE_FALLBACK_MS = LEAVE_MS + 150;
/** The way in is over about now (the record lands at 800 ms; a cross-fade takes 200). */
const SETTLE_MS = 840;
const SETTLE_REDUCED_MS = 220;

/**
 * The hero: the shelf and the player in one place. Both views are always mounted and stacked
 * in one grid cell; the inactive one is made inert and its layers are faded out and moved
 * away, never display: none or visibility: hidden, because a Spotify embed that is hidden that
 * way never becomes ready.
 *
 * The change between them is a set of CSS transitions on the layers, driven by data-view (see
 * stage-motion.css), plus one flying copy of the chosen record (see flying-vinyl.tsx). Once
 * the player's layers have left, the inactive player view is also clipped to no height so it
 * does not stretch the stage on narrow screens, where the player view is taller than the shelf.
 * The stage clips what travels out of it.
 */
export function HeroStage() {
  const { state, release, back } = usePlayback();
  const inPlayer = state.view === "player";
  const stageRef = useRef<HTMLElement>(null);

  // The player view collapses only after its layers have left; opening it un-collapses it in
  // the same render, so it never starts its way in clipped.
  const [collapsed, setCollapsed] = useState(true);
  if (inPlayer && collapsed) setCollapsed(false);

  // The chosen record's slide, the platter and the play key, for the flight and for focus.
  const activeSlideRef = useRef<HTMLElement | null>(null);
  const discRef = useRef<HTMLDivElement | null>(null);
  const playKeyRef = useRef<HTMLDivElement | null>(null);

  // The flight: its measured ends, and whether the copy has reached the well.
  const [flight, setFlight] = useState<FlightSpec | null>(null);
  const [landed, setLanded] = useState(false);
  // Going back drops the flight, which unmounts (and so cancels) the copy.
  if (!inPlayer && flight) {
    setFlight(null);
    setLanded(false);
  }
  const land = useCallback(() => setLanded(true), []);
  const finish = useCallback(() => {
    setFlight(null);
    setLanded(false);
  }, []);

  // A change of view. In: measure and start the flight. Back: focus returns to the carousel.
  const lastView = useRef(state.view);
  useLayoutEffect(() => {
    const previous = lastView.current;
    lastView.current = state.view;
    if (previous === state.view) return;

    if (state.view === "player") {
      const stage = stageRef.current;
      const slide = activeSlideRef.current;
      const disc = discRef.current;
      if (!stage || !slide || !disc || !release || window.matchMedia(REDUCED_MOTION).matches) return;
      // The shelf follows a record chosen elsewhere with a delay: fly only from the record's own slide.
      if (!slide.getAttribute("aria-label")?.endsWith(`: ${release.title}`)) return;
      const spec = measureFlight(stage, slide, disc);
      if (spec) setFlight(spec);
      return;
    }

    const active = document.activeElement;
    if (!active || active === document.body || stageRef.current?.contains(active)) {
      activeSlideRef.current?.focus({ preventScroll: true });
    }
  }, [state.view, release]);

  // While the copy is on its way, the real record and its shadow stay in the well but unseen.
  useLayoutEffect(() => {
    if (!flight || landed) return;
    const platter = discRef.current;
    const parts = [platter, platter?.previousElementSibling ?? null];
    for (const part of parts) part?.setAttribute("data-empty-well", "");
    return () => {
      for (const part of parts) part?.removeAttribute("data-empty-well");
    };
  }, [flight, landed]);

  // The way in has settled: focus moves to the play key (unless focus went somewhere else).
  useEffect(() => {
    if (!inPlayer) return;
    const reduced = window.matchMedia(REDUCED_MOTION).matches;
    const id = window.setTimeout(
      () => {
        const active = document.activeElement;
        if (!active || active === document.body || stageRef.current?.contains(active)) {
          playKeyRef.current?.focus({ preventScroll: true });
        }
      },
      reduced ? SETTLE_REDUCED_MS : SETTLE_MS,
    );
    return () => window.clearTimeout(id);
  }, [inPlayer]);

  // Escape takes the record off. Focus is usually on the body during the flight (the shelf is
  // inert from the first moment), so the key is read on the document.
  useEffect(() => {
    if (!inPlayer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const target = e.target;
      if (target === document.body || (target instanceof Node && stageRef.current?.contains(target))) {
        back();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [inPlayer, back]);

  // The collapse waits for the player's leave transition; a timer covers a missed event.
  useEffect(() => {
    if (inPlayer || collapsed) return;
    const id = window.setTimeout(() => setCollapsed(true), COLLAPSE_FALLBACK_MS);
    return () => window.clearTimeout(id);
  }, [inPlayer, collapsed]);

  return (
    <section
      ref={stageRef}
      id="stage"
      data-view={state.view}
      data-status={state.status}
      data-flight={flight ? (landed ? "landed" : "flying") : undefined}
      aria-label="Нові релізи"
      className="hero-stage relative grid min-h-[calc(100dvh-68px)] scroll-mt-[68px] overflow-clip *:col-start-1 *:row-start-1"
    >
      {/* Keeps its height and its place while the stage grows for the player view. */}
      <div inert={inPlayer} className="flex min-h-[calc(100dvh-68px)] flex-col self-start">
        <ShelfView activeSlideRef={activeSlideRef} />
      </div>
      <div
        inert={!inPlayer}
        onTransitionEnd={(e) => {
          if (
            !inPlayer &&
            e.propertyName === "opacity" &&
            (e.target as Element).classList.contains("st-player")
          ) {
            setCollapsed(true);
          }
        }}
        className={cn(!inPlayer && "pointer-events-none", collapsed && !inPlayer && "max-h-0 overflow-hidden")}
      >
        <PlayerView discRef={discRef} playKeyRef={playKeyRef} />
      </div>
      <NowPlayingAnnouncer />
      {flight && release ? (
        <FlyingVinyl
          spec={flight}
          cover={release.cover}
          labelFocus={release.labelFocus}
          onLand={land}
          onDone={finish}
        />
      ) : null}
    </section>
  );
}
