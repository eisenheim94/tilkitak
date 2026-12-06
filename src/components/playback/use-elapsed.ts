"use client";

import { useCallback, useSyncExternalStore } from "react";
import { elapsedMs } from "@/lib/playback/reducer";
import { usePlayback } from "./playback-provider";

const TICK_MS = 250;

/** Elapsed time of the current record. Re-renders about four times a second while playing. */
export function useElapsedMs(): number {
  const { state } = usePlayback();
  const playing = state.status === "playing";

  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!playing) return () => {};
      const id = window.setInterval(onChange, TICK_MS);
      return () => window.clearInterval(id);
    },
    [playing],
  );

  // Quantised while playing so the snapshot is stable between ticks.
  const getSnapshot = () =>
    playing
      ? Math.floor(elapsedMs(state, performance.now()) / TICK_MS) * TICK_MS
      : elapsedMs(state, 0);

  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}
