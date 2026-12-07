"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePlayback } from "@/components/playback/playback-provider";
import { cn } from "@/lib/utils";
import { FlyingVinyl } from "./flying-vinyl";
import { surfaceOf } from "@/components/vinyl/surface";
import type { FlightSpec } from "./flight-geometry";
import { measureFlight, warnFlight } from "./measure-flight";
import { NowPlayingAnnouncer, PlayerView } from "./player-view";
import { ShelfView } from "./shelf-view";
import { registerPlayKey } from "./stage-focus";
import "./stage-motion.css";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** The sticky header hides this much of the top of the viewport (the stage's scroll-mt matches it). */
const HEADER_PX = 68;

/** The longest the player's layers take to leave (the cross-fade under reduced motion is shorter). */
const LEAVE_MS = 300;
/** The stage is "on screen" for the Escape key when this share of its visible height is in the viewport. */
const ESCAPE_MIN_VISIBLE = 0.4;

/** Slightly longer than that, so the collapse can never wait for an event that did not come. */
const COLLAPSE_FALLBACK_MS = LEAVE_MS + 150;
/** The way in is over about now (the record lands at 800 ms; a cross-fade takes 200). */
const SETTLE_MS = 840;
const SETTLE_REDUCED_MS = 220;

/**
 * How much of the stage is in the viewport, as a share of the smaller of its height and the
 * viewport's (a stage taller than the screen can never show all of itself).
 */
function stageShare(stage: HTMLElement): number {
  const rect = stage.getBoundingClientRect();
  const height = Math.min(rect.height, window.innerHeight);
  if (height <= 0) return 0;
  const shown = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
  return Math.max(0, shown) / height;
}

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
  const { state, release, mode, back } = usePlayback();
  const inPlayer = state.view === "player";
  const stageRef = useRef<HTMLElement>(null);

  // The player view collapses only after its layers have left; opening it un-collapses it in
  // the same render, so it never starts its way in clipped.
  const [collapsed, setCollapsed] = useState(true);
  if (inPlayer && collapsed) setCollapsed(false);

  // Under the player the shelf sleeps once it has faded out: kept as it is, but neither drawn nor
  // composited. Its sleeves are dozens of 3D layers a phone would otherwise carry on every frame.
  // Going back wakes it in the same render, so its layers start their way back from where they are.
  const [asleep, setAsleep] = useState(false);
  if (!inPlayer && asleep) setAsleep(false);

  // The chosen record's slide, the platter and the play key, for the flight and for focus.
  const activeSlideRef = useRef<HTMLElement | null>(null);
  const discRef = useRef<HTMLDivElement | null>(null);
  const playKeyRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  // The chosen slide on the shelf, whose sleeve slides off its record before the copy takes over.
  const shelfSlideRef = useRef<HTMLElement | null>(null);

  // The flight: its measured ends, and whether the copy has reached the well.
  const [flight, setFlight] = useState<FlightSpec | null>(null);
  const [landed, setLanded] = useState(false);
  // Going back drops the flight, which unmounts (and so cancels) the copy.
  if (!inPlayer && flight) {
    setFlight(null);
    setLanded(false);
  }
  // The way in starts with the chosen sleeve sliding off its record, and the stage's other layers
  // wait for it (stage-motion.css). That has to be on the stage from the first render of the player
  // view: its transitions start at the first style recalculation, which any measurement forces, so
  // it is assumed here and dropped once it is known that there is no sleeve, or once the copy has
  // taken over. Until then the shelf is not inert either: an inert shelf loses :hover, and the
  // chosen slide would start to change its look under the pointer while it is still on show (the
  // flight holds its record, its lean and its sleeve, but not the rest of its hover look).
  const [entering, setEntering] = useState(false);
  const [seenView, setSeenView] = useState(state.view);
  if (seenView !== state.view) {
    setSeenView(state.view);
    setEntering(state.view === "player");
  }
  const endExit = useCallback(() => setEntering(false), []);
  const land = useCallback(() => setLanded(true), []);
  const finish = useCallback(() => {
    setFlight(null);
    setLanded(false);
    setEntering(false);
  }, []);

  // A change of view. In: measure and start the flight. Back: focus returns to the carousel.
  const lastView = useRef(state.view);
  useLayoutEffect(() => {
    const previous = lastView.current;
    lastView.current = state.view;
    if (previous === state.view) return;

    if (state.view === "player") {
      const stage = stageRef.current;
      const disc = discRef.current;
      const noExit = () => setEntering(false);
      if (window.matchMedia(REDUCED_MOTION).matches || !release) return noExit();
      // The record's own slide, found by its id. The shelf follows a record chosen elsewhere
      // with a delay: fly only once that slide is the chosen one on the shelf.
      const slide = stage?.querySelector<HTMLElement>(`[data-id="${release.slug}"]`) ?? null;
      if (!stage || !slide || !disc) {
        warnFlight(
          `no flight: ${[!slide && `slide with data-id "${release.slug}"`, !disc && "platter (discRef)"].filter(Boolean).join(" and ")} not found`,
        );
        return noExit();
      }
      if (!slide.hasAttribute("data-active")) return noExit();
      const spec = measureFlight(stage, slide, disc);
      shelfSlideRef.current = spec?.sleeveExit ? slide : null;
      if (spec) setFlight(spec);
      if (!spec?.sleeveExit) noExit();
      return;
    }

    // Back with the top of the stage scrolled away: bring it into view, so the visitor lands on
    // the shelf and the page does not seem to jump when the tall player view collapses.
    const stage = stageRef.current;
    if (stage && stage.getBoundingClientRect().top < HEADER_PX) {
      const reduced = window.matchMedia(REDUCED_MOTION).matches;
      stage.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    }

    const active = document.activeElement;
    if (!active || active === document.body || stage?.contains(active)) {
      activeSlideRef.current?.focus({ preventScroll: true });
    }
  }, [state.view, release]);

  // Lets the now-playing bar send focus to the play key.
  useEffect(() => {
    registerPlayKey(playKeyRef);
    return () => registerPlayKey(null);
  }, []);

  // The way in has settled: focus moves to the play key, unless the visitor has moved focus
  // somewhere since the choice (focus is then on the body or still where the choice left it).
  useEffect(() => {
    if (!inPlayer) return;
    const reduced = window.matchMedia(REDUCED_MOTION).matches;
    const atChoice = document.activeElement;
    const id = window.setTimeout(
      () => {
        const active = document.activeElement;
        if (!active || active === document.body || active === atChoice) {
          playKeyRef.current?.focus({ preventScroll: true });
        }
      },
      reduced ? SETTLE_REDUCED_MS : SETTLE_MS,
    );
    return () => window.clearTimeout(id);
  }, [inPlayer]);

  // Escape takes the record off. Focus is usually on the body during the flight (the shelf is
  // inert from the first moment), so the key is read on the document. A key pressed on the
  // body counts only while the stage is meaningfully on screen: Escape on a page scrolled down
  // to the FAQ must not stop the music. A key pressed inside the stage always counts.
  useEffect(() => {
    if (!inPlayer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const stage = stageRef.current;
      const target = e.target;
      if (!stage) return;
      if (target instanceof Node && stage.contains(target)) {
        back();
      } else if (target === document.body && stageShare(stage) >= ESCAPE_MIN_VISIBLE) {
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
      data-mode={mode}
      data-flight={flight ? (landed ? "landed" : "flying") : undefined}
      // The sleeve slides off the record first: the other layers wait for it (stage-motion.css).
      data-sleeve-exit={inPlayer && entering ? "" : undefined}
      aria-label="Нові релізи"
      className="hero-stage relative grid min-h-[calc(100dvh-68px)] scroll-mt-[68px] overflow-clip *:col-start-1 *:row-start-1"
    >
      {/* Keeps its height and its place while the stage grows for the player view. */}
      <div
        inert={inPlayer && !entering}
        onTransitionEnd={(e) => {
          if (
            inPlayer &&
            e.propertyName === "opacity" &&
            (e.target as Element).classList.contains("st-cascade")
          ) {
            setAsleep(true);
          }
        }}
        className={cn(
          "flex min-h-[calc(100dvh-68px)] flex-col self-start",
          asleep && "[content-visibility:hidden]",
        )}
      >
        {/* While a copy flies, it moves the shelf's sleeve itself; once it has gone, the shelf's record stays hidden. */}
        <ShelfView activeSlideRef={activeSlideRef} recordOut={inPlayer && flight === null} />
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
        // Lies over the shelf in the same cell: while the sleeve slides off it lets the pointer through,
        // so the slide under it keeps its :hover look (see `entering`).
        className={cn(
          (!inPlayer || entering) && "pointer-events-none",
          collapsed && !inPlayer && "max-h-0 overflow-hidden",
        )}
      >
        <PlayerView
          discRef={discRef}
          playKeyRef={playKeyRef}
          shadowRef={shadowRef}
          // While the copy is on its way, the real record and its shadow stay in the well but unseen.
          wellEmpty={flight !== null && !landed}
        />
      </div>
      <NowPlayingAnnouncer />
      {flight && release ? (
        <FlyingVinyl
          spec={flight}
          cover={release.cover}
          surface={surfaceOf(release)}
          labelFocus={release.labelFocus}
          shadowRef={shadowRef}
          discRef={discRef}
          shelfSlideRef={shelfSlideRef}
          onHandover={endExit}
          onLand={land}
          onDone={finish}
        />
      ) : null}
    </section>
  );
}
