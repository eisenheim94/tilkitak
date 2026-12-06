"use client";

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { usePlayback } from "@/components/playback/playback-provider";
import { useElapsedMs } from "@/components/playback/use-elapsed";
import { Button } from "@/components/ui/button";
import { PortableCdPlayer } from "@/components/ui/portable-cd-player";
import { VinylFace } from "@/components/vinyl/vinyl-face";
import { ReleasePanel } from "./release-panel";

const MAX_PLAYER = 560;
const MIN_PLAYER = 240;

/** The player is as wide as its column, up to about 560 px (the player is 1.3 times as tall as wide, so the view fits one screen). */
function usePlayerSize(ref: RefObject<HTMLElement | null>): number {
  const [size, setSize] = useState(360);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = (width: number) =>
      setSize(Math.min(MAX_PLAYER, Math.max(MIN_PLAYER, Math.floor(width))));
    measure(el.clientWidth);
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) measure(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** Own component so the four ticks a second re-render the player only, not the panel. */
function StagePlayer({
  size,
  discRef,
}: {
  size: number;
  discRef?: RefObject<HTMLDivElement | null>;
}) {
  const { state, release, lcdMessage, canPrev, canNext, togglePlay, next, prev, back } =
    usePlayback();
  const elapsedMs = useElapsedMs();

  const mode = state.status === "playing" ? "play" : state.status === "paused" ? "pause" : "stop";

  return (
    <PortableCdPlayer
      size={size}
      mode={mode}
      elapsedSec={Math.floor(elapsedMs / 1000)}
      trackNumber={state.trackIndex === null ? null : state.trackIndex + 1}
      lcdMessage={lcdMessage}
      showPrevKey={canPrev}
      showNextKey={canNext}
      discRef={discRef}
      disc={
        release ? (
          <VinylFace
            cover={release.cover}
            alt={release.title}
            labelFocus={release.labelFocus}
            eager
          />
        ) : undefined
      }
      onPlayPause={togglePlay}
      onNext={next}
      onPrev={prev}
      onEject={back}
    />
  );
}

interface PlayerViewProps {
  /** The rotating platter, for the shelf to player flight. */
  discRef?: RefObject<HTMLDivElement | null>;
}

/** The record player on the left, the release panel on the right (one column below lg). */
export function PlayerView({ discRef }: PlayerViewProps) {
  const { release, back } = usePlayback();
  const columnRef = useRef<HTMLDivElement>(null);
  const size = usePlayerSize(columnRef);

  return (
    <div className="relative flex h-full flex-col justify-center px-5 pt-14 pb-8 md:px-10">
      <Button
        variant="ghost"
        size="sm"
        onClick={back}
        className="absolute top-4 left-3 md:left-8"
      >
        <ArrowLeftIcon aria-hidden data-icon="inline-start" />
        До платівок
      </Button>

      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] lg:gap-12">
        <div ref={columnRef} className="flex min-w-0 justify-center">
          <StagePlayer size={size} discRef={discRef} />
        </div>
        <ReleasePanel release={release} />
      </div>
    </div>
  );
}

/**
 * The only accessible "now playing" text: the player's LCD and knob are hidden from assistive
 * technology. It changes on a record or track change, never on the clock, and keeps its last
 * text through pause and resume. Lives outside the
 * views so an inert view does not swallow the announcement.
 */
export function NowPlayingAnnouncer() {
  const { state, release, mode } = usePlayback();
  const [announced, setAnnounced] = useState("");

  // Announce only while playing. A Spotify album first plays with an unknown track number
  // and learns it a moment later, so wait for the number there to say it once, not twice.
  const ready =
    release !== null && state.status === "playing" && (mode !== "album" || state.trackIndex !== null);
  if (ready) {
    const who = release.artist ? `${release.artist} ${release.title}` : release.title;
    const text =
      state.trackIndex === null ? `Грає: ${who}` : `Грає: ${who}, трек ${state.trackIndex + 1}`;
    if (text !== announced) setAnnounced(text);
  }

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {announced}
    </div>
  );
}
