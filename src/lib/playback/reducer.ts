import type { SoundMode } from "@/data/types";
import { PAUSE_CONFIRM_MS, type Command, type PlaybackEvent, type PlaybackState } from "./types";

export const initialState: PlaybackState = {
  view: "shelf",
  slug: null,
  engine: "loading",
  declaredMode: "silent",
  uri: null,
  loaded: false,
  started: false,
  status: "idle",
  trackUris: [],
  playingUri: null,
  staleUri: null,
  trackIndex: null,
  positionMs: 0,
  durationMs: 0,
  positionAt: 0,
  pausePressedAt: null,
  playPressedAt: null,
};

/** Spotify being unavailable turns every release into a silent one. */
export function effectiveMode(s: PlaybackState): SoundMode {
  return s.engine === "unavailable" ? "silent" : s.declaredMode;
}

export function elapsedMs(s: PlaybackState, now: number): number {
  const raw = s.status === "playing" ? s.positionMs + (now - s.positionAt) : s.positionMs;
  const nonNegative = Math.max(0, raw);
  return s.durationMs > 0 ? Math.min(nonNegative, s.durationMs) : nonNegative;
}

/**
 * The start timer guards a record that is `starting`. It is over as soon as the
 * reducer moves the record out of that status, whatever the raw event looked like.
 */
export function shouldClearStartTimer(before: PlaybackState, after: PlaybackState): boolean {
  const startOver = before.status === "starting" && after.status !== "starting";
  // A resume from the key plays at once; its timer guards it until the embed confirms.
  const resumeConfirmed = before.playPressedAt !== null && after.playPressedAt === null;
  return startOver || resumeConfirmed;
}

/**
 * A record picked while the engine was loading has not been handed to the embed
 * yet; when the embed becomes ready it is loaded and started, as if the visitor's
 * click had just happened.
 */
function needsLoad(s: PlaybackState): boolean {
  return s.view === "player" && !s.loaded && s.uri !== null && effectiveMode(s) !== "silent";
}

function isActive(s: PlaybackState): boolean {
  return s.status === "playing" || s.status === "paused";
}

export function commandsFor(s: PlaybackState, e: PlaybackEvent): Command[] {
  const mode = effectiveMode(s);
  switch (e.type) {
    case "engine-ready":
      return s.engine === "unavailable" || !needsLoad(s) || !s.uri ? [] : [{ type: "load-and-play", uri: s.uri }];
    case "select": {
      const nextMode: SoundMode = s.engine === "unavailable" ? "silent" : e.declaredMode;
      if (nextMode === "silent") {
        // A Spotify record may still be sounding when a silent one is picked.
        const sounding = mode !== "silent" && (s.status === "playing" || s.status === "starting");
        return sounding ? [{ type: "pause" }] : [];
      }
      if (s.engine === "ready" && e.uri) return [{ type: "load-and-play", uri: e.uri }];
      return [];
    }
    case "back":
      return mode !== "silent" && (s.status === "playing" || s.status === "starting") ? [{ type: "pause" }] : [];
    case "play-pressed": {
      if (mode === "silent") return [];
      if (s.status === "playing") return [{ type: "pause" }];
      if (s.status === "paused") return [{ type: "resume" }];
      if ((s.status === "blocked" || s.status === "idle") && s.engine === "ready") {
        if (!s.loaded) return s.uri ? [{ type: "load-and-play", uri: s.uri }] : [];
        // resume() is only measured on an embed that already played; a cued or blocked one gets play().
        return [{ type: s.started ? "resume" : "play" }];
      }
      return [];
    }
    case "next-pressed":
      return mode !== "silent" && isActive(s) ? [{ type: "seek-end" }] : [];
    case "prev-pressed":
      return mode !== "silent" && isActive(s) ? [{ type: "restart" }] : [];
    default:
      return [];
  }
}

