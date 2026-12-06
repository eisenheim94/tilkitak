"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { PLATTER_GLARE, VINYL_SHEEN, VinylFace } from "@/components/vinyl/vinyl-face";
import { copySize, flightFrames, lightFrames, type FlightSpec } from "./flight-geometry";

interface FlyingVinylProps {
  spec: FlightSpec;
  cover: string;
  labelFocus?: { x: number; y: number; scale: number };
  /** The real record's shadow in the well: it fades in over the last moments of the flight. */
  shadowRef?: RefObject<HTMLDivElement | null>;
  /** The real record in the well: it fades in under the copy just before the copy fades out. */
  discRef?: RefObject<HTMLDivElement | null>;
  /** The copy has reached the well. The real record is shown from here on. */
  onLand: () => void;
  /** The copy may be removed: the real record has been on screen for two frames. */
  onDone: () => void;
}

const FLIGHT_DELAY_MS = 80;
const FLIGHT_MS = 720;

/** The copy shows at the cascade's current opacity and is fully opaque this long after it starts. */
const FADE_IN_MS = 120;

/** The record's shadow in the well fades in over this last part of the flight and is full on landing. */
const SHADOW_FADE_MS = 300;

/**
 * The swap from the copy to the real record, at the end of the flight. The copy is flat (one 2D
 * matrix), the real record lies in the player's perspective, so their edges differ by a few pixels:
 * instead of switching, the real record fades in under the copy (only its edge beyond the copy shows)
 * and then the copy fades out over it. Both are done when the copy lands.
 */
const SWAP_MS = 150;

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
 *
 * The light changes on the way: the shelf's sheen (fixed to the record) fades out and the
 * platter's light (fixed to the well) fades in, so the copy looks like the real record when the
 * two are swapped. The platter holds still while the copy flies, so the angles match too. The
 * real record's shadow on the well floor fades in as the copy settles, on the same timeline, so
 * it is already there when the record is. Over the last moments the copy dissolves into the real
 * record (see SWAP_MS), so the swap itself shows nothing.
 */
export function FlyingVinyl({ spec, cover, labelFocus, shadowRef, discRef, onLand, onDone }: FlyingVinylProps) {
  const ref = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLSpanElement>(null);
  const glareRef = useRef<HTMLSpanElement>(null);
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
    const timing: KeyframeAnimationOptions = {
      duration: FLIGHT_MS,
      delay: FLIGHT_DELAY_MS,
      easing,
      fill: "both",
    };
    const animation = el.animate([{ transform: start }, { transform: end }], timing);
    // Same timing as the flight: the platter's light turns exactly against the label.
    const light = lightFrames(spec);
    const sheen = sheenRef.current?.animate(light.sheen, timing);
    const glare = glareRef.current?.animate(light.glare, timing);
    // Ends with the flight. Overrides the player's own "hidden while the well is empty" until the
    // copy goes; by then the player shows the shadow itself, so nothing changes when this is cancelled.
    const shadow = shadowRef?.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: SHADOW_FADE_MS,
      delay: FLIGHT_DELAY_MS + FLIGHT_MS - SHADOW_FADE_MS,
      // Even, so it grows over the whole window (the flight's curve would crowd it into ~100 ms).
      easing: "linear",
      fill: "both",
    });
    // The dissolve: first half the real record fades in under the copy, second half the copy fades
    // out. The copy's fade has no backwards fill, so it does not override its own fade-in at the start.
    const landAt = FLIGHT_DELAY_MS + FLIGHT_MS;
    const discIn = discRef?.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: SWAP_MS / 2,
      delay: landAt - SWAP_MS,
      easing: "linear",
      fill: "both",
    });
    const copyOut = el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: SWAP_MS / 2,
      delay: landAt - SWAP_MS / 2,
      easing: "linear",
      fill: "forwards",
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
      if (window.innerWidth !== width) {
        shadow?.finish();
        discIn?.finish();
        copyOut.finish();
        animation.finish();
      }
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      animation.onfinish = null;
      animation.cancel();
      fade?.cancel();
      sheen?.cancel();
      glare?.cancel();
      shadow?.cancel();
      discIn?.cancel();
      copyOut.cancel();
    };
    // The refs are stable ref objects: listing them never restarts the flight.
  }, [spec, shadowRef, discRef]);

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
      <VinylFace cover={cover} alt="" labelFocus={labelFocus} sheen={false} eager />
      <span ref={sheenRef} style={VINYL_SHEEN} />
      <span ref={glareRef} style={{ ...PLATTER_GLARE, opacity: 0 }} />
    </div>
  );
}
