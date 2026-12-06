// One trackpad swipe, one step. A two-finger swipe on a trackpad keeps sending wheel events
// for about a second after the fingers lift (inertia), so a plain "step every time the sum
// passes a threshold" fires twice. After a step the gesture is locked: further samples are
// ignored until the stream stops, or clearly starts a new swipe.

export interface WheelGesture {
  /** Signed sum of the horizontal deltas of this gesture. Kept after a step, for its sign. */
  acc: number;
  /** Time of the last sample, ms. */
  lastAt: number;
  /** Absolute delta of the last sample. */
  lastAbs: number;
  /** A step has been taken in this gesture. */
  locked: boolean;
  /** Largest absolute delta seen since the lock. */
  peak: number;
  /** Smallest absolute delta seen since the lock, the bottom of the decay. */
  valley: number;
}

export const initialWheelGesture: WheelGesture = {
  acc: 0,
  lastAt: 0,
  lastAbs: 0,
  locked: false,
  peak: 0,
  valley: 0,
};

/** Sum of deltas that makes a step. */
export const WHEEL_THRESHOLD = 50;
/** No sample for this long ends a gesture, ms. */
export const WHEEL_QUIET_MS = 120;
/** An opposite-signed sample at least this big starts a new swipe. */
export const WHEEL_REVERSAL_MIN = 8;
/** A locked stream that rises above `valley * RISE_FACTOR + RISE_MARGIN` is a new swipe. */
const RISE_FACTOR = 1.5;
const RISE_MARGIN = 8;

/** Feeds one horizontal wheel sample; returns the new state and the step to take (-1, 0 or 1). */
export function feedWheel(
  g: WheelGesture,
  deltaX: number,
  now: number,
): { g: WheelGesture; step: -1 | 0 | 1 } {
  if (deltaX === 0) return { g, step: 0 };
  const abs = Math.abs(deltaX);

  // A pause ends the gesture.
  let cur: WheelGesture =
    now - g.lastAt > WHEEL_QUIET_MS ? { ...initialWheelGesture } : g;

  if (cur.locked) {
    const reversed = Math.sign(deltaX) !== Math.sign(cur.acc) && abs >= WHEEL_REVERSAL_MIN;
    const rising = abs > cur.valley * RISE_FACTOR + RISE_MARGIN;
    if (!reversed && !rising) {
      return {
        g: {
          ...cur,
          lastAt: now,
          lastAbs: abs,
          peak: Math.max(cur.peak, abs),
          valley: Math.min(cur.valley, abs),
        },
        step: 0,
      };
    }
    // A new swipe: start counting from this sample.
    cur = { ...initialWheelGesture };
  }

  // A reversal before the threshold also starts over.
  const acc = Math.sign(deltaX) !== Math.sign(cur.acc) && cur.acc !== 0 ? deltaX : cur.acc + deltaX;
  if (Math.abs(acc) > WHEEL_THRESHOLD) {
    return {
      g: { acc, lastAt: now, lastAbs: abs, locked: true, peak: abs, valley: abs },
      step: acc > 0 ? 1 : -1,
    };
  }
  return {
    g: { acc, lastAt: now, lastAbs: abs, locked: false, peak: 0, valley: 0 },
    step: 0,
  };
}
