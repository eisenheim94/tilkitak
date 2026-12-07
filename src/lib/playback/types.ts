import type { SoundMode } from "@/data/types";

export type EngineStatus = "loading" | "ready" | "unavailable";
export type PlayStatus = "idle" | "starting" | "playing" | "paused" | "blocked";

export interface PlaybackState {
  view: "shelf" | "player";
  slug: string | null;
  engine: EngineStatus;
  declaredMode: SoundMode; // from the product data
  uri: string | null; // Spotify URI of the selected release
  loaded: boolean; // true once the selected record was handed to the embed
  started: boolean; // true once a non-stale playing update arrived for this selection
  status: PlayStatus;
  trackUris: string[]; // album mode only
  playingUri: string | null;
  /** URI that was sounding when this selection was made; updates carrying it are stale while starting. */
  staleUri: string | null;
  trackIndex: number | null; // 0-based
  positionMs: number; // position sampled at positionAt
  durationMs: number; // 0 when unknown
  positionAt: number; // ms timestamp of the sample
  /** When the visitor paused with the key, until the embed confirms it: reports of playing sent before it took the pause are ignored. */
  pausePressedAt: number | null;
  /**
   * When the visitor resumed a paused record with the key, until the embed confirms it: the record
   * turns at once, and reports of being paused sent before the embed took the resume are ignored.
   */
  playPressedAt: number | null;
}

export type PlaybackEvent =
  | { type: "engine-ready" }
  | { type: "engine-unavailable" }
  | { type: "select"; slug: string; declaredMode: SoundMode; uri: string | null; trackUris: string[]; now: number }
  | { type: "back"; now: number }
  | { type: "play-pressed"; now: number }
  | { type: "next-pressed"; now: number }
  | { type: "prev-pressed"; now: number }
  | { type: "start-timeout" }
  | { type: "spotify-update"; isPaused: boolean; isBuffering: boolean; positionMs: number; durationMs: number; playingUri: string; now: number };

export type Command =
  | { type: "load-and-play"; uri: string }
  | { type: "play" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "seek-end" }
  | { type: "restart" };

export const ENGINE_TIMEOUT_MS = 15000;
export const START_TIMEOUT_MS = 2500;
/** How long a pause from the key waits for the embed to confirm it before playing reports count again. */
export const PAUSE_CONFIRM_MS = 2000;
