import { describe, expect, it } from "vitest";
import { isSpinBusy, stepSpin, type SpinInput, type SpinState } from "./platter-spin";

const DT = 1 / 60;
const PLAYING: SpinInput = { playing: true, reduced: false, held: false, degPerSec: 200 };

function run(s: SpinState, input: SpinInput, seconds: number): SpinState {
  for (let t = 0; t < seconds; t += DT) s = stepSpin(s, input, DT);
  return s;
}

describe("stepSpin", () => {
  it("spins up gradually from rest while playing", () => {
    const first = stepSpin({ angle: 0, omega: 0 }, PLAYING, DT);
    expect(first.omega).toBeGreaterThan(0);
    expect(first.omega).toBeLessThan(0.1);
    expect(run({ angle: 0, omega: 0 }, PLAYING, 3).omega).toBe(1);
  });

  it("coasts down when not playing", () => {
    const first = stepSpin({ angle: 0, omega: 1 }, { ...PLAYING, playing: false }, DT);
    expect(first.omega).toBeLessThan(1);
    expect(first.omega).toBeGreaterThan(0.9);
    expect(first.angle).toBeGreaterThan(0);
  });

  it("holds the platter still while the well is empty, even if it was turning", () => {
    const s = run({ angle: 42, omega: 1 }, { ...PLAYING, held: true }, 2);
    expect(s).toEqual({ angle: 42, omega: 0 });
  });

  it("starts from rest at the held angle once the record is in the well", () => {
    const held = run({ angle: 42, omega: 1 }, { ...PLAYING, held: true }, 1);
    const next = stepSpin(held, PLAYING, DT);
    expect(next.omega).toBeLessThan(0.1);
    expect(next.angle - 42).toBeLessThan(0.5);
  });

  it("does not turn under reduced motion", () => {
    expect(run({ angle: 10, omega: 0 }, { ...PLAYING, reduced: true }, 1)).toEqual({ angle: 10, omega: 0 });
  });

  it("keeps the angle within one turn", () => {
    const s = run({ angle: 0, omega: 1 }, PLAYING, 5);
    expect(s.angle).toBeGreaterThanOrEqual(0);
    expect(s.angle).toBeLessThan(360);
  });
});

describe("isSpinBusy", () => {
  it("is busy while playing or while still turning", () => {
    expect(isSpinBusy({ angle: 0, omega: 0 }, PLAYING)).toBe(true);
    expect(isSpinBusy({ angle: 0, omega: 0.5 }, { ...PLAYING, playing: false })).toBe(true);
  });

  it("rests when stopped, and while the well is empty", () => {
    expect(isSpinBusy({ angle: 0, omega: 0 }, { ...PLAYING, playing: false })).toBe(false);
    expect(isSpinBusy({ angle: 0, omega: 0 }, { ...PLAYING, held: true })).toBe(false);
  });
});
