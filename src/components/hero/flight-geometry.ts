/**
 * The arithmetic of the record's flight, with no DOM reads, so it can be tested. The DOM side
 * (reading matrices, offsets and rectangles) is in measure-flight.ts.
 */

/** A 4 x 4 matrix as 16 numbers, column-major, the order of CSS `matrix3d`. */
export type Matrix4 = readonly number[];

/**
 * A record's place on screen: the centre of its plane, and the screen vectors of the plane's
 * two sides (u along its x axis, v along its y axis). The record is the circle inscribed in the
 * parallelogram these span, so the pair holds its size, its squash and its slant at once.
 */
export interface Placement {
  cx: number;
  cy: number;
  ux: number;
  uy: number;
  vx: number;
  vy: number;
}

export interface FlightSpec {
  /** Where the chosen record is on the shelf. */
  from: Placement;
  /** Where the record rests in the player's well. */
  to: Placement;
  /** The label's angle in its plane on the shelf, in degrees. */
  fromAngle: number;
  /** The platter's angle in the well, in degrees. */
  toAngle: number;
  /** How opaque the shelf's cascade is at the moment the copy takes off (1 unless a transition is running). */
  fromOpacity: number;
  /**
   * The record sits in a sleeve on the shelf: before the copy takes over, the record holds still and
   * the sleeve slides off it to the left, from the sleeve's transform `from` to `to` (CSS transforms).
   * Absent: there is no sleeve, and the copy takes off at once. Either way `from` above is where the
   * record is now.
   */
  sleeveExit?: { from: string; to: string };
}

/** The gap between a sleeve's right edge and its record once the sleeve is off, as a share of the sleeve. */
export const SLEEVE_GAP = 0.03;

/**
 * The sleeve's shift along its x axis, in pixels (negative: to the left), at which it has come off
 * its record: its right edge one small gap short of the record's left edge (`recordLeft`, measured
 * from where the sleeve's left edge is at rest).
 */
