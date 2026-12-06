"use client";

import { useLayoutEffect, useRef } from "react";
import { VinylFace } from "@/components/vinyl/vinyl-face";
import type { FlightSpec, Placement } from "./measure-flight";

interface FlyingVinylProps {
  spec: FlightSpec;
  cover: string;
  labelFocus?: { x: number; y: number; scale: number };
  /** The copy has reached the well. The real record is shown from here on. */
  onLand: () => void;
  /** The copy may be removed: the real record has been on screen for two frames. */
  onDone: () => void;
}

const FLIGHT_DELAY_MS = 80;
const FLIGHT_MS = 720;

/** Turn an angle to the equivalent one in (-180, 180], so the record takes the short way round. */
function shortAngle(deg: number): number {
  const a = ((((deg + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
}

/** The copy's own size: the larger of the two ends' sides. */
const sizeOf = (spec: FlightSpec) =>
  Math.ceil(
    Math.max(
      Math.hypot(spec.from.ux, spec.from.uy),
      Math.hypot(spec.to.ux, spec.to.uy),
    ),
  );

/**
 * A copy of the chosen record that travels from the shelf into the player's well. It is
 * absolutely positioned inside the stage (the stage clips it, and it keeps its place if the
 * page scrolls), drawn with transform only, and animated with the Web Animations API: the
 * stage cancels it by unmounting it, and the cleanup always cancels the animation.
 *
 * The copy is a circle as large as the larger of the two ends, so it is only ever scaled down
 * and stays sharp. Each end is one transform that puts the circle where the record is: its
 * centre, and the matrix that turns the circle's square into the record's parallelogram (its
 * size, the squash a record gets from lying in perspective, its slant). The label's own angle
 * is turned inside that, by the short way round.
 */
export function FlyingVinyl({ spec, cover, labelFocus, onLand, onDone }: FlyingVinylProps) {
  const ref = useRef<HTMLDivElement>(null);
  // The latest callbacks, so the animation is not rebuilt when the parent re-renders.
  const callbacks = useRef({ onLand, onDone });
  useLayoutEffect(() => {
    callbacks.current = { onLand, onDone };
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const d = sizeOf(spec);
    const frame = (p: Placement, angle: number) =>
      `translate(${(p.cx - d / 2).toFixed(2)}px, ${(p.cy - d / 2).toFixed(2)}px) ` +
      `matrix(${[p.ux / d, p.uy / d, p.vx / d, p.vy / d].map((n) => n.toFixed(5)).join(", ")}, 0, 0) ` +
      `rotate(${angle.toFixed(2)}deg)`;

    // Turn the short way round: the start angle is the end angle plus the smallest difference.
    const start = frame(spec.from, spec.toAngle + shortAngle(spec.fromAngle - spec.toAngle));
    const end = frame(spec.to, spec.toAngle);
    // The first frame is in place before the animation starts, so the copy never shows elsewhere.
    el.style.transform = start;

    const easing =
      getComputedStyle(document.documentElement).getPropertyValue("--ease-in-out").trim() ||
      "cubic-bezier(0.77, 0, 0.175, 1)";
    const animation = el.animate([{ transform: start }, { transform: end }], {
      duration: FLIGHT_MS,
      delay: FLIGHT_DELAY_MS,
      easing,
      fill: "both",
    });

    let raf = 0;
    animation.onfinish = () => {
      callbacks.current.onLand();
      // Keep covering the well for two frames, so the swap happens under the copy.
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => callbacks.current.onDone());
      });
    };
    // A resize changes where the well is: finish at once rather than land in the wrong place.
    const onResize = () => animation.finish();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      animation.onfinish = null;
      animation.cancel();
    };
  }, [spec]);

  const d = sizeOf(spec);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: d,
        height: d,
        // Not part of the grid the stage lays its views in.
        gridArea: "auto",
        pointerEvents: "none",
        willChange: "transform",
      }}
    >
      <VinylFace cover={cover} alt="" labelFocus={labelFocus} eager />
    </div>
  );
}
