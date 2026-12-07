/**
 * Where a record is on screen, for the shelf to player flight. A record lies in perspective
 * (tilted in the cascade, turned and tilted again in the player), so its box says little: the
 * bounding box of its square plane is much wider than the round record in it. What the flying
 * copy needs is the record's own shape. This file reads the DOM; the arithmetic is in
 * flight-geometry.ts.
 */

import {
  aboutOrigin,
  IDENTITY,
  placeFromChain,
  removeLayerOffset,
  sleeveExitShift,
  type ChainLink,
  type FlightSpec,
  type Matrix4,
  type Placement,
} from "./flight-geometry";

/** A failed measurement lands the record at the wrong size, silently: say so while developing. */
export function warnFlight(reason: string): void {
  if (process.env.NODE_ENV !== "production") {
    console.warn(`[record flight] ${reason}`);
  }
}

const px = (value: string) => value.split(" ").map((v) => Number.parseFloat(v) || 0);

/** An element's transform about its own transform-origin, as 16 numbers. */
function matrixOf(el: Element): Matrix4 {
  const style = getComputedStyle(el);
  const [ox = 0, oy = 0, oz = 0] = px(style.transformOrigin);
  const t = style.transform === "none" ? IDENTITY : Array.from(new DOMMatrix(style.transform).toFloat64Array());
  return aboutOrigin(t, [ox, oy, oz]);
}

/** The turn of an element's own transform in its plane, in degrees. */
function angleOf(el: Element | null): number {
  if (!el) return 0;
  const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
  return (Math.atan2(m.b, m.a) * 180) / Math.PI;
}

/**
 * The record on screen, in viewport coordinates. `shape` is the square element that is the
 * record's plane (the platter's wrapper, or a slide's disc).
 *
 * The square's real bounding box is measured, and it already includes whatever the layers
 * around it are doing (a slide-in, a scale). The record's shape inside it is found with a model
 * of the chain that draws it: the transform of the shape and of each ancestor up to the one
 * inside the element that sets the perspective, then that perspective.
 *
 * Every element in the chain must be positioned in its parent, so that offsetLeft and
 * offsetTop are offsets within the parent; otherwise the square's own box is returned (which is
 * too wide, so it is reported).
 */
function placeRecord(shape: HTMLElement, name: string): Placement {
  const real = shape.getBoundingClientRect();
  const boxOnly = (reason: string): Placement => {
    warnFlight(`${name}: ${reason}; using the bounding box of the square, so the record will be too large`);
    return {
      cx: real.left + real.width / 2,
      cy: real.top + real.height / 2,
      ux: real.width,
      uy: 0,
      vx: 0,
      vy: real.height,
    };
  };

  const elements: HTMLElement[] = [];
  let el: HTMLElement | null = shape;
  while (el?.parentElement && getComputedStyle(el.parentElement).perspective === "none") {
    if (el.offsetParent !== el.parentElement) return boxOnly("an element in the chain is not positioned in its parent");
    elements.push(el);
    el = el.parentElement;
  }
  const view = el?.parentElement;
  if (!el || !view) return boxOnly("no ancestor sets a perspective");
  if (el.offsetParent !== view) return boxOnly("the element under the perspective is not positioned in it");
  elements.push(el);

  const chain: ChainLink[] = elements.map((link) => ({
    matrix: matrixOf(link),
    left: link.offsetLeft,
    top: link.offsetTop,
  }));
  const viewStyle = getComputedStyle(view);
  const distance = Number.parseFloat(viewStyle.perspective);
  const [vx = 0, vy = 0] = px(viewStyle.perspectiveOrigin);

  const placed = placeFromChain(
    chain,
    { distance: Number.isFinite(distance) ? distance : null, origin: [vx, vy] },
    shape.offsetWidth,
    real,
  );
  return placed ?? boxOnly("the modelled square has no size");
}

/**
 * Puts the record group of a sleeved slide where the record has left its sleeve, runs `measure`,
 * and puts it back, all before the next paint. Returns the measurement and the group's two
 * transforms, for the real record's slide out of the sleeve. The group's own transition is held
 * off while it moves and until the browser has seen it back in place, so putting it back starts
 * no transition (a transition would override the slide-out animation).
 */
function measureOutOfSleeve<T>(
  group: HTMLElement,
  measure: () => T,
): { result: T; exit: { from: string; to: string } } {
  const from = getComputedStyle(group).transform;
  const out = new DOMMatrix(from === "none" ? undefined : from);
  out.m41 = sleeveExitShift(group.parentElement?.offsetWidth ?? 0, group.offsetLeft);
  const to = out.toString();
  group.style.transition = "none";
  group.style.transform = to;
  const result = measure();
  group.style.removeProperty("transform");
  void getComputedStyle(group).transform;
  group.style.removeProperty("transition");
  return { result, exit: { from, to } };
}

/**
 * Measures both ends of the flight, in the stage's coordinates, or returns null when there is
 * nothing to fly (the shelf is not on screen, or a part is missing).
 *
 * The shelf end is the active slide's record, the well end the record at rest on the platter.
 * The player layer is still sliding in at this moment, so its current offset and scale are taken
 * out to get the place the record will rest in.
 */
export function measureFlight(
  stage: HTMLElement,
  slide: HTMLElement,
  disc: HTMLElement,
): FlightSpec | null {
  const slideRect = slide.getBoundingClientRect();
  if (slideRect.width === 0 || slideRect.bottom <= 0 || slideRect.top >= window.innerHeight) {
    return null;
  }

  const slideDisc = slide.querySelector<HTMLElement>(".dcc-disc");
  if (!slideDisc) warnFlight("the active slide has no .dcc-disc; measuring the slide itself");
  // A record in a sleeve is measured where it will be once it has slid out: the copy takes over there.
  const group = slide.querySelector<HTMLElement>(".dcc-rec");
  const sleeved = group !== null && slideDisc !== null && slide.querySelector(".dcc-sleeve") !== null;
  const shelf = sleeved
    ? measureOutOfSleeve(group, () => placeRecord(slideDisc, "shelf record"))
    : { result: placeRecord(slideDisc ?? slide, "shelf record"), exit: undefined };
  const from = shelf.result;
  let to = placeRecord(disc, "platter");

  const layer = stage.querySelector<HTMLElement>(".st-player");
  if (!layer) {
    warnFlight("no .st-player layer; the well's position is taken as it is, mid slide-in");
  } else {
    const m = new DOMMatrixReadOnly(getComputedStyle(layer).transform);
    const rect = layer.getBoundingClientRect();
    to = removeLayerOffset(
      to,
      { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
      { k: m.a || 1, tx: m.e, ty: m.f },
    );
  }

  const cascade = slide.closest(".st-cascade");
  const fromOpacity = cascade ? Number.parseFloat(getComputedStyle(cascade).opacity) : 1;

  const s = stage.getBoundingClientRect();
  const inStage = (p: Placement): Placement => ({ ...p, cx: p.cx - s.left, cy: p.cy - s.top });
  return {
    from: inStage(from),
    to: inStage(to),
    // The record's roll and its idle turn: the label's angle in its plane.
    fromAngle: angleOf(slide.querySelector(".dcc-roll")) + angleOf(slide.querySelector(".dcc-idle")),
    toAngle: angleOf(disc.firstElementChild),
    fromOpacity: Number.isFinite(fromOpacity) ? fromOpacity : 1,
    sleeveExit: shelf.exit,
  };
}
