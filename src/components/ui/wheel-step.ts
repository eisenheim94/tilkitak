// One trackpad swipe, one step. A two-finger swipe on a trackpad keeps sending wheel events
// for about a second after the fingers lift (inertia), so a plain "step every time the sum
// passes a threshold" fires twice. After a step the gesture is locked and stays locked until
// the stream goes quiet, reverses, or decays and then rises again in the same direction.

export interface WheelGesture {
  /** Signed sum of the horizontal deltas of this gesture. Kept after a step, for its sign. */
  acc: number;
  /** Time of the last sample, ms. */
  lastAt: number;
  /** A step has been taken in this gesture. */
  locked: boolean;
  /** Highest absolute delta since the lock or since the previous peak. */
  peak: number;
  /**
   * Lowest level of the stream since the peak, where a level is the larger of two consecutive
   * absolute deltas, so one low sample cannot set it. Reset whenever a new peak is set.
   */
  valley: number;
  /** Absolute delta of the previous sample of a locked gesture. */
  prevAbs: number;
  /** Signed sum of the run of consecutive samples that look like a new swipe. */
  run: number;
  /** Length of that run. */
  runN: number;
}

export const initialWheelGesture: WheelGesture = {
  acc: 0,
  lastAt: 0,
  locked: false,
  peak: 0,
  valley: 0,
  prevAbs: 0,
  run: 0,
  runN: 0,
};

/** Sum of deltas that makes a step. */
export const WHEEL_THRESHOLD = 50;
/** No sample for this long ends a gesture, ms. */
export const WHEEL_QUIET_MS = 120;
/** An opposite-signed sample counts toward a reversal only at this size or more. */
export const WHEEL_REVERSAL_MIN = 8;
/** Consecutive samples needed to call a reversal or a new swipe. */
const RUN_NEEDED = 2;
/** The stream must fall to this share of its peak before a rise can be a new swipe. */
const DECAY_TO = 0.5;
/** A rise is a new swipe only above `valley * RISE_FACTOR + RISE_MARGIN`. */
const RISE_FACTOR = 1.5;
const RISE_MARGIN = 8;

/** Feeds one horizontal wheel sample; returns the new state and the step to take (-1, 0 or 1). */
export function feedWheel(
  g: WheelGesture,
  deltaX: number,
  now: number,
): { g: WheelGesture; step: -1 | 0 | 1 } {
  const abs = Math.abs(deltaX);

  // A pause ends the gesture.
  const cur: WheelGesture = now - g.lastAt > WHEEL_QUIET_MS ? initialWheelGesture : g;

  // A zero sample is activity (the stream is not quiet) and nothing else.
  if (deltaX === 0) return { g: { ...cur, lastAt: now }, step: 0 };

  if (cur.locked) {
    const same = Math.sign(deltaX) === Math.sign(cur.acc);
    const reversal = !same && abs >= WHEEL_REVERSAL_MIN;
    const rise =
      same && cur.valley <= cur.peak * DECAY_TO && abs > cur.valley * RISE_FACTOR + RISE_MARGIN;

    if (reversal || rise) {
      // Consecutive samples of one kind. A run of the other sign starts over.
      const continues = cur.runN > 0 && Math.sign(cur.run) === Math.sign(deltaX);
      const run = continues ? cur.run + deltaX : deltaX;
      const runN = continues ? cur.runN + 1 : 1;
      if (runN >= RUN_NEEDED) {
        // A new swipe: count only the samples that proved it, not the old gesture's tail.
        // The first sample of the run is the previous one, so the peak is the larger of the two.
        return accumulate({ ...initialWheelGesture, lastAt: now }, run, Math.max(abs, cur.prevAbs), abs, now);
      }
      return { g: { ...cur, lastAt: now, prevAbs: abs, run, runN }, step: 0 };
    }

    // Still the same gesture: follow its decay, never step.
    const next: WheelGesture = { ...cur, lastAt: now, prevAbs: abs, run: 0, runN: 0 };
    if (same) {
      if (abs > cur.peak) {
        next.peak = abs;
        next.valley = abs;
      } else {
        next.valley = Math.min(cur.valley, Math.max(abs, cur.prevAbs));
      }
    }
    return { g: next, step: 0 };
  }

  // Unlocked: a reversal before the threshold starts the sum over.
  const reversed = cur.acc !== 0 && Math.sign(deltaX) !== Math.sign(cur.acc);
  return accumulate(cur, reversed ? deltaX - cur.acc : deltaX, abs, abs, now);
}

/**
 * Adds `delta` to the sum of `cur`, and locks with a step when the threshold is passed.
 * `peak` is the highest delta so far in the new gesture, `abs` the latest one.
 */
function accumulate(
  cur: WheelGesture,
  delta: number,
  peak: number,
  abs: number,
  now: number,
): { g: WheelGesture; step: -1 | 0 | 1 } {
  const acc = cur.acc + delta;
  if (Math.abs(acc) > WHEEL_THRESHOLD) {
    return {
      g: { acc, lastAt: now, locked: true, peak, valley: abs, prevAbs: abs, run: 0, runN: 0 },
      step: acc > 0 ? 1 : -1,
    };
  }
  return { g: { ...initialWheelGesture, acc, lastAt: now }, step: 0 };
}
