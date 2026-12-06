import { describe, expect, it } from "vitest";
import { feedWheel, initialWheelGesture, type WheelGesture } from "./wheel-step";

const DT = 16;

/** A macOS-style swipe: a quick rise, then inertia decaying to 1. About 70 samples. */
function swipe(): number[] {
  const head = [4, 12, 30, 45, 38, 30, 24, 19, 15, 12, 9, 7, 5, 4, 3, 2, 2, 1, 1];
  const tail = Array.from({ length: 50 }, () => 1);
  return [...head, ...tail];
}

/** Plays samples 16 ms apart from `start`. */
function play(samples: number[], start = 1000, g: WheelGesture = initialWheelGesture) {
  let t = start;
  const steps: number[] = [];
  for (const dx of samples) {
    const r = feedWheel(g, dx, t);
    g = r.g;
    if (r.step) steps.push(r.step);
    t += DT;
  }
  return { steps, g, end: t };
}

describe("feedWheel", () => {
  it("steps once for a swipe with inertia", () => {
    expect(play(swipe()).steps).toEqual([1]);
  });

  it("steps once, backwards, for the negated swipe", () => {
    expect(play(swipe().map((d) => -d)).steps).toEqual([-1]);
  });

  it("steps twice for two swipes with a 300 ms pause", () => {
    const first = play(swipe());
    const second = play(swipe(), first.end + 300, first.g);
    expect([...first.steps, ...second.steps]).toEqual([1, 1]);
  });

  it("steps twice when a second swipe starts during the first one's inertia", () => {
    const first = [4, 12, 30, 45, 38, 30, 24, 19, 15, 12, 9, 7, 5, 4, 3];
    const second = [3, 8, 16, 28, 40, 34, 26, 20, 14, 10, 6, 3, 2, 1];
    expect(play([...first, ...second]).steps).toEqual([1, 1]);
  });

  it("does not step on a slow drift", () => {
    const drift = Array.from({ length: 30 }, () => 1.5);
    expect(play(drift).steps).toEqual([]);
  });

  it("steps +1 then -1 on a reversal during inertia", () => {
    const first = [4, 12, 30, 45, 38, 30, 24, 19, 15, 12, 9, 7, 5, 4, 3, 2];
    const back = [-2, -6, -14, -30, -45, -38, -30, -24, -19, -15, -12, -9, -7, -5, -4, -3, -2, -1];
    expect(play([...first, ...back]).steps).toEqual([1, -1]);
  });

  it("ignores zero deltas", () => {
    const r = feedWheel(initialWheelGesture, 0, 1000);
    expect(r.step).toBe(0);
    expect(r.g).toBe(initialWheelGesture);
  });
});
