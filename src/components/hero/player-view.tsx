"use client";

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { usePlayback } from "@/components/playback/playback-provider";
import { useElapsedMs } from "@/components/playback/use-elapsed";
import { Button } from "@/components/ui/button";
import { PortableCdPlayer } from "@/components/ui/portable-cd-player";
import { VinylFace } from "@/components/vinyl/vinyl-face";
import { surfaceOf } from "@/components/vinyl/surface";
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
// Memoised: the LCD's four ticks a second re-render StagePlayer, and the player itself only when
// what it shows has changed (the second on the clock, the track, the mode).
const Player = memo(PortableCdPlayer);

function StagePlayer({
  size,
  discRef,
  playKeyRef,
  shadowRef,
  wellEmpty,
}: {
  size: number;
  discRef?: RefObject<HTMLDivElement | null>;
  playKeyRef?: RefObject<HTMLDivElement | null>;
  shadowRef?: RefObject<HTMLDivElement | null>;
  wellEmpty?: boolean;
}) {
  const { state, mode: sound, release, lcdMessage, canPrev, canNext, togglePlay, next, prev, back } =
    usePlayback();
  const elapsedMs = useElapsedMs();

  const mode = state.status === "playing" ? "play" : state.status === "paused" ? "pause" : "stop";

  const disc = useMemo(
    () =>
      release ? (
        <VinylFace
          cover={release.cover}
          surface={surfaceOf(release)}
          alt={release.title}
          labelFocus={release.labelFocus}
          sheen={false}
          eager
        />
      ) : undefined,
    [release],
  );

  return (
    <Player
      size={size}
      mode={mode}
      elapsedSec={Math.floor(elapsedMs / 1000)}
      // A silent record only turns: no sound, so no clock.
      showTime={sound !== "silent"}
      trackNumber={state.trackIndex === null ? null : state.trackIndex + 1}
      lcdMessage={lcdMessage}
      showPrevKey={canPrev}
      showNextKey={canNext}
      discRef={discRef}
      playKeyRef={playKeyRef}
      shadowRef={shadowRef}
      wellEmpty={wellEmpty}
      disc={disc}
      onPlayPause={togglePlay}
      onNext={next}
      onPrev={prev}
      onEject={back}
    />
  );
}

interface PlayerViewProps {
  /** The platter's fixed wrapper, for the shelf to player flight. */
  discRef?: RefObject<HTMLDivElement | null>;
  /** The play key, which gets focus when the way in has settled. */
  playKeyRef?: RefObject<HTMLDivElement | null>;
  /** The record's shadow in the well, which the flight fades in. */
  shadowRef?: RefObject<HTMLDivElement | null>;
  /** The record is on its way from the shelf: keep the well empty. */
  wellEmpty?: boolean;
}

/** The record player on the left, the release panel on the right (one column below lg). */
export function PlayerView({ discRef, playKeyRef, shadowRef, wellEmpty }: PlayerViewProps) {
  const { release, back } = usePlayback();
  const columnRef = useRef<HTMLDivElement>(null);
  const size = usePlayerSize(columnRef);

  return (
    <div className="relative flex h-full flex-col justify-center pt-14 pb-8">
      {/* The layer is the wrapper, so the button keeps its own transitions. */}
      <div className="st-back absolute top-4 left-[calc(var(--page-gutter)-0.5625rem)]">
        <Button variant="ghost" size="sm" onClick={back}>
          <ArrowLeftIcon aria-hidden data-icon="inline-start" />
          До платівок
        </Button>
      </div>

      <div className="container-page grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] lg:gap-12">
        <div ref={columnRef} className="st-player flex min-w-0 justify-center">
          <StagePlayer
            size={size}
            discRef={discRef}
            playKeyRef={playKeyRef}
            shadowRef={shadowRef}
            wellEmpty={wellEmpty}
          />
        </div>
        <ReleasePanel release={release} />
      </div>
    </div>
  );
}

/** How long an album may play with an unknown track before the record is announced without a number. */
const TRACK_WAIT_MS = 1500;

/**
 * The only accessible "now playing" text: the player's LCD and knob are hidden from assistive
 * technology. It changes on a record or track change, never on the clock, and keeps its last
 * text through pause and resume; it is cleared when the view returns to the shelf, so choosing
 * the same record again is announced again. Lives outside the views so an inert view does not
 * swallow the announcement.
 */
export function NowPlayingAnnouncer() {
  const { state, release, mode } = usePlayback();
  const [announced, setAnnounced] = useState("");
  // The record whose album played for a while without telling which track it is on.
  const [gaveUpOn, setGaveUpOn] = useState<string | null>(null);

  const slug = release?.slug ?? null;
  const playing = state.view === "player" && state.status === "playing";
  const waitingForTrack = slug !== null && playing && mode === "album" && state.trackIndex === null;

  // Normally an album plays with an unknown track number and learns it a moment later, so the
  // announcement waits for the number. If the playing URI is not in the track list the number
  // never comes: after a moment the record is announced without it.
  useEffect(() => {
    if (!waitingForTrack) return;
    const id = window.setTimeout(() => setGaveUpOn(slug), TRACK_WAIT_MS);
    return () => window.clearTimeout(id);
  }, [waitingForTrack, slug]);

  if (state.view === "shelf" && (announced !== "" || gaveUpOn !== null)) {
    setAnnounced("");
    setGaveUpOn(null);
  }

  const ready =
    release !== null &&
    playing &&
    (mode !== "album" || state.trackIndex !== null || gaveUpOn === slug);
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
