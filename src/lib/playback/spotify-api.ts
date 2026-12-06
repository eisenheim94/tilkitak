import { ENGINE_TIMEOUT_MS } from "./types";

/**
 * Whether the "previous" key may be offered in Spotify modes. It relies on the
 * controller's restart(). Measured in headless Chromium: restart() starts the
 * whole album over from its first track instead of the current song (on the
 * first track it does restart the song), so the key is not offered.
 */
export const SPOTIFY_PREV_SUPPORTED = false;

const IFRAME_API_SRC = "https://open.spotify.com/embed/iframe-api/v1";

export interface SpotifyPlaybackUpdate {
  isPaused: boolean;
  isBuffering: boolean;
  /** Milliseconds. */
  duration: number;
  /** Milliseconds. */
  position: number;
  playingURI: string;
}

export interface SpotifyPlaybackStarted {
  playingURI: string;
}

export interface SpotifyEventMap {
  ready: undefined;
  playback_started: SpotifyPlaybackStarted;
  playback_update: SpotifyPlaybackUpdate;
}

export interface SpotifyController {
  loadUri(uri: string): void;
  play(): void;
  pause(): void;
  resume(): void;
  togglePlay(): void;
  /** Seconds. */
  seek(seconds: number): void;
  restart(): void;
  destroy(): void;
  addListener<K extends keyof SpotifyEventMap>(
    event: K,
    listener: (e: { data: SpotifyEventMap[K] }) => void,
  ): void;
}

export interface SpotifyControllerOptions {
  uri: string;
  width?: string | number;
  height?: string | number;
}

export interface SpotifyIFrameApi {
  createController(
    element: HTMLElement,
    options: SpotifyControllerOptions,
    callback: (controller: SpotifyController) => void,
  ): void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameApi) => void;
  }
}

let pending: Promise<SpotifyIFrameApi> | null = null;

/** Injects the Spotify script once and resolves with the iFrame API. */
export function loadSpotifyIframeApi(): Promise<SpotifyIFrameApi> {
  if (pending) return pending;
  const attempt = new Promise<SpotifyIFrameApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = (reason: string) => {
      window.clearTimeout(timer);
      script.remove();
      pending = null;
      reject(new Error(reason));
    };
    const timer = window.setTimeout(() => fail("Spotify iFrame API timed out"), ENGINE_TIMEOUT_MS);
    window.onSpotifyIframeApiReady = (api) => {
      window.clearTimeout(timer);
      resolve(api);
    };
    script.src = IFRAME_API_SRC;
    script.async = true;
    script.onerror = () => fail("Spotify iFrame API failed to load");
    document.body.appendChild(script);
  });
  pending = attempt;
  return attempt;
}
