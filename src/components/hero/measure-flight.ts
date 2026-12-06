/**
 * Where a record is on screen, for the shelf to player flight. A record lies in perspective
 * (tilted in the cascade, turned and tilted again in the player), so its box says little: the
 * bounding box of its square plane is much wider than the round record in it. What the flying
 * copy needs is the record's own shape, and this file works it out.
 */

/**
 * A record's place on screen: the centre of its plane, and the screen vectors of the plane's
 * two sides (u along its x axis, v along its y axis). The record is the circle inscribed in the
 * parallelogram these span, so the pair holds its size, its squash and its slant at once.
 * Centre in the stage's padding box, or in the viewport before `inStage`.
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
}

const px = (value: string) => value.split(" ").map((v) => Number.parseFloat(v) || 0);

/** An element's transform about its own transform-origin, as one matrix. */
function aboutOrigin(el: Element): DOMMatrix {
  const style = getComputedStyle(el);
  const [ox = 0, oy = 0, oz = 0] = px(style.transformOrigin);
  const t = style.transform === "none" ? new DOMMatrix() : new DOMMatrix(style.transform);
  return new DOMMatrix().translate(ox, oy, oz).multiply(t).translate(-ox, -oy, -oz);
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
 * around it are doing (a slide-in, a scale). The record's shape inside it is found with a model:
 * a few points of the plane are sent through the chain that draws them, which is the transform
 * of the shape and of each ancestor up to the one inside the element that sets the perspective,
 * and then that perspective. The model's square gives the scale from model to screen; the
 * plane's centre and one pixel steps along its axes give the placement.
 *
 * Every element in the chain must be positioned in its parent, so that offsetLeft and
 * offsetTop are offsets within the parent; otherwise the square's own box is returned.
 */
function placeRecord(shape: HTMLElement): Placement {
  const real = shape.getBoundingClientRect();
  const boxOnly: Placement = {
    cx: real.left + real.width / 2,
    cy: real.top + real.height / 2,
    ux: real.width,
    uy: 0,
    vx: 0,
    vy: real.height,
  };

  const chain: HTMLElement[] = [];
  let el: HTMLElement | null = shape;
  while (el?.parentElement && getComputedStyle(el.parentElement).perspective === "none") {
    if (el.offsetParent !== el.parentElement) return boxOnly;
    chain.push(el);
    el = el.parentElement;
  }
  const view = el?.parentElement;
  if (!el || !view || el.offsetParent !== view) return boxOnly;
  chain.push(el);

  const matrices = chain.map(aboutOrigin);
  const viewStyle = getComputedStyle(view);
  const distance = Number.parseFloat(viewStyle.perspective);
  const [vx = 0, vy = 0] = px(viewStyle.perspectiveOrigin);

  const project = (x: number, y: number): [number, number] => {
    let p = new DOMPoint(x, y, 0);
    chain.forEach((link, i) => {
      const moved = matrices[i].transformPoint(p);
      p = new DOMPoint(moved.x + link.offsetLeft, moved.y + link.offsetTop, moved.z);
    });
    const k = Number.isFinite(distance) ? distance / (distance - p.z) : 1;
    return [vx + (p.x - vx) * k, vy + (p.y - vy) * k];
  };

  const side = shape.offsetWidth;
  const corners = [project(0, 0), project(side, 0), project(side, side), project(0, side)];
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const modelW = Math.max(...xs) - Math.min(...xs);
  if (modelW === 0 || side === 0) return boxOnly;
  const modelCx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const modelCy = (Math.max(...ys) + Math.min(...ys)) / 2;

  const k = real.width / modelW;
  const mid = side / 2;
  const c = project(mid, mid);
  const stepX = project(mid + 1, mid);
  const stepY = project(mid, mid + 1);
  return {
    cx: real.left + real.width / 2 + (c[0] - modelCx) * k,
    cy: real.top + real.height / 2 + (c[1] - modelCy) * k,
    ux: (stepX[0] - c[0]) * side * k,
    uy: (stepX[1] - c[1]) * side * k,
    vx: (stepY[0] - c[0]) * side * k,
    vy: (stepY[1] - c[1]) * side * k,
  };
}

/** The scale and offset of an element's own 2D transform (scale about the centre plus translate). */
function layerTransform(layer: Element): { k: number; tx: number; ty: number } {
  const m = new DOMMatrixReadOnly(getComputedStyle(layer).transform);
  return { k: m.a || 1, tx: m.e, ty: m.f };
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

  const from = placeRecord(slide.querySelector<HTMLElement>(".dcc-disc") ?? slide);
  let to = placeRecord(disc);

  const layer = stage.querySelector<HTMLElement>(".st-player");
  if (layer) {
    const { k, tx, ty } = layerTransform(layer);
    const rect = layer.getBoundingClientRect();
    const lx = rect.left + rect.width / 2;
    const ly = rect.top + rect.height / 2;
    to = {
      cx: (to.cx - lx) / k + lx - tx,
      cy: (to.cy - ly) / k + ly - ty,
      ux: to.ux / k,
      uy: to.uy / k,
      vx: to.vx / k,
      vy: to.vy / k,
    };
  }

  const s = stage.getBoundingClientRect();
  const inStage = (p: Placement): Placement => ({ ...p, cx: p.cx - s.left, cy: p.cy - s.top });
  return {
    from: inStage(from),
    to: inStage(to),
    // The record's roll and its idle turn: the label's angle in its plane.
    fromAngle: angleOf(slide.querySelector(".dcc-roll")) + angleOf(slide.querySelector(".dcc-idle")),
    toAngle: angleOf(disc.firstElementChild),
  };
}
