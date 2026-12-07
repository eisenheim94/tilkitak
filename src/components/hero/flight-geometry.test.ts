import { describe, expect, it } from "vitest";
import {
  aboutOrigin,
  applyLayerOffset,
  flightFrames,
  frameTransform,
  lightFrames,
  sleeveClearShift,
  IDENTITY,
  multiply,
  placeFromChain,
  projectPlanePoint,
  recordExtent,
  removeLayerOffset,
  shortAngle,
  type ChainLink,
  type FlightSpec,
  type Matrix4,
  type Perspective,
  type Rect,
} from "./flight-geometry";

const rad = (deg: number) => (deg * Math.PI) / 180;
// Column-major, as CSS matrix3d: the same turns CSS rotateX and rotateZ make.
const rotateZ = (deg: number): Matrix4 => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
};
const rotateX = (deg: number): Matrix4 => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
};

const SIDE = 276;
const centre = [SIDE / 2, SIDE / 2, 0] as const;
const noPerspective: Perspective = { distance: null, origin: [0, 0] };

/** The bounding box of the plane's square as the browser would report it. */
function squareBox(chain: ChainLink[], perspective: Perspective): Rect {
  const corners = [
    projectPlanePoint(chain, perspective, 0, 0),
    projectPlanePoint(chain, perspective, SIDE, 0),
    projectPlanePoint(chain, perspective, SIDE, SIDE),
    projectPlanePoint(chain, perspective, 0, SIDE),
  ];
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  return {
    left: Math.min(...xs) + 100,
    top: Math.min(...ys) + 50,
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
}

const link = (matrix: Matrix4): ChainLink => ({ matrix: aboutOrigin(matrix, centre), left: 0, top: 0 });

describe("placeFromChain", () => {
  it("gives a plane turned 30 degrees in its plane a record as wide as the circle", () => {
    const chain = [link(rotateZ(30))];
    const real = squareBox(chain, noPerspective);
    // The square's own box is wider than the record: that is the mistake being avoided.
    expect(real.width).toBeCloseTo(SIDE * (Math.cos(rad(30)) + Math.sin(rad(30))), 3);
    const placed = placeFromChain(chain, noPerspective, SIDE, real);
    expect(placed).not.toBeNull();
    const { w, h } = recordExtent(placed!);
    expect(w).toBeCloseTo(SIDE, 3);
    expect(h).toBeCloseTo(SIDE, 3);
    // A turn keeps the sides perpendicular and equal.
    expect(Math.hypot(placed!.ux, placed!.uy)).toBeCloseTo(SIDE, 3);
    expect(placed!.ux * placed!.vx + placed!.uy * placed!.vy).toBeCloseTo(0, 3);
  });

  it("squashes the height by cos 54 degrees for a tilt about the horizontal axis", () => {
    const chain = [link(rotateX(54))];
    const real = squareBox(chain, noPerspective);
    const placed = placeFromChain(chain, noPerspective, SIDE, real)!;
    const { w, h } = recordExtent(placed);
    expect(w).toBeCloseTo(SIDE, 3);
    expect(h).toBeCloseTo(SIDE * Math.cos(rad(54)), 3);
    expect(h / w).toBeCloseTo(Math.cos(rad(54)), 5);
  });

  it("handles the player's turn then tilt: a record as wide as the circle inside a much wider box", () => {
    // rotateX(54) rotateZ(30): the turn is applied first, as in CSS.
    const chain = [link(multiply(rotateX(54), rotateZ(30)))];
    const real = squareBox(chain, noPerspective);
    expect(real.width).toBeGreaterThan(SIDE * 1.3);
    const { w, h } = recordExtent(placeFromChain(chain, noPerspective, SIDE, real)!);
    expect(w).toBeCloseTo(SIDE, 3);
    expect(h).toBeCloseTo(SIDE * Math.cos(rad(54)), 3);
  });

  it("scales the model to the measured box and puts the centre of the plane inside it", () => {
    const chain = [link(rotateX(54))];
    const model = squareBox(chain, noPerspective);
    // The same square, seen after a layer has scaled it by 0.5 and moved it.
    const real = { left: 400, top: 300, width: model.width / 2, height: model.height / 2 };
    const placed = placeFromChain(chain, noPerspective, SIDE, real)!;
    expect(recordExtent(placed).w).toBeCloseTo(SIDE / 2, 3);
    expect(placed.cx).toBeCloseTo(real.left + real.width / 2, 3);
  });

  it("returns null for a plane with no size", () => {
    expect(placeFromChain([link(IDENTITY)], noPerspective, 0, { left: 0, top: 0, width: 1, height: 1 })).toBeNull();
  });
});

describe("layer offset", () => {
  it("removing the offset inverts applying it", () => {
    const placement = { cx: 300, cy: 420, ux: 200, uy: 20, vx: -10, vy: 120 };
    const restCentre = { x: 540, y: 600 };
    const layer = { k: 0.96, tx: 122, ty: 175 };
    const moved = applyLayerOffset(placement, restCentre, layer);
    expect(moved.ux).toBeCloseTo(placement.ux * 0.96, 6);
    const back = removeLayerOffset(moved, { x: restCentre.x + layer.tx, y: restCentre.y + layer.ty }, layer);
    for (const key of Object.keys(placement) as (keyof typeof placement)[]) {
      expect(back[key]).toBeCloseTo(placement[key], 6);
    }
  });
});

describe("shortAngle", () => {
  it("takes the short way round", () => {
    expect(shortAngle(350 - 10)).toBe(-20);
    expect(shortAngle(10 - 350)).toBe(20);
    expect(shortAngle(0)).toBe(0);
    expect(shortAngle(180)).toBe(180);
    expect(shortAngle(-180)).toBe(180);
    expect(shortAngle(725)).toBeCloseTo(5, 9);
  });

  it("makes a label at 350 degrees reach 10 degrees through 20 degrees, not 340", () => {
    const spec: FlightSpec = {
      from: { cx: 0, cy: 0, ux: 100, uy: 0, vx: 0, vy: 100 },
      to: { cx: 0, cy: 0, ux: 100, uy: 0, vx: 0, vy: 100 },
      fromAngle: 350,
      toAngle: 10,
      fromOpacity: 1,
    };
    expect(flightFrames(spec).start).toContain("rotate(-10.00deg)");
    expect(flightFrames({ ...spec, fromAngle: 10, toAngle: 350 }).start).toContain("rotate(370.00deg)");
  });
});

describe("frameTransform", () => {
  it("centres a circle of the given size on the placement and fills the matrix per pixel of the circle", () => {
    const text = frameTransform({ cx: 300, cy: 200, ux: 150, uy: 0, vx: 0, vy: 75 }, 300, 12.5);
    expect(text).toBe("translate(150.00px, 50.00px) matrix(0.50000, 0.00000, 0.00000, 0.25000, 0, 0) rotate(12.50deg)");
  });
});

describe("sleeveClearShift", () => {
  it("takes the sleeve's right edge a small gap short of the record's left edge", () => {
    // a 300 px sleeve, the record's left edge 117 px in from the sleeve's: shift until the sleeve ends at 108 px
    expect(sleeveClearShift(300, 117)).toBeCloseTo(-192, 9);
    expect(sleeveClearShift(200, 0)).toBeCloseTo(-206, 9);
  });
});

describe("lightFrames", () => {
  const spec: FlightSpec = {
    from: { cx: 0, cy: 0, ux: 100, uy: 0, vx: 0, vy: 100 },
    to: { cx: 50, cy: 50, ux: 80, uy: 0, vx: 0, vy: 40 },
    fromAngle: 350,
    toAngle: 10,
    fromOpacity: 1,
  };
  const angleIn = (transform: string) => Number(/rotate\((-?[\d.]+)deg\)\s*$/.exec(transform)?.[1]);

  it("fades the shelf's light out and the platter's light in", () => {
    const { sheen, glare } = lightFrames(spec);
    expect(sheen.map((k) => k.opacity)).toEqual([1, 0]);
    expect(glare.map((k) => k.opacity)).toEqual([0, 1]);
  });

  it("turns the platter's light against the label, so it stays still in the plane at both ends", () => {
    const { start, end } = flightFrames(spec);
    const { glare } = lightFrames(spec);
    expect(angleIn(glare[0].transform) + angleIn(start)).toBe(0);
    expect(angleIn(glare[1].transform) + angleIn(end)).toBe(0);
  });
});
