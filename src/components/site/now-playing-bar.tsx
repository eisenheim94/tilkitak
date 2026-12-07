"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowUpIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { usePlayback } from "@/components/playback/playback-provider";
import { useElapsedMs } from "@/components/playback/use-elapsed";
import { focusPlayKey } from "@/components/hero/stage-focus";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The stage counts as gone from the screen when less than this share of it is in view. */
const STAGE_VISIBLE_SHARE = 0.2;

/** True while at least a fifth of #stage is in the viewport (one observer, no scroll listener). */
function useStageInView(): boolean {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const stage = document.getElementById("stage");
    if (!stage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        if (last) setInView(last.intersectionRatio >= STAGE_VISIBLE_SHARE);
      },
      { threshold: [0, STAGE_VISIBLE_SHARE] },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);
  return inView;
}

/** Own component so the four ticks a second redraw the line only, not the bar. */
function ProgressLine() {
  const { state } = usePlayback();
  const elapsedMs = useElapsedMs();
  if (state.durationMs <= 0) return null;
  const share = Math.min(1, Math.max(0, elapsedMs / state.durationMs));
  return (
    <span
      aria-hidden="true"
      style={{ transform: `scaleX(${share})` }}
      className="absolute inset-x-0 top-0 h-0.5 origin-left bg-spectrum transition-transform duration-[250ms] ease-linear"
    />
  );
}

/**
 * A thin "now playing" bar fixed to the bottom of the screen. It shows while a record is chosen
 * and the stage has scrolled out of view, and takes the visitor back to the player.
 */
export function NowPlayingBar() {
  const { state, release, togglePlay } = usePlayback();
  const stageInView = useStageInView();

  const active =
    state.status === "playing" ||
    state.status === "paused" ||
    state.status === "starting" ||
    state.status === "blocked";
  const shown = release !== null && state.view === "player" && active && !stageInView;
  const running = state.status === "playing";

  const toPlayer = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("stage")
      ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    // The bar goes inert once the stage is in view, which would drop the focus the button holds:
    // hand it to the play key now, without moving the page.
    focusPlayKey();
  };

  return (
    <>
      {/* The bar is fixed, so it would cover the footer's last line. While it shows, the
          end of the document grows by the bar's height (h-16). Nothing above it moves. */}
      <div aria-hidden="true" className={shown ? "h-16" : "h-0"} />
      <div
        id="now-playing"
        inert={!shown}
        className={cn(
          "fixed inset-x-0 bottom-0 z-(--z-now-playing) h-16 border-t border-line bg-surface",
          "transition-[translate,opacity] duration-[250ms] ease-(--ease-out)",
          // Slides in and out; under reduced motion it only fades.
          !shown && "translate-y-full motion-reduce:translate-y-0 motion-reduce:opacity-0",
        )}
      >
        {release ? (
          <div className="container-page flex h-full items-center gap-3">
            <Image
              src={release.cover}
              alt=""
              width={40}
              height={40}
              sizes="40px"
              className="size-10 shrink-0 object-cover"
            />
            <p className="min-w-0 flex-1 truncate text-sm">
              {release.artist ? (
                <>
                  <span className="text-muted">{release.artist}</span>
                  <span aria-hidden="true" className="mx-2.5 inline-block h-3 w-px bg-line align-middle" />
                </>
              ) : null}
              <span>{release.title}</span>
            </p>
            {/* As tall as its neighbour: the labelled button from sm up (40 px), the arrow below it (48 px). */}
            <Button
              variant="secondary"
              size="icon-lg"
              className="sm:size-10"
              aria-label={running ? "Пауза" : "Грати"}
              onClick={togglePlay}
            >
              {running ? <PauseIcon aria-hidden weight="fill" /> : <PlayIcon aria-hidden weight="fill" />}
            </Button>
            {/* One action, two looks: a label from sm up, an arrow on a narrow screen. */}
            <div className="hidden shrink-0 sm:block">
              <Button variant="secondary" onClick={toPlayer}>
                До програвача
              </Button>
            </div>
            <div className="shrink-0 sm:hidden">
              <Button variant="secondary" size="icon-lg" aria-label="До програвача" onClick={toPlayer}>
                <ArrowUpIcon aria-hidden />
              </Button>
            </div>
          </div>
        ) : null}
        {release && active ? <ProgressLine /> : null}
      </div>
    </>
  );
}
