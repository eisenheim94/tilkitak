"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import { cascadeReleases, findProduct, soundModeOf } from "@/data/products";
import type { Product, SoundMode } from "@/data/types";
import { commandsFor, effectiveMode, initialState, reduce, shouldClearStartTimer } from "@/lib/playback/reducer";
import {
  SPOTIFY_PREV_SUPPORTED,
  loadSpotifyIframeApi,
  type SpotifyController,
  type SpotifyIFrameApi,
} from "@/lib/playback/spotify-api";
import {
  ENGINE_TIMEOUT_MS,
  START_TIMEOUT_MS,
  type Command,
  type PlaybackEvent,
  type PlaybackState,
} from "@/lib/playback/types";

/** What a visitor can do. Stable for the life of the page: reading only these never re-renders. */
export interface PlaybackActions {
  /** Must be called synchronously inside a user click. */
  select(slug: string): void;
  back(): void;
  togglePlay(): void;
  next(): void;
  prev(): void;
}

export interface PlaybackApi extends PlaybackActions {
  state: PlaybackState;
  mode: SoundMode; // effectiveMode(state)
  release: Product | null;
  /** False only in silent mode with no site track list. */
  canNext: boolean;
  /** As canNext, and false in Spotify modes when SPOTIFY_PREV_SUPPORTED is false. */
  canPrev: boolean;
  lcdMessage: string | null; // "LOAD" | "PLAY" | null
}

const PlaybackContext = createContext<PlaybackApi | null>(null);
const ActionsContext = createContext<PlaybackActions | null>(null);
const HostContext = createContext<((el: HTMLElement | null) => void) | null>(null);

const EMBED_HEIGHT = 352;

