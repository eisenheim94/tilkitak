"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { PLATTER_GLARE, VINYL_SHEEN, VinylFace, type VinylSurface } from "@/components/vinyl/vinyl-face";
import { copySize, flightKeyframes, lightFrames, type FlightSpec } from "./flight-geometry";

interface FlyingVinylProps {
  spec: FlightSpec;
  cover: string;
  /** The record's own surface, as on the shelf and in the player. */
  surface?: VinylSurface;
  labelFocus?: { x: number; y: number; scale: number };
  /** The real record's shadow in the well: it fades in over the last moments of the flight. */
  shadowRef?: RefObject<HTMLDivElement | null>;
  /** The real record in the well: it fades in under the copy just before the copy fades out. */
  discRef?: RefObject<HTMLDivElement | null>;
  /** The chosen slide on the shelf (with `spec.sleeveExit`): its sleeve slides off the record, which then hands over to the copy. */
  shelfSlideRef?: RefObject<HTMLElement | null>;
  /** The copy has taken over from the record its sleeve came off (at once when there is no sleeve). */
  onHandover?: () => void;
  /** The copy has reached the well. The real record is shown from here on. */
  onLand: () => void;
  /** The copy may be removed: the real record has been on screen for two frames. */
  onDone: () => void;
}

const FLIGHT_DELAY_MS = 80;
const FLIGHT_MS = 720;

/**
 * A record in a sleeve is first freed on the shelf: the record holds still and the sleeve slides off
 * it to the left, while the rest of the stage waits (stage-motion.css, `data-sleeve-exit`). The copy
 * then appears over the record, and the real one fades; then the flight starts as usual.
 */
const SLEEVE_EXIT_MS = 240;
const HANDOVER_MS = 60;

/** The copy shows at the cascade's current opacity and is fully opaque this long after it starts. */
const FADE_IN_MS = 120;

/** The record's shadow in the well fades in over this last part of the flight and is full on landing. */
const SHADOW_FADE_MS = 300;

/**
 * The swap from the copy to the real record, once the copy has come to rest in the well. The copy
 * lands on the record's exact placement (`spec.toExact`, perspective and all), so the two cover each
 * other point for point; what is left between them is how each is rasterised (the copy is one flat
 * layer, the record sits in the player's 3D scene). Instead of switching, the real record fades in
 * under the copy and then the copy fades out over it. The record counts as landed when the copy is
 * gone, and only then does the platter start to turn. The swap must not overlap the flight: the
 * flight's curve is slow at the end, and a record fading in under a copy still a few pixels away
 * shows double (on a marbled record the pattern visibly slides into place).
 */
const SWAP_MS = 150;

/**
 * A copy of the chosen record that travels from the shelf into the player's well. It is
 * absolutely positioned inside the stage (the stage clips it, and it keeps its place if the
 * page scrolls), drawn with transform only, and animated with the Web Animations API: the
 * stage cancels it by unmounting it, and the cleanup always cancels the animation.
 *
 * The copy is a circle as large as the larger of the two ends, so it is only ever scaled down
 * and stays sharp. It flies flat: one transform that puts the circle where the record is (its
 * centre, and the matrix that turns the circle's square into the record's parallelogram: its
 * size, the squash a record gets from lying in perspective, its slant), the label's own angle
 * turned inside that, by the short way round. A flat copy differs from a record in perspective
 * by a few pixels at the rim, so each end also carries a small correction (a matrix3d with the
 * perspective in it) that turns the flat pose into the record's exact one; it blends from end to
 * end (flightKeyframes). At the swaps the copy covers the record point for point. When the record sits in a sleeve
 * (`spec.sleeveExit`), the sleeve slides off it first and the copy takes over once the record is clear
 * (see SLEEVE_EXIT_MS): a flat copy over the sleeve would show the whole record at once.
 *
 * The light changes on the way: the shelf's sheen (fixed to the record) fades out and the
 * platter's light (fixed to the well) fades in, so the copy looks like the real record when the
 * two are swapped. The platter holds still while the copy flies, so the angles match too. The
 * real record's shadow on the well floor fades in as the copy settles, on the same timeline, so
 * it is already there when the record is. Once at rest the copy dissolves into the real record
 * (see SWAP_MS), so the swap itself shows nothing.
 */
