import type { RefObject } from "react";

/**
 * Lets other parts of the page (the now-playing bar) move focus to the player's play key
 * without reaching into the stage's DOM. The stage registers the ref of the key while it is
 * mounted.
 */
let playKey: RefObject<HTMLElement | null> | null = null;

export function registerPlayKey(ref: RefObject<HTMLElement | null> | null): void {
  playKey = ref;
}

/** Focus the play key without scrolling; does nothing if the stage is not mounted. */
export function focusPlayKey(): void {
  playKey?.current?.focus({ preventScroll: true });
}