export function PlaybackProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reduce, initialState);

  // Mirror of the reducer state, advanced synchronously in send(), so that
  // commandsFor always sees the state the user is looking at, even when two
  // events arrive in the same tick.
  const stateRef = useRef<PlaybackState>(initialState);
  const controllerRef = useRef<SpotifyController | null>(null);
  const apiRef = useRef<SpotifyIFrameApi | null>(null);
  const hostRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const engineTimerRef = useRef<number | null>(null);
  const engineDeadRef = useRef(false);
  const sendRef = useRef<(e: PlaybackEvent) => void>(() => {});

  const clearStartTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const run = useCallback(
    (commands: Command[], before: PlaybackState) => {
      const controller = controllerRef.current;
      if (!controller) return;
      for (const c of commands) {
        try {
          switch (c.type) {
            case "load-and-play":
              controller.loadUri(c.uri);
              controller.play();
              break;
            case "play":
              controller.play();
              break;
            case "pause":
              controller.pause();
              break;
            case "resume":
              controller.resume();
              break;
            case "seek-end":
              controller.seek(before.durationMs / 1000 + 5);
              break;
            case "restart":
              controller.restart();
              break;
          }
        } catch {
          // A failing embed call must not break the click handler.
        }
        if (c.type === "load-and-play" || c.type === "resume" || c.type === "play") {
          clearStartTimer();
          timerRef.current = window.setTimeout(() => {
            timerRef.current = null;
            sendRef.current({ type: "start-timeout" });
          }, START_TIMEOUT_MS);
        } else if (c.type === "pause") {
          clearStartTimer();
        }
      }
    },
    [clearStartTimer],
  );

  const send = useCallback(
    (event: PlaybackEvent) => {
      const before = stateRef.current;
      // Commands run first and in the same call stack, so play() stays inside the click.
      run(commandsFor(before, event), before);
      const after = reduce(before, event);
      stateRef.current = after;
      // The reducer decides whether the start attempt is over, not the raw event.
      if (shouldClearStartTimer(before, after)) clearStartTimer();
      dispatch(event);
    },
    [run, clearStartTimer],
  );

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const createController = useCallback(() => {
    const api = apiRef.current;
    const host = hostRef.current;
    if (!api || !host || controllerRef.current || engineDeadRef.current) return;
    const first = cascadeReleases.find((p) => p.spotify?.type === "album")?.spotify;
    if (!first) return;
    api.createController(
      host,
      { uri: first.uri, width: "100%", height: EMBED_HEIGHT },
      (controller) => {
        if (hostRef.current !== host || engineDeadRef.current) {
          controller.destroy();
          return;
        }
        controllerRef.current = controller;
        controller.addListener("ready", () => {
          if (engineTimerRef.current !== null) {
            window.clearTimeout(engineTimerRef.current);
            engineTimerRef.current = null;
          }
          sendRef.current({ type: "engine-ready" });
        });
        controller.addListener("playback_update", (e) => {
          const d = e.data;
          sendRef.current({
            type: "spotify-update",
            isPaused: d.isPaused,
            isBuffering: d.isBuffering,
            positionMs: d.position,
            durationMs: d.duration,
            playingUri: d.playingURI,
            now: performance.now(),
          });
        });
      },
    );
  }, []);

  const registerHost = useCallback(
    (el: HTMLElement | null) => {
      if (el === null) {
        controllerRef.current?.destroy();
        controllerRef.current = null;
        hostRef.current = null;
        return;
      }
      hostRef.current = el;
      createController();
    },
    [createController],
  );

  useEffect(() => {
    let cancelled = false;
    engineDeadRef.current = false;
    // One deadline for the whole start: script load and first ready together.
    engineTimerRef.current = window.setTimeout(() => {
      engineTimerRef.current = null;
      engineDeadRef.current = true;
      try {
        controllerRef.current?.destroy();
      } catch {
        // The embed is being given up on anyway.
      }
      controllerRef.current = null;
      sendRef.current({ type: "engine-unavailable" });
    }, ENGINE_TIMEOUT_MS);
    loadSpotifyIframeApi().then(
      (api) => {
        if (cancelled) return;
        apiRef.current = api;
        createController();
      },
      () => {
        // The deadline may already have given up on the embed.
        if (cancelled || engineDeadRef.current) return;
        engineDeadRef.current = true;
        if (engineTimerRef.current !== null) {
          window.clearTimeout(engineTimerRef.current);
          engineTimerRef.current = null;
        }
        sendRef.current({ type: "engine-unavailable" });
      },
    );
    return () => {
      cancelled = true;
      if (engineTimerRef.current !== null) {
        window.clearTimeout(engineTimerRef.current);
        engineTimerRef.current = null;
      }
      clearStartTimer();
    };
  }, [createController, clearStartTimer]);

  const mode = effectiveMode(state);

  // The actions read the state through stateRef, so they never change: consumers that only act
  // (the product cards) are not re-rendered by the embed's reports every second.
  const actions = useMemo<PlaybackActions>(
    () => ({
      select(slug) {
        const p = findProduct(slug);
        if (!p) return;
        clearStartTimer();
        send({
          type: "select",
          slug,
          declaredMode: soundModeOf(p),
          uri: p.spotify?.uri ?? null,
          trackUris: p.spotify?.type === "album" ? p.spotify.trackUris : [],
          now: performance.now(),
        });
      },
      back() {
        clearStartTimer();
        send({ type: "back", now: performance.now() });
      },
      togglePlay() {
        send({ type: "play-pressed", now: performance.now() });
      },
      next() {
        send({ type: "next-pressed", now: performance.now() });
      },
      prev() {
        send({ type: "prev-pressed", now: performance.now() });
      },
    }),
    [send, clearStartTimer],
  );

  const api = useMemo<PlaybackApi>(() => {
    const release = state.slug ? (findProduct(state.slug) ?? null) : null;
    // A silent record has no current track, so there is nothing to skip to.
    const skipAvailable = mode !== "silent";
    let lcdMessage: string | null = null;
    if (mode !== "silent") {
      if (state.status === "starting" || (state.status === "blocked" && state.engine === "loading")) {
        lcdMessage = "LOAD";
      } else if (state.status === "blocked" && state.engine === "ready") {
        lcdMessage = "PLAY";
      }
    }
    return {
      state,
      mode,
      release,
      ...actions,
      canNext: skipAvailable,
      canPrev: skipAvailable && SPOTIFY_PREV_SUPPORTED,
      lcdMessage,
    };
  }, [state, mode, actions]);

  return (
    <HostContext.Provider value={registerHost}>
      <ActionsContext.Provider value={actions}>
        <PlaybackContext.Provider value={api}>{children}</PlaybackContext.Provider>
      </ActionsContext.Provider>
    </HostContext.Provider>
  );
}

/** The actions alone: for components that act on playback but do not show it. */
export function usePlaybackActions(): PlaybackActions {
  const ctx = useContext(ActionsContext);
  if (!ctx) throw new Error("usePlaybackActions must be used inside PlaybackProvider");
  return ctx;
}

export function usePlayback(): PlaybackApi {
  const ctx = useContext(PlaybackContext);
  if (!ctx) throw new Error("usePlayback must be used inside PlaybackProvider");
  return ctx;
}

/** Used by SpotifyEmbedSlot to hand its element to the provider. */
export function useEmbedHostRegistration(): (el: HTMLElement | null) => void {
  const ctx = useContext(HostContext);
  if (!ctx) throw new Error("SpotifyEmbedSlot must be used inside PlaybackProvider");
  return ctx;
}