export function sleeveClearShift(sleeveWidth: number, recordLeft: number): number {
  return recordLeft - sleeveWidth * (1 + SLEEVE_GAP);
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const IDENTITY: Matrix4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** The product a * b (b is applied first). */
export function multiply(a: Matrix4, b: Matrix4): Matrix4 {
  const out: number[] = new Array(16).fill(0);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[col * 4 + k];
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

export function translation(x: number, y: number, z: number): Matrix4 {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
}

/** A transform applied about a point: translate(o) * m * translate(-o), the way CSS applies transform-origin. */
export function aboutOrigin(m: Matrix4, origin: readonly [number, number, number]): Matrix4 {
  const [x, y, z] = origin;
  return multiply(multiply(translation(x, y, z), m), translation(-x, -y, -z));
}

export function transformPoint(m: Matrix4, [x, y, z]: readonly [number, number, number]): [number, number, number] {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [
    (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
    (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
    (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
  ];
}

/** One element in the chain from the record's plane up to the element inside the perspective one. */
export interface ChainLink {
  /** The element's transform about its origin. */
  matrix: Matrix4;
  /** The element's offset inside its parent (offsetLeft, offsetTop). */
  left: number;
  top: number;
}

export interface Perspective {
  /** The perspective distance, or null for none. */
  distance: number | null;
  origin: readonly [number, number];
}

/** Where a point of the plane (in the plane's own pixels) ends up, before the layers around the chain. */
export function projectPlanePoint(
  chain: readonly ChainLink[],
  perspective: Perspective,
  x: number,
  y: number,
): [number, number] {
  let p: [number, number, number] = [x, y, 0];
  for (const link of chain) {
    const moved = transformPoint(link.matrix, p);
    p = [moved[0] + link.left, moved[1] + link.top, moved[2]];
  }
  const [vx, vy] = perspective.origin;
  const d = perspective.distance;
  const k = d !== null && Number.isFinite(d) ? d / (d - p[2]) : 1;
  return [vx + (p[0] - vx) * k, vy + (p[1] - vy) * k];
}

/**
 * The record's placement. The plane is a square of `side` pixels; `real` is the measured
 * bounding box of that square on screen. The same square is sent through the model to get the
 * scale from model to screen, and the plane's centre and one pixel steps along its axes give
 * the centre and the two side vectors. Null when the model has no size.
 */
export function placeFromChain(
  chain: readonly ChainLink[],
  perspective: Perspective,
  side: number,
  real: Rect,
): Placement | null {
  if (side <= 0) return null;
  const corners = [
    projectPlanePoint(chain, perspective, 0, 0),
    projectPlanePoint(chain, perspective, side, 0),
    projectPlanePoint(chain, perspective, side, side),
    projectPlanePoint(chain, perspective, 0, side),
  ];
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const modelW = Math.max(...xs) - Math.min(...xs);
  if (!(modelW > 0)) return null;
  const modelCx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const modelCy = (Math.max(...ys) + Math.min(...ys)) / 2;

  const k = real.width / modelW;
  const mid = side / 2;
  const c = projectPlanePoint(chain, perspective, mid, mid);
  const stepX = projectPlanePoint(chain, perspective, mid + 1, mid);
  const stepY = projectPlanePoint(chain, perspective, mid, mid + 1);
  return {
    cx: real.left + real.width / 2 + (c[0] - modelCx) * k,
    cy: real.top + real.height / 2 + (c[1] - modelCy) * k,
    ux: (stepX[0] - c[0]) * side * k,
    uy: (stepX[1] - c[1]) * side * k,
    vx: (stepY[0] - c[0]) * side * k,
    vy: (stepY[1] - c[1]) * side * k,
  };
}

/** The width and height of the record itself (the circle inscribed in the placement's parallelogram). */
export function recordExtent(p: Placement): { w: number; h: number } {
  return { w: Math.hypot(p.ux, p.vx), h: Math.hypot(p.uy, p.vy) };
}

/** A layer's own 2D transform: scale k about its centre, then translate by (tx, ty). */
export interface LayerOffset {
  k: number;
  tx: number;
  ty: number;
}

/** Where a placement ends up when its layer is scaled about `restCentre` (the centre of the layer at rest) and moved. */
export function applyLayerOffset(p: Placement, restCentre: { x: number; y: number }, l: LayerOffset): Placement {
  return {
    cx: (p.cx - restCentre.x) * l.k + restCentre.x + l.tx,
    cy: (p.cy - restCentre.y) * l.k + restCentre.y + l.ty,
    ux: p.ux * l.k,
    uy: p.uy * l.k,
    vx: p.vx * l.k,
    vy: p.vy * l.k,
  };
}

/**
 * The inverse of `applyLayerOffset`: where a placement measured inside a layer that is partway
 * through its slide-in will be once the layer rests. `offsetCentre` is the centre of the
 * layer's measured box (the rest centre plus the layer's translation).
 */
export function removeLayerOffset(p: Placement, offsetCentre: { x: number; y: number }, l: LayerOffset): Placement {
  const k = l.k || 1;
  const restX = offsetCentre.x - l.tx;
  const restY = offsetCentre.y - l.ty;
  return {
    cx: (p.cx - offsetCentre.x) / k + restX,
    cy: (p.cy - offsetCentre.y) / k + restY,
    ux: p.ux / k,
    uy: p.uy / k,
    vx: p.vx / k,
    vy: p.vy / k,
  };
}

/** Turn an angle to the equivalent one in (-180, 180], so the record takes the short way round. */
export function shortAngle(deg: number): number {
  const a = ((((deg + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
}

/** The copy's own size: the larger of the two ends' sides. */
export function copySize(spec: Pick<FlightSpec, "from" | "to">): number {
  return Math.ceil(
    Math.max(Math.hypot(spec.from.ux, spec.from.uy), Math.hypot(spec.to.ux, spec.to.uy)),
  );
}

/**
 * One end of the flight as a transform for a circle of `size` pixels with its origin at its
 * centre and its top left corner at the stage's top left: its centre, the matrix that turns the
 * circle's square into the record's parallelogram, and the label's own angle.
 */
export function frameTransform(p: Placement, size: number, angle: number): string {
  const m = [p.ux / size, p.uy / size, p.vx / size, p.vy / size].map((n) => n.toFixed(5)).join(", ");
  return (
    `translate(${(p.cx - size / 2).toFixed(2)}px, ${(p.cy - size / 2).toFixed(2)}px) ` +
    `matrix(${m}, 0, 0) rotate(${angle.toFixed(2)}deg)`
  );
}

/** The label's angle at both ends of the flight: it takes the short way round to the platter's angle. */
function flightAngles(spec: FlightSpec): { start: number; end: number } {
  return { start: spec.toAngle + shortAngle(spec.fromAngle - spec.toAngle), end: spec.toAngle };
}

/** The start and end transforms of a flight; the label takes the short way round to the platter's angle. */
export function flightFrames(spec: FlightSpec): { start: string; end: string } {
  const size = copySize(spec);
  const angle = flightAngles(spec);
  return {
    start: frameTransform(spec.from, size, angle.start),
    end: frameTransform(spec.to, size, angle.end),
  };
}

/**
 * The light on the copy, which changes over the flight from the shelf's to the platter's. On the
 * shelf the light is fixed to the record (VinylFace's sheen, at full strength there); in the well
 * it is fixed to the platter and the record turns under it. The sheen fades out; the platter's
 * light fades in and turns against the label, with the flight's timing, so it keeps still in the
 * record's plane and matches the real record when the copy lands.
 */
export function lightFrames(spec: FlightSpec): {
  sheen: { opacity: number }[];
  glare: { opacity: number; transform: string }[];
} {
  const angle = flightAngles(spec);
  const against = (deg: number) => `rotate(${(-deg).toFixed(2)}deg)`;
  return {
    sheen: [{ opacity: 1 }, { opacity: 0 }],
    glare: [
      { opacity: 0, transform: against(angle.start) },
      { opacity: 1, transform: against(angle.end) },
    ],
  };
}