export function reduce(s: PlaybackState, e: PlaybackEvent): PlaybackState {
  const mode = effectiveMode(s);
  switch (e.type) {
    case "engine-ready": {
      // A late ready must not turn a silent record back into a Spotify one.
      if (s.engine === "unavailable") return s;
      if (needsLoad(s)) return { ...s, engine: "ready", loaded: true, status: "starting" };
      return s.engine === "ready" ? s : { ...s, engine: "ready" };
    }

    case "engine-unavailable": {
      const next: PlaybackState = { ...s, engine: "unavailable" };
      if (s.view === "player" && (s.status === "starting" || s.status === "blocked")) {
        return { ...next, status: "paused", positionMs: 0, trackIndex: null };
      }
      return next;
    }

    case "select": {
      // Whatever still sounds from the previous record must not count for this one.
      const previous = s.playingUri ?? s.staleUri;
      const staleUri =
        previous !== null && s.slug !== e.slug && !e.trackUris.includes(previous) ? previous : null;
      const base: PlaybackState = {
        ...s,
        staleUri,
        view: "player",
        slug: e.slug,
        declaredMode: e.declaredMode,
        uri: e.uri,
        trackUris: e.trackUris,
        playingUri: null,
        trackIndex: null,
        positionMs: 0,
        durationMs: 0,
        positionAt: e.now,
        loaded: false,
        started: false,
        pausePressedAt: null,
        playPressedAt: null,
      };
      // A silent record just turns: there is no sound, so no current track and no skipping.
      if (effectiveMode(base) === "silent") return { ...base, status: "playing" };
      if (s.engine === "ready") return { ...base, status: "starting", loaded: true };
      return { ...base, status: "blocked" };
    }

    case "back":
      return {
        ...s,
        view: "shelf",
        status: "idle",
        positionMs: 0,
        durationMs: 0,
        positionAt: e.now,
        playingUri: null,
        staleUri: s.playingUri ?? s.staleUri,
        trackIndex: null,
        pausePressedAt: null,
        playPressedAt: null,
      };

    case "start-timeout":
      if (s.status === "starting") return { ...s, status: "blocked" };
      // A resume from the key that the embed never took: the record stops and asks for a press.
      if (s.status === "playing" && s.playPressedAt !== null) return { ...s, status: "blocked", playPressedAt: null };
      return s;

    case "spotify-update": {
      if (s.view !== "player" || mode === "silent") return s;
      // A report of the record before this one counts neither as a start nor as a press confirmed.
      if ((s.status === "starting" || s.playPressedAt !== null) && e.playingUri === s.staleUri) return s;
      // The embed reports every second while it plays: a report sent before it took the visitor's
      // pause can arrive after the press. Until the embed confirms the pause, it does not count.
      const awaitingPause =
        s.status === "paused" && s.pausePressedAt !== null && e.now - s.pausePressedAt < PAUSE_CONFIRM_MS;
      if (awaitingPause && !e.isPaused) return s;
      // Likewise a report of being paused sent before the embed took a resume from the key.
      const awaitingPlay = s.status === "playing" && s.playPressedAt !== null;
      if (awaitingPlay && e.isPaused) return s;
      const index = s.trackUris.indexOf(e.playingUri);
      let status = s.status;
      if (!e.isBuffering) {
        if (!e.isPaused) status = "playing";
        // A paused report is only the embed idling while we wait for it to start.
        else if (s.status !== "starting" && s.status !== "blocked") status = "paused";
      }
      return {
        ...s,
        status,
        started: s.started || status === "playing",
        playingUri: e.playingUri,
        staleUri: e.playingUri === s.staleUri ? s.staleUri : null,
        trackIndex: index === -1 ? null : index,
        positionMs: e.positionMs,
        durationMs: e.durationMs,
        positionAt: e.now,
        pausePressedAt: status === "paused" && !e.isPaused ? s.pausePressedAt : null,
        playPressedAt: e.isPaused ? s.playPressedAt : null,
      };
    }

    case "play-pressed": {
      if (mode === "silent") {
        if (s.status === "playing") {
          return { ...s, status: "paused", positionMs: elapsedMs(s, e.now), positionAt: e.now };
        }
        if (s.status === "paused") return { ...s, status: "playing", positionAt: e.now };
        return s;
      }
      if (s.status === "playing") {
        return {
          ...s,
          status: "paused",
          positionMs: elapsedMs(s, e.now),
          positionAt: e.now,
          pausePressedAt: e.now,
          playPressedAt: null,
        };
      }
      // The embed already played this record: it turns and the clock runs from the press, as the
      // music does; the embed's report only confirms it (see `playPressedAt`).
      if (s.status === "paused") {
        return { ...s, status: "playing", positionAt: e.now, pausePressedAt: null, playPressedAt: e.now };
      }
      // A press on a record the embed has not started yet (autoplay blocked, as on a phone): the
      // music starts with the press, so the record turns with it too, guarded the same way.
      if ((s.status === "blocked" || s.status === "idle") && s.engine === "ready") {
        return {
          ...s,
          status: "playing",
          loaded: s.loaded || s.uri !== null,
          positionAt: e.now,
          pausePressedAt: null,
          playPressedAt: e.now,
        };
      }
      return s;
    }

    // Spotify moves through its own tracks (commandsFor); a silent record has none to move through.
    case "next-pressed":
    case "prev-pressed":
      return s;
  }
}