export function FlyingVinyl({
  spec,
  cover,
  surface,
  labelFocus,
  shadowRef,
  discRef,
  shelfSlideRef,
  onHandover,
  onLand,
  onDone,
}: FlyingVinylProps) {
  const ref = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLSpanElement>(null);
  const glareRef = useRef<HTMLSpanElement>(null);
  // The latest callbacks, so the animation is not rebuilt when the parent re-renders.
  const callbacks = useRef({ onHandover, onLand, onDone });
  useLayoutEffect(() => {
    callbacks.current = { onHandover, onLand, onDone };
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Exact at both ends (the copy covers the real record point for point), flat in between.
    const keyframes = flightKeyframes(spec);
    // The first frame is in place before the animation starts, so the copy never shows elsewhere.
    el.style.transform = keyframes[0].transform;

    const root = getComputedStyle(document.documentElement);
    const easing = root.getPropertyValue("--ease-in-out").trim() || "cubic-bezier(0.77, 0, 0.175, 1)";
    const easeOut = root.getPropertyValue("--ease-out").trim() || "cubic-bezier(0.23, 1, 0.32, 1)";

    // The sleeve exit: the sleeve slides off the record, then the copy appears over it and it fades.
    const exit = spec.sleeveExit;
    const slide = exit ? shelfSlideRef?.current : null;
    const shelfRecord = slide?.querySelector<HTMLElement>(".dcc-rec") ?? null;
    const sleeve = slide?.querySelector<HTMLElement>(".dcc-sleeve") ?? null;
    const wait = exit && shelfRecord && sleeve ? SLEEVE_EXIT_MS : 0;
    const slideOff =
      exit && wait
        ? sleeve?.animate([{ transform: exit.from }, { transform: exit.to }], {
            duration: SLEEVE_EXIT_MS,
            easing: easeOut,
            fill: "forwards",
          })
        : undefined;
    // The click takes hold of the record: it stays where the copy was measured, whatever the pointer
    // does next. Its shift out of the sleeve and the slide's lean (both follow the pointer) keep their
    // values until the copy is gone, and it stops turning (it may spin under the pointer) until the
    // copy has taken over. A script animation overrides the CSS transitions and the spin.
    const holdStill = (el: HTMLElement | null | undefined, duration: number, fill: FillMode) => {
      if (!el) return undefined;
      const at = getComputedStyle(el).transform;
      return el.animate([{ transform: at }, { transform: at }], { duration, fill });
    };
    const holds = wait
      ? [
          holdStill(shelfRecord, 1, "forwards"),
          holdStill(slide?.querySelector<HTMLElement>(".dcc-tilt"), 1, "forwards"),
          holdStill(shelfRecord?.querySelector<HTMLElement>(".dcc-idle"), wait + HANDOVER_MS, "both"),
        ]
      : [];
    // The handover: the copy fades in over the real record, which is gone once the copy is solid
    // (both fading at once would let what is behind them show through midway).
    const handTo = wait
      ? el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: HANDOVER_MS, delay: wait, easing: "linear", fill: "both" })
      : undefined;
    const handFrom = shelfRecord && wait
      ? shelfRecord.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, delay: wait + HANDOVER_MS, fill: "forwards" })
      : undefined;
    if (handTo) handTo.onfinish = () => callbacks.current.onHandover?.();
    else callbacks.current.onHandover?.();

    const timing: KeyframeAnimationOptions = {
      duration: FLIGHT_MS,
      delay: wait + FLIGHT_DELAY_MS,
      easing,
      fill: "both",
    };
    const animation = el.animate(keyframes, timing);
    // Same timing as the flight: the platter's light turns exactly against the label.
    const light = lightFrames(spec);
    const sheen = sheenRef.current?.animate(light.sheen, timing);
    const glare = glareRef.current?.animate(light.glare, timing);
    // The copy is at rest in the well here; the swap follows.
    const landAt = wait + FLIGHT_DELAY_MS + FLIGHT_MS;
    // Ends with the flight. Overrides the player's own "hidden while the well is empty" until the
    // copy goes; by then the player shows the shadow itself, so nothing changes when this is cancelled.
    const shadow = shadowRef?.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: SHADOW_FADE_MS,
      delay: landAt - SHADOW_FADE_MS,
      // Even, so it grows over the whole window (the flight's curve would crowd it into ~100 ms).
      easing: "linear",
      fill: "both",
    });
    // The dissolve, after the flight: first half the real record fades in under the still copy, second
    // half the copy fades out. The copy's fade has no backwards fill, so it does not override how the
    // copy appears.
    const discIn = discRef?.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: SWAP_MS / 2,
      delay: landAt,
      easing: "linear",
      fill: "both",
    });
    const copyOut = el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: SWAP_MS / 2,
      delay: landAt + SWAP_MS / 2,
      easing: "linear",
      fill: "forwards",
    });

    // A bare record can lift off a cascade that is still partly faded (a quick second choice):
    // the copy starts as opaque as the cascade is and becomes solid within the first moments.
    const fade =
      !wait && spec.fromOpacity < 0.99
        ? el.animate([{ opacity: spec.fromOpacity }, { opacity: 1 }], {
            duration: FADE_IN_MS,
            delay: FLIGHT_DELAY_MS,
            easing: "linear",
            fill: "both",
          })
        : null;

    let raf = 0;
    // Landed once the copy has dissolved: the platter is released from here on.
    copyOut.onfinish = () => {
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
        for (const a of [slideOff, handFrom, handTo, shadow, discIn, copyOut]) a?.finish();
        animation.finish();
      }
    };
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      copyOut.onfinish = null;
      if (handTo) handTo.onfinish = null;
      animation.cancel();
      fade?.cancel();
      sheen?.cancel();
      glare?.cancel();
      shadow?.cancel();
      discIn?.cancel();
      copyOut.cancel();
      slideOff?.cancel();
      for (const a of holds) a?.cancel();
      handFrom?.cancel();
      handTo?.cancel();
    };
    // The refs are stable ref objects: listing them never restarts the flight.
  }, [spec, shadowRef, discRef, shelfSlideRef]);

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
      <VinylFace cover={cover} surface={surface} alt="" labelFocus={labelFocus} sheen={false} eager />
      <span ref={sheenRef} style={VINYL_SHEEN} />
      <span ref={glareRef} style={{ ...PLATTER_GLARE, opacity: 0 }} />
    </div>
  );
}
