"use client";

import { useLayoutEffect, useRef } from "react";
import { VinylFace } from "@/components/vinyl/vinyl-face";
import { copySize, flightFrames, type FlightSpec } from "./flight-geometry";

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

/** The copy shows at the cascade's current opacity and is fully opaque this long after it starts. */
const FADE_IN_MS = 120;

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
    const { start, end } = flightFrames(spec);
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

    // A chosen record can lift off a cascade that is still partly faded (a quick second choice):
    // the copy starts as opaque as the cascade is and becomes solid within the first moments.
    const fade =
      spec.fromOpacity < 0.99
        ? el.animate([{ opacity: spec.fromOpacity }, { opacity: 1 }], {
            duration: FADE_IN_MS,
            delay: FLIGHT_DELAY_MS,
            easing: "linear",
            fill: "both",
          })
        : null;

    let raf = 0;
    animation.onfinish = () => {
      callbacks.current.onLand();
      // Keep covering the well for two frames, so the swap happens under the copy.
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => callbacks.current.onDone());
      });
    };
    // A change of width moves the well: finish at once rather than land in the wrong place.
    // A change of height alone is a mobile address bar showing or hiding, and moves nothing here.
    const width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== width) animation.finish();
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      animation.onfinish = null;
      animation.cancel();
      fade?.cancel();
    };
  }, [spec]);

  const d = copySize(spec);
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
