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

  it("counts a zero delta as activity and changes nothing else", () => {
    const r = feedWheel({ ...initialWheelGesture, acc: 20, lastAt: 1000 }, 0, 1100);
    expect(r.step).toBe(0);
    expect(r.g).toEqual({ ...initialWheelGesture, acc: 20, lastAt: 1100 });
  });

  describe("real trackpad streams", () => {
    /** Geometric decay from `from` down to under 1, then a quiet run of 1s. */
    const decay = (from: number, k = 0.85) => {
      const out: number[] = [];
      for (let v = from * k; v >= 1; v *= k) out.push(v);
      return [...out, ...Array.from({ length: 10 }, () => 1)];
    };

    it("steps once for a fast flick that keeps rising after the threshold", () => {
      const flick = [8, 22, 48, 85, 110, 96, 80, 66, 54, 44, 36, 29, 24, 19, 15, 12, 9, 7, 5, 4, 3, 2, 2, 1, 1];
      expect(play(flick).steps).toEqual([1]);
    });

    it("steps once for a flick that rises to 90", () => {
      expect(play([5, 15, 35, 60, 80, 90, ...decay(90)]).steps).toEqual([1]);
    });

    it("steps once for a slow drag with varied deltas", () => {
      const cycle = [4, 9, 15, 7, 12, 5, 14, 6];
      const drag = Array.from({ length: 75 }, (_, i) => cycle[i % cycle.length]);
      expect(play(drag).steps).toEqual([1]);
    });

    it("steps once for a steady drag", () => {
      expect(play(Array.from({ length: 75 }, () => 8)).steps).toEqual([1]);
    });

    it("steps once when one sample in the tail is larger", () => {
      const s = swipe();
      s.splice(14, 0, 15); // right after the tail reached 4
      expect(s[13]).toBe(4);
      expect(play(s).steps).toEqual([1]);
    });

    it("steps once when the browser merges two samples into one", () => {
      const s: number[] = [];
      for (let i = 0; i < 70; i++) s.push(60 * 0.95 ** i);
      const i = s.findIndex((v) => v < 30.5);
      s.splice(i, 2, s[i] + s[i + 1]);
      expect(play(s).steps).toEqual([1]);
    });

    it("takes no extra step from a jittery tail", () => {
      const jitter = [3, 5, 2, 6, 4, 1, 5, 3];
      const tail = Array.from({ length: 40 }, (_, i) => jitter[i % jitter.length]);
      expect(play([...swipe().slice(0, 19), ...tail]).steps).toEqual([1]);
    });

    it("still counts a genuine second swipe during inertia", () => {
      const first = [4, 12, 30, 45, 38, 30, 24, 19, 15, 12, 9, 7, 5, 4, 3, 3, 2];
      const second = [6, 14, 28, 44, 40, 33, ...decay(33)];
      expect(play([...first, ...second]).steps).toEqual([1, 1]);
    });

    it("still counts a genuine reversal", () => {
      const first = [4, 12, 30, 45, 38, 30, 24, 19, 15, 12, 9, 7, 5, 4, 3, 2, 2, 1, 1];
      const back = [-10, -24, -40, -30, ...decay(30).map((d) => -d)];
      expect(play([...first, ...back]).steps).toEqual([1, -1]);
    });

    it("steps once when one sample mid-decay drops to 1", () => {
      const s = swipe();
      expect(s[7]).toBe(19);
      s.splice(8, 0, 1); // a dropout where the stream is near 20
      expect(play(s).steps).toEqual([1]);
    });

    it("steps once when one sample mid-decay drops to 3", () => {
      const s = swipe();
      s.splice(8, 0, 3);
      expect(play(s).steps).toEqual([1]);
    });

    it("steps once when two samples of 15 appear in the tail", () => {
      const s = swipe();
      expect(s[13]).toBe(4);
      s.splice(14, 0, 15, 15);
      expect(play(s).steps).toEqual([1]);
    });

    it("does not treat a stream of zeros as quiet", () => {
      const zeros = Array.from({ length: 10 }, () => 0);
      expect(play([4, 12, 30, 45, ...zeros, 3, 2, 2, 1]).steps).toEqual([1]);
      // 160 ms of zeros, then a tail big enough to make a step if the gesture had ended
      expect(play([4, 12, 30, 45, ...zeros, 38, 30, 24, 19, 15, 12, 9, 7, 5, 4]).steps).toEqual([1]);
    });

    it("takes the peak of a new swipe from the larger sample of its first two", () => {
      const first = [4, 12, 30, 45, 38, 30, 24, 19, 15, 12, 9, 7, 5, 4, 3, 3, 2];
      const r = play([...first, 44, 30]);
      expect(r.steps).toEqual([1, 1]);
      expect(r.g.peak).toBe(44);
    });
  });
});
