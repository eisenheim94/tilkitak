/**
 * The platter's motion, one frame at a time, with no DOM, so it can be tested. The player's
 * frame loop calls it and writes the angle to the spinning element.
 *
 * `omega` is the share of full speed (0 to 1). It eases toward 1 while playing and toward 0
 * otherwise, a little faster up than down. Under reduced motion, and while the well is empty
 * (`held`: a flying copy of the record is on its way in), the platter does not turn at all: it
 * stops at once and keeps its angle, so the copy lands exactly on the record and the record then
 * starts from rest.
 */

export interface SpinState {
  /** Degrees, 0 to 360. */
  angle: number;
  /** Share of full speed, 0 to 1. */
  omega: number;
}

export interface SpinInput {
  playing: boolean;
  reduced: boolean;
  held: boolean;
  /** Full speed in degrees per second. */
  degPerSec: number;
}

const SPIN_UP = 1.9;
const SPIN_DOWN = 1.3;
const SETTLE = 0.003;

function targetOf(input: SpinInput): number {
  return input.playing && !input.reduced && !input.held ? 1 : 0;
}

/** One frame of `dt` seconds. */
export function stepSpin(s: SpinState, input: SpinInput, dt: number): SpinState {
  const target = targetOf(input);
  let omega = s.omega;
  if (input.reduced || input.held) {
    omega = target;
  } else {
    const rate = target > omega ? SPIN_UP : SPIN_DOWN;
    omega += (target - omega) * Math.min(1, dt * rate * 2);
    if (Math.abs(target - omega) < SETTLE) omega = target;
  }
  const angle = omega === 0 ? s.angle : (s.angle + omega * input.degPerSec * dt) % 360;
  return { angle, omega };
}

/** Whether the frame loop has anything left to do. */
export function isSpinBusy(s: SpinState, input: SpinInput): boolean {
  return targetOf(input) > 0 || s.omega > 0;
}
