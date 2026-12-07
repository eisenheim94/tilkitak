"use client";

import * as React from "react";

import { PLATTER_GLARE } from "@/components/vinyl/vinyl-face";

import { isSpinBusy, stepSpin } from "./platter-spin";

type Mode = "stop" | "play" | "pause";

/*
 * Changes from the reference component (docs/reference/vinyl-prompt.txt):
 * - Controlled by its parent. `mode`, `elapsedSec`, `trackNumber` and `lcdMessage` come in as
 *   props and the four keys and the disc report presses through `onEject`, `onPrev`, `onNext`
 *   and `onPlayPause`. The internal mode, track and clock state, the TRACKS table and the
 *   sled tracking are gone. The frame loop only spins the platter: it eases angular speed
 *   toward `rpm * 6` degrees per second while playing and toward 0 otherwise. Once full speed is
 *   reached it hands the turn to an endless compositor animation and stops, so a playing record
 *   costs the main thread nothing per frame (on a phone, a frame loop here made the browser
 *   rebuild its layer tree every frame). Any change (pause, reduced motion, an emptied well, the
 *   player leaving the screen) reads the angle back and the loop goes on from there.
 * - The platter renders the `disc` node (a vinyl record from VinylFace) in one rotating,
 *   round, clipped element with a small spindle cap. The silver base, the printed label and
 *   the clamp hub are gone, and so is every "digital audio" / CD text. Without `disc` the
 *   well shows the laser sled.
 * - The scene transform is constant: no pointer tilt. The lid is not interactive: only the
 *   `lidOpen` prop moves it, and the key that opened it in the reference is now the eject key.
 *   The volume knob is decorative and hidden from assistive tech.
 * - `wellEmpty` hides the record and its shadow while keeping them mounted (for a flying copy of
 *   the record to land in the well): opacity 0, and the record takes no clicks or focus.
 *   Meanwhile the platter keeps still at its angle, so the copy lands exactly on the record, which
 *   then starts from rest. The player itself only shows or hides the two; the copy fades them in
 *   over its last moments through `discRef` and `shadowRef`. The platter's motion is `stepSpin`
 *   (platter-spin.ts).
 * - `showPrevKey` / `showNextKey` remove a key and close the gap. `discRef` (a fixed wrapper
 *   around the spinning record) and `playKeyRef` expose the platter and the play key.
 * - The LCD shows `lcdMessage` (blinking) or the track number and mm:ss (--:-- with `showTime`
 *   false, for a record with no clock). Under
 *   prefers-reduced-motion the platter does not rotate and the LCD keeps updating.
 * - Accessibility strings are Ukrainian. The reference removed the focus outline from the
 *   keys; here the global focus ring shows. Lid and LED transitions follow the project
 *   easing rules (no ease-in, no `transition: all`).
 */

export interface PortableCdPlayerProps {
  /** Main body colour. */
  bodyColor?: string;
  /** Wooden side block. */
  woodColor?: string;
  /** Hinged lid. */
  lidColor?: string;
  /** Play key, model badge and LED accent. */
  accentColor?: string;
  /** LCD digits. */
  lcdColor?: string;
  /** Background behind the player. Default "transparent"; any CSS background value. */
  backgroundColor?: string;
  /** Wordmark on the lid. */
  brandName?: string;
  /** Model badge on the deck. */
  modelName?: string;
  /** Rendered width in px (the player scales to fit smaller screens). */
  size?: number;
  /** Lid position, set by the parent only (the lid itself does not react to clicks). Changing it animates the hinge, or swaps it at once under reduced motion. While it is false the disc cannot be focused and is hidden from assistive tech. */
  lidOpen?: boolean;
  /** Synthesised key click sound. */
  clickSound?: boolean;
  /** Transport state. Only "play" spins the platter. */
  mode: Mode;
  /** Time shown on the LCD as mm:ss (always 00:00 in "stop"). */
  elapsedSec: number;
  /** Show the time on the LCD. False shows --:-- instead (blinking while paused), for a record with no clock. Default true. */
  showTime?: boolean;
  /** 1-based track number shown in small digits. null or undefined hides it. */
  trackNumber?: number | null;
  /** Up to 7 characters that replace the time and blink, for example LOAD. */
  lcdMessage?: string | null;
  /** The record. Rendered inside the rotating platter, which is a round, positioned, clipped box. Absent means an empty well. */
  disc?: React.ReactNode;
  /** Platter speed in revolutions per minute. */
  rpm?: number;
  /** Render the previous-track key. When false the key is removed and the gap closes. */
  showPrevKey?: boolean;
  /** Render the next-track key. When false the key is removed and the gap closes. */
  showNextKey?: boolean;
  /** The fixed (non-rotating) disc wrapper, for measuring the platter's on-screen rect. Its rect does not change while the record turns. */
  discRef?: React.Ref<HTMLDivElement>;
  /** The play key element. */
  playKeyRef?: React.Ref<HTMLDivElement>;
  /** The record's blurred shadow on the well floor (hidden while `wellEmpty`), for a flying copy to fade in. */
  shadowRef?: React.Ref<HTMLDivElement>;
  /** Hide the record and its drop shadow (opacity 0; they stay mounted, so `discRef` keeps its rect, and the record takes no clicks or focus) and leave the well empty. */
  wellEmpty?: boolean;
  onPlayPause?: () => void;
  onNext?: () => void;
  onPrev?: () => void;
  onEject?: () => void;
  className?: string;
  /** Rendered under the player. */
  children?: React.ReactNode;
}

type RGB = [number, number, number];

/* ------------------------------ colour helpers ----------------------------- */

function parseColor(input: string | undefined, fallback: RGB): RGB {
  if (!input) return fallback;
  const c = input.trim();
  const hex = c.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = h.split("").map((x) => x + x).join("");
    if (h.length >= 6) {
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
  }
  const rgb = c.match(/^rgba?\(([^)]+)\)$/i);
  if (rgb) {
    const p = rgb[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    if (p.length >= 3 && p.slice(0, 3).every((n) => Number.isFinite(n))) return [p[0], p[1], p[2]];
  }
  return fallback;
}

function mix(a: RGB, b: RGB, t: number): string {
  const k = Math.min(1, Math.max(0, t));
  const r = a.map((v, i) => Math.round(v + (b[i] - v) * k));
  return `rgb(${r[0]},${r[1]},${r[2]})`;
}

function alpha(a: RGB, o: number): string {
  return `rgba(${a[0]},${a[1]},${a[2]},${o})`;
}

const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];

const clamp = (n: number, lo: number, hi: number) =>
  Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;

/* ------------------------------ procedural grain --------------------------- */

/** Tileable noise as an SVG data URI: a flat colour whose alpha follows the noise. */
function noiseUri(fx: number, fy: number, seed: number, k: number, b: number, light: boolean, w = 160, h = 480) {
  const c = light ? 1 : 0;
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>` +
    `<filter id='n' x='0' y='0' width='100%' height='100%'>` +
    `<feTurbulence type='fractalNoise' baseFrequency='${fx} ${fy}' numOctaves='4' seed='${seed}' stitchTiles='stitch'/>` +
    `<feColorMatrix values='0 0 0 0 ${c} 0 0 0 0 ${c} 0 0 0 0 ${c} ${k} 0 0 0 ${b}'/>` +
    `</filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/%2523/g, "%23")}")`;
}

// Long grain running along the block (vertical in texture space).
const WOOD_DARK = noiseUri(0.42, 0.005, 7, 1.7, -0.86, false);
const WOOD_LIGHT = noiseUri(1.1, 0.01, 3, 1.1, -0.72, true);
const WOOD_FINE = noiseUri(2.2, 0.03, 13, 0.9, -0.42, false);
// End grain for the cut faces.
const WOOD_END = noiseUri(0.035, 0.09, 11, 1.6, -0.78, false, 200, 200);
// Fine speckle for matte plastic and the lid.
const MATTE = noiseUri(0.95, 0.95, 5, 0.32, -0.14, true, 140, 140);
const MATTE_DARK = noiseUri(0.8, 0.8, 9, 0.22, -0.1, false, 140, 140);

/* --------------------------------- geometry -------------------------------- */

const W = 440; // footprint width
const WB = 344; // matte deck width (wood block takes the rest)
const WW = W - WB;
const D = 400; // footprint depth
const H = 58; // body height

const CX = 172; // disc centre
const CY = 188;
const R_WELL = 150;
const WELL_DEPTH = 14;
const FLOOR_Z = H - WELL_DEPTH;
const R_DISC = 138;
// The record lies just under the deck. The well is seen from above at TILT_X, so the deeper it lies
// the further down the screen it slides against the rim: at 5 px down the gap above it was nearly
// four times the gap below, and the record looked off centre although it is not.
const DISC_Z = H - 2;

const LID_INSET = 6;
const LID_W = WB - LID_INSET * 2;
const LID_L = CY + R_WELL + 12 - LID_INSET; // stops short of the LCD strip
const LID_T = 6;
const LID_OPEN_DEG = 104;

const KEY_X = WB + 38;
const KEY_W = 44;
const KEY_H = 11;
const KNOB = { x: WB + WW / 2, y: 318, r: 23, h: 18 };

const TILT_X = 54;
const TILT_Z = 30;
const BASE_W = 690; // design width the size prop scales from
const STAGE_RATIO = 1.16;
const OFFSET_Y = 127;

const KEY_STEP = 32; // distance between transport keys
const KEY_Y0 = 132; // first key
const KNOB_POS = 18; // the decorative dial rests here (0 to 30)

const fmt = (s: number) => {
  const t = Number.isFinite(s) ? Math.max(0, Math.floor(s)) : 0;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/* ---------------------------------- pieces --------------------------------- */

const P3D: React.CSSProperties = { position: "absolute", transformStyle: "preserve-3d" };
const ABS: React.CSSProperties = { position: "absolute" };

function KeyIcon({ kind, color }: { kind: string; color: string }) {
  const common = { fill: color };
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
      {kind === "eject" && (
        <>
          <path d="M6 1.5 L10.5 7 H1.5 Z" {...common} />
          <rect x="1.5" y="8.5" width="9" height="1.8" {...common} />
        </>
      )}
      {kind === "prev" && (
        <>
          <rect x="1.5" y="2" width="1.6" height="8" {...common} />
          <path d="M7 2 L3.4 6 L7 10 Z M11 2 L7.4 6 L11 10 Z" {...common} />
        </>
      )}
      {kind === "next" && (
        <>
          <path d="M1 2 L4.6 6 L1 10 Z M5 2 L8.6 6 L5 10 Z" {...common} />
          <rect x="8.9" y="2" width="1.6" height="8" {...common} />
        </>
      )}
      {kind === "play" && (
        <>
          <path d="M1 2 L5.5 6 L1 10 Z" {...common} />
          <rect x="7" y="2" width="1.6" height="8" {...common} />
          <rect x="9.8" y="2" width="1.6" height="8" {...common} />
        </>
      )}
    </svg>
  );
}

/* -------------------------------- component -------------------------------- */

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia?.(REDUCED_QUERY);
  mq?.addEventListener("change", onChange);
  return () => mq?.removeEventListener("change", onChange);
}
const getReduced = () => window.matchMedia?.(REDUCED_QUERY).matches ?? false;

const spinTransform = (deg: number) => `rotateZ(${deg.toFixed(2)}deg)`;

function assignRef<T>(ref: React.Ref<T> | undefined, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) (ref as React.MutableRefObject<T | null>).current = node;
}

export function PortableCdPlayer({
  bodyColor = "#1C1C1E",
  woodColor = "#B07A45",
  lidColor = "#CECAC3",
  accentColor = "#FF4733",
  lcdColor = "#EAF2FF",
  backgroundColor = "transparent",
  brandName = "ТІЛЬКИТАК",
  modelName = "TT-33",
  size = 640,
  lidOpen = true,
  clickSound = true,
  mode,
  elapsedSec,
  showTime = true,
  trackNumber,
  lcdMessage,
  disc,
  rpm = 33.333,
  showPrevKey = true,
  showNextKey = true,
  discRef,
  playKeyRef,
  shadowRef,
  wellEmpty = false,
  onPlayPause,
  onNext,
  onPrev,
  onEject,
  className,
  children,
}: PortableCdPlayerProps) {
  /* ----------------------------- colours ----------------------------- */
  const body = parseColor(bodyColor, [28, 28, 30]);
  const wood = parseColor(woodColor, [176, 122, 69]);
  const lid = parseColor(lidColor, [206, 202, 195]);
  const accent = parseColor(accentColor, [255, 71, 51]);
  const lcd = parseColor(lcdColor, [234, 242, 255]);
  const lightBody = body[0] + body[1] + body[2] > 380;
  const darkWood = wood[0] * 0.3 + wood[1] * 0.59 + wood[2] * 0.11 < 95;
  const engrave = darkWood ? "rgba(255,236,214,.5)" : "rgba(36,18,6,.78)";

  const degPerSec = clamp(rpm, 0, 200) * 6;
  const px = clamp(size, 240, 1400);
  const hasDisc = disc != null && disc !== false;
  const message = lcdMessage ? lcdMessage.toUpperCase().slice(0, 7) : "";

  /* ------------------------------ state ------------------------------ */
  const [pressed, setPressed] = React.useState<string | null>(null);
  const [blinkPhase, setBlinkPhase] = React.useState(0);
  const [fit, setFit] = React.useState(1);

  /* ------------------------------- refs ------------------------------ */
  const rootRef = React.useRef<HTMLDivElement>(null);
  const spinRef = React.useRef<HTMLDivElement | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const lastRef = React.useRef<number | null>(null);
  const angleRef = React.useRef(0);
  const omegaRef = React.useRef(0);
  const visibleRef = React.useRef(true);
  // At full speed the turn is handed to a compositor animation, so a playing record costs the main
  // thread nothing per frame: the angle it started from and its period.
  const spinAnimRef = React.useRef<Animation | null>(null);
  const spinFromRef = React.useRef(0);
  const spinMsRef = React.useRef(0);
  const audioRef = React.useRef<AudioContext | null>(null);
  const pressTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const reduced = React.useSyncExternalStore(subscribeReduced, getReduced, () => false);

  const live = React.useRef({ mode, degPerSec, clickSound, reduced, wellEmpty });
  // Before paint, so the next frame of the loop already sees an emptied well and holds the platter.
  React.useLayoutEffect(() => {
    live.current = { mode, degPerSec, clickSound, reduced, wellEmpty };
  });

  /* ------------------------------ sound ------------------------------ */
  const click = React.useCallback((heavy: boolean) => {
    if (!live.current.clickSound || typeof window === "undefined") return;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = audioRef.current ?? new Ctx();
      audioRef.current = ctx;
      if (ctx.state === "suspended") void ctx.resume();
      const t = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.05);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 7);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = heavy ? 900 : 3600;
      bp.Q.value = heavy ? 0.8 : 1.4;
      const g = ctx.createGain();
      g.gain.value = heavy ? 0.7 : 0.3;
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(t);
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.frequency.setValueAtTime(heavy ? 120 : 260, t);
      o.frequency.exponentialRampToValueAtTime(50, t + 0.09);
      og.gain.setValueAtTime(heavy ? 0.35 : 0.08, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(og).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.14);
    } catch {
      /* audio is optional */
    }
  }, []);

  /* ---------------------------- animation ---------------------------- */
  // Ends the compositor turn and leaves the record at the angle it had reached, still at full speed,
  // for the frame loop to take over from there without a jump.
  const settleSpin = React.useCallback(() => {
    const anim = spinAnimRef.current;
    if (!anim) return;
    const period = spinMsRef.current;
    const t = Number(anim.currentTime ?? 0);
    angleRef.current = (spinFromRef.current + ((t % period) / period) * 360) % 360;
    anim.cancel();
    spinAnimRef.current = null;
    if (spinRef.current) spinRef.current.style.transform = spinTransform(angleRef.current);
  }, []);

  const ensureLoop = React.useCallback(() => {
    const steadyNow = () => {
      const L = live.current;
      return L.mode === "play" && !L.reduced && !L.wellEmpty && L.degPerSec > 0 && visibleRef.current;
    };
    if (spinAnimRef.current) {
      if (steadyNow() && spinMsRef.current === 360000 / live.current.degPerSec) return;
      settleSpin();
    }

    function frame(now: number) {
      const last = lastRef.current ?? now;
      const dt = Math.min(0.05, (now - last) / 1000);
      lastRef.current = now;
      const L = live.current;
      const input = { playing: L.mode === "play", reduced: L.reduced, held: L.wellEmpty, degPerSec: L.degPerSec };
      const next = stepSpin({ angle: angleRef.current, omega: omegaRef.current }, input, dt);
      angleRef.current = next.angle;
      omegaRef.current = next.omega;
      const el = spinRef.current;
      if (el) el.style.transform = spinTransform(angleRef.current);

      // Full speed reached: one endless turn on the compositor from here, and no more frames.
      if (next.omega === 1 && steadyNow() && el && typeof el.animate === "function") {
        const period = 360000 / L.degPerSec;
        spinFromRef.current = angleRef.current;
        spinMsRef.current = period;
        spinAnimRef.current = el.animate(
          [{ transform: spinTransform(angleRef.current) }, { transform: spinTransform(angleRef.current + 360) }],
          { duration: period, iterations: Infinity },
        );
        rafRef.current = null;
        lastRef.current = null;
        return;
      }

      if (isSpinBusy(next, input) && visibleRef.current) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        rafRef.current = null;
        lastRef.current = null;
      }
    }
    if (rafRef.current == null && visibleRef.current && typeof window !== "undefined") {
      lastRef.current = null;
      rafRef.current = requestAnimationFrame(frame);
    }
  }, [settleSpin]);

  // Before paint: an emptied well stops the turn in the same task in which the flight measured the
  // record's angle, so the copy lands on exactly that angle.
  React.useLayoutEffect(() => {
    ensureLoop();
  }, [mode, reduced, wellEmpty, degPerSec, ensureLoop]);

  // The spinning element always starts at the current angle. The parent's discRef is on the fixed wrapper.
  const setSpinNode = React.useCallback(
    (node: HTMLDivElement | null) => {
      spinRef.current = node;
      if (node) node.style.transform = spinTransform(angleRef.current);
    },
    []
  );
  const setDiscNode = React.useCallback(
    (node: HTMLDivElement | null) => {
      assignRef(discRef, node);
    },
    [discRef]
  );

  // The LCD blinks in pause and while a message is shown.
  const blinking = mode === "pause" || message !== "";
  React.useEffect(() => {
    if (!blinking) return;
    const id = setInterval(() => setBlinkPhase((n) => n + 1), 520);
    return () => clearInterval(id);
  }, [blinking]);
  const blinkOn = !blinking || blinkPhase % 2 === 0;

  // Cleanup
  React.useEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastRef.current = null;
      spinAnimRef.current?.cancel();
      spinAnimRef.current = null;
      if (pressTimer.current) clearTimeout(pressTimer.current);
      audioRef.current?.close().catch(() => {});
    };
  }, [ensureLoop]);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(([entry]) => {
        visibleRef.current = entry.isIntersecting;
        // Off screen the turn stops (and its angle is kept); back on screen it picks up again.
        ensureLoop();
      });
      io.observe(el);
    }
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(([entry]) => {
        const w = entry.contentRect.width;
        setFit(w > 0 ? Math.min(1, (w - 32) / px) : 1);
      });
      ro.observe(el);
    }
    return () => {
      io?.disconnect();
      ro?.disconnect();
    };
  }, [ensureLoop, px]);

  /* ------------------------------ actions ---------------------------- */
  const press = (id: string) => {
    setPressed(id);
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => setPressed(null), 150);
    click(false);
  };

  const pressKey = (id: string, fn?: () => void) => {
    press(id);
    fn?.();
  };

  const pressDisc = () => {
    click(false);
    onPlayPause?.();
  };

  const isActivate = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return false;
    e.preventDefault();
    return true;
  };

  /* ------------------------------ scene ------------------------------ */
  // Constant: the scene does not follow the pointer.
  const s = (px / BASE_W) * fit;
  const sceneTransform = `translate3d(0, ${(OFFSET_Y * s).toFixed(1)}px, 0) scale(${s.toFixed(4)}) rotateX(${TILT_X}deg) rotateZ(${TILT_Z}deg)`;

  /* ------------------------------ palette ---------------------------- */
  const top = mix(body, WHITE, lightBody ? 0 : 0.035);
  const front = mix(body, BLACK, lightBody ? 0.2 : 0.3);
  const wellFloor = mix(body, BLACK, 0.38);
  const wallLit = mix(body, WHITE, lightBody ? 0 : 0.05);
  const wallDark = mix(body, BLACK, 0.55);
  const woodTop = mix(wood, WHITE, 0.02);
  const woodFront = mix(wood, BLACK, 0.2);
  const woodEnd = mix(wood, BLACK, 0.1);
  const lidOuter = mix(lid, WHITE, 0.05);
  const lidInner = mix(lid, BLACK, 0.05);
  const lidEdge = mix(lid, BLACK, 0.22);
  const keyTop = mix(body, WHITE, lightBody ? 0 : 0.1);
  const keySide = mix(body, BLACK, 0.35);
  const knobSide = mix(body, BLACK, 0.15);
  const mark = lightBody ? alpha(BLACK, 0.55) : alpha(WHITE, 0.55);

  /* ------------------------------- LCD ------------------------------- */
  const playing = mode === "play";
  const lcdOn = alpha(lcd, 1);
  const glow = `0 0 6px ${alpha(lcd, 0.55)}, 0 0 1px ${alpha(lcd, 0.9)}`;
  const small =
    trackNumber != null && Number.isFinite(trackNumber)
      ? String(Math.min(99, Math.max(0, Math.floor(trackNumber)))).padStart(2, "0")
      : "";
  let big: string;
  if (message) big = blinkOn ? message : "";
  else if (!showTime) big = mode === "pause" && !blinkOn ? "  :  " : "--:--";
  else if (mode === "stop") big = fmt(0);
  else if (mode === "pause") big = blinkOn ? fmt(elapsedSec) : "  :  ";
  else big = fmt(elapsedSec);

  const knobAngle = -135 + (KNOB_POS / 30) * 270;

  const keys = [
    { id: "open", label: "Зняти платівку", icon: "eject", fn: onEject, accent: false },
    ...(showPrevKey ? [{ id: "prev", label: "Попередній трек", icon: "prev", fn: onPrev, accent: false }] : []),
    ...(showNextKey ? [{ id: "next", label: "Наступний трек", icon: "next", fn: onNext, accent: false }] : []),
    { id: "play", label: playing ? "Пауза" : "Грати", icon: "play", fn: onPlayPause, accent: true },
  ].map((k, i) => ({ ...k, y: KEY_Y0 + i * KEY_STEP }));

  return (
    <div
      ref={rootRef}
      className={["relative w-full overflow-hidden text-foreground", className]
        .filter(Boolean)
        .join(" ")}
      style={{
        background: backgroundColor,
        position: "relative",
        width: "100%",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        padding: "40px 16px",
        boxSizing: "border-box",
      }}
    >
      <div
        className="relative select-none"
        style={{
          width: px * fit,
          height: px * fit * STAGE_RATIO,
          perspective: `${Math.round(2400 * fit * (px / BASE_W))}px`,
          perspectiveOrigin: "50% 30%",
          touchAction: "manipulation",
        }}
      >
        <div
          style={{
            ...P3D,
            left: "50%",
            top: "50%",
            width: W,
            height: D,
            marginLeft: -W / 2,
            marginTop: -D / 2,
            transform: sceneTransform,
          }}
        >
          {/* ---------------- floor glow (follows the theme's text colour, so it reads on light and dark) ---------------- */}
          <div
            aria-hidden="true"
            style={{
              ...ABS,
              left: -90,
              top: -70,
              width: W + 180,
              height: D + 160,
              transform: "translate3d(10px, 14px, -1px)",
              borderRadius: "50%",
              background: "radial-gradient(ellipse at 50% 50%, color-mix(in oklab, currentColor 17%, transparent), color-mix(in oklab, currentColor 7%, transparent) 42%, transparent 68%)",
              filter: "blur(16px)",
              pointerEvents: "none",
            }}
          />
          {/* ---------------- ground shadow ---------------- */}
          <div
            style={{
              ...ABS,
              left: -26,
              top: -10,
              width: W + 64,
              height: D + 70,
              borderRadius: 40,
              background: "radial-gradient(ellipse at 55% 55%, rgba(0,0,0,.42), rgba(0,0,0,.16) 55%, rgba(0,0,0,0) 72%)",
              filter: "blur(14px)",
              transform: "translate3d(14px, 18px, 0)",
            }}
          />
          <div
            style={{
              ...ABS,
              left: 0,
              top: 0,
              width: W,
              height: D,
              borderRadius: 6,
              background: "rgba(0,0,0,.45)",
              filter: "blur(3px)",
              transform: "translate3d(3px, 4px, 0.5px)",
            }}
          />

          {/* ---------------- front faces ---------------- */}
          <div
            style={{
              ...ABS,
              left: 0,
              top: D - H,
              width: WB,
              height: H,
              transformOrigin: "50% 100%",
              transform: "rotateX(-90deg)",
              background: `linear-gradient(180deg, ${alpha(WHITE, 0.09)} 0, ${alpha(WHITE, 0.02)} 3px, rgba(0,0,0,0) 8px, rgba(0,0,0,.28) 100%), ${MATTE}, ${front}`,
              borderRadius: "0 0 0 6px",
            }}
          >
            <div
              style={{
                ...ABS,
                left: 22,
                bottom: 9,
                width: 34,
                height: 3,
                borderRadius: 2,
                background: playing ? alpha(accent, 0.95) : alpha(BLACK, 0.5),
                boxShadow: playing ? `0 0 8px ${alpha(accent, 0.8)}` : "none",
              }}
            />
          </div>
          <div
            style={{
              ...ABS,
              left: WB,
              top: D - H,
              width: WW,
              height: H,
              transformOrigin: "50% 100%",
              transform: "rotateX(-90deg)",
              background: `linear-gradient(180deg, ${alpha(WHITE, 0.14)} 0, rgba(255,255,255,0) 5px, rgba(0,0,0,.22) 100%), ${WOOD_END}, ${woodFront}`,
              borderRadius: "0 0 6px 0",
              boxShadow: `inset 1px 0 0 ${alpha(BLACK, 0.35)}`,
            }}
          >
            {/* headphone jack */}
            <div
              style={{
                ...ABS,
                left: WW / 2 - 9,
                top: H / 2 - 9,
                width: 18,
                height: 18,
                borderRadius: "50%",
                background:
                  "radial-gradient(circle, #050505 0 3.4px, #9da1a6 3.9px 5.6px, #3a3b3d 6px 7.4px, #1d1d1e 7.8px 9px)",
                boxShadow: "0 1px 0 rgba(255,255,255,.25)",
              }}
            />
            <div
              style={{
                ...ABS,
                left: 0,
                width: WW,
                bottom: 4,
                textAlign: "center",
                font: "600 6px/1 ui-sans-serif, system-ui, sans-serif",
                letterSpacing: 1.5,
                color: alpha(BLACK, 0.45),
                textShadow: "0 0.5px 0 rgba(255,255,255,.25)",
              }}
            >
              PHONES
            </div>
          </div>

          {/* ---------------- right end (wood) ---------------- */}
          <div
            style={{
              ...ABS,
              left: W - H,
              top: 0,
              width: H,
              height: D,
              transformOrigin: "100% 50%",
              transform: "rotateY(90deg)",
              background: `linear-gradient(90deg, ${alpha(WHITE, 0.12)} 0, rgba(255,255,255,0) 6px, rgba(0,0,0,.18) 100%), ${WOOD_DARK}, ${woodEnd}`,
              backgroundSize: "auto, 160px 480px, auto",
              borderRadius: "0 6px 6px 0",
            }}
          />

          {/* ---------------- well (below deck) ---------------- */}
          <div
            style={{
              ...ABS,
              left: CX - R_WELL,
              top: CY - R_WELL,
              width: R_WELL * 2,
              height: R_WELL * 2,
              borderRadius: "50%",
              transform: `translateZ(${FLOOR_Z}px)`,
              pointerEvents: "none",
              background: `radial-gradient(circle, rgba(0,0,0,0) 80%, rgba(0,0,0,.55) 100%), repeating-radial-gradient(circle, ${alpha(WHITE, 0.025)} 0 1px, rgba(0,0,0,0) 1px 3px), ${MATTE}, radial-gradient(circle at 45% 40%, ${mix(body, WHITE, lightBody ? 0 : 0.05)}, ${wellFloor} 80%)`,
            }}
          />
          {Array.from({ length: WELL_DEPTH }, (_, i) => (
            <div
              key={`w${i}`}
              style={{
                ...ABS,
                left: CX - R_WELL,
                top: CY - R_WELL,
                width: R_WELL * 2,
                height: R_WELL * 2,
                borderRadius: "50%",
                transform: `translateZ(${FLOOR_Z + i + 0.5}px)`,
                pointerEvents: "none", // the wall rings reach above the platter; they must not catch its clicks
                background: `conic-gradient(from 300deg, ${wallLit}, ${wallDark} 120deg, ${wallDark} 200deg, ${wallLit} 360deg)`,
                WebkitMaskImage: `radial-gradient(circle at center, transparent ${R_WELL - 2.6}px, #000 ${R_WELL - 2.2}px)`,
                maskImage: `radial-gradient(circle at center, transparent ${R_WELL - 2.6}px, #000 ${R_WELL - 2.2}px)`,
                opacity: 0.6 + (i / WELL_DEPTH) * 0.4,
              }}
            />
          ))}

          {/* laser sled slot */}
          <div style={{ ...P3D, left: CX, top: CY, width: 0, height: 0, transform: `translateZ(${FLOOR_Z + 0.3}px) rotateZ(-35deg)` }}>
            <div
              style={{
                ...ABS,
                left: -21,
                top: 12,
                width: 42,
                height: R_WELL - 18,
                borderRadius: 4,
                background: "linear-gradient(180deg, #030303, #0b0b0c)",
                boxShadow: "inset 0 2px 4px rgba(0,0,0,.9), 0 0 0 1px rgba(255,255,255,.05)",
              }}
            />
            {[-16, 14].map((x) => (
              <div
                key={x}
                style={{
                  ...ABS,
                  left: x,
                  top: 16,
                  width: 2,
                  height: R_WELL - 26,
                  borderRadius: 1,
                  transform: "translateZ(0.6px)",
                  background: "linear-gradient(90deg, #5d6064, #e3e5e8 50%, #6b6e72)",
                }}
              />
            ))}
            <div style={{ ...P3D, left: -15, top: 0, width: 30, height: 24, transform: "translateY(30px) translateZ(1.5px)" }}>
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    ...ABS,
                    inset: 0,
                    borderRadius: 3,
                    transform: `translateZ(${i}px)`,
                    background: i === 2 ? "linear-gradient(160deg, #3a3c40, #18191b)" : "#0d0d0e",
                  }}
                >
                  {i === 2 && (
                    <>
                      <div
                        style={{
                          ...ABS,
                          left: 8,
                          top: 5,
                          width: 13,
                          height: 13,
                          borderRadius: "50%",
                          background:
                            "radial-gradient(circle at 38% 35%, #f4f6ff 0 1.4px, #8b7bff 2.6px, #2a1f6e 5px, #0b0920 6.5px)",
                          boxShadow: "0 0 0 1.5px #55585d, 0 0 6px rgba(120,100,255,.35)",
                        }}
                      />
                      <div style={{ ...ABS, right: 2, top: 3, width: 4, height: 18, borderRadius: 1, background: "#b8862f" }} />
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* spindle table */}
          {Array.from({ length: Math.round(DISC_Z - FLOOR_Z) }, (_, i) => (
            <div
              key={`s${i}`}
              style={{
                ...ABS,
                left: CX - 17,
                top: CY - 17,
                width: 34,
                height: 34,
                borderRadius: "50%",
                transform: `translateZ(${FLOOR_Z + i + 0.5}px)`,
                background: "conic-gradient(from 300deg, #8e9297, #3a3c40 140deg, #2a2b2e 220deg, #8e9297)",
              }}
            />
          ))}

          {/* ---------------- disc ---------------- */}
          {hasDisc && (
            <>
              <div
                ref={shadowRef}
                style={{
                  ...ABS,
                  left: CX - R_DISC,
                  top: CY - R_DISC,
                  width: R_DISC * 2,
                  height: R_DISC * 2,
                  borderRadius: "50%",
                  background: "rgba(0,0,0,.6)",
                  filter: "blur(6px)",
                  transform: `translate3d(7px, 10px, ${FLOOR_Z + 0.4}px)`,
                  // Shown or hidden at once: a flying copy fades it in (see `shadowRef`). Opacity, not
                  // visibility, so that fade can run while the well is still empty.
                  opacity: wellEmpty ? 0 : 1,
                }}
              />
              {/* The wrapper does not rotate: it is the button, the focus ring and the stable rect for discRef. */}
              <div
                ref={setDiscNode}
                role="button"
                tabIndex={lidOpen && !wellEmpty ? 0 : -1}
                aria-hidden={lidOpen ? undefined : true}
                aria-label={playing ? "Пауза" : "Грати платівку"}
                onClick={() => pressDisc()}
                onKeyDown={(e) => {
                  if (isActivate(e)) pressDisc();
                }}
                style={{
                  ...ABS,
                  left: CX - R_DISC,
                  top: CY - R_DISC,
                  width: R_DISC * 2,
                  height: R_DISC * 2,
                  borderRadius: "50%",
                  cursor: "pointer",
                  transform: `translateZ(${DISC_Z}px)`,
                  // Opacity, not visibility, so a flying copy can fade the record in under itself.
                  opacity: wellEmpty ? 0 : 1,
                  pointerEvents: wellEmpty ? "none" : undefined,
                }}
              >
                <div
                  ref={setSpinNode}
                  style={{
                    ...ABS,
                    inset: 0,
                    borderRadius: "50%",
                    overflow: "hidden",
                    transform: spinTransform(0),
                  }}
                >
                  {disc}
                  {/* spindle cap */}
                  <div
                    aria-hidden="true"
                    style={{
                      ...ABS,
                      left: R_DISC - 6,
                      top: R_DISC - 6,
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background: "radial-gradient(circle at 38% 32%, #3a3c40, #0c0c0d 70%)",
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,.14)",
                      pointerEvents: "none",
                    }}
                  />
                </div>
                {/* white-only glare on the grooved field; the light does not turn with the record */}
                <div aria-hidden="true" style={PLATTER_GLARE} />
              </div>
            </>
          )}

          {/* ---------------- deck top (with the well cut out) ---------------- */}
          <div
            style={{
              ...ABS,
              left: 0,
              top: 0,
              width: WB,
              height: D,
              borderRadius: "6px 0 0 6px",
              transform: `translateZ(${H}px)`,
              pointerEvents: "none", // the mask cuts the well visually, not for hit-testing
              background: `linear-gradient(150deg, ${alpha(WHITE, lightBody ? 0.12 : 0.05)}, rgba(255,255,255,0) 45%, rgba(0,0,0,.12)), ${MATTE}, ${top}`,
              boxShadow: `inset 0 0 0 1px ${alpha(WHITE, 0.05)}, inset 0 1.5px 0 ${alpha(WHITE, 0.07)}`,
              WebkitMaskImage: `radial-gradient(circle ${R_WELL}px at ${CX}px ${CY}px, transparent ${R_WELL - 0.6}px, #000 ${R_WELL}px)`,
              maskImage: `radial-gradient(circle ${R_WELL}px at ${CX}px ${CY}px, transparent ${R_WELL - 0.6}px, #000 ${R_WELL}px)`,
            }}
          >
            {/* chamfer ring around the well */}
            <div
              style={{
                ...ABS,
                left: CX - R_WELL - 3,
                top: CY - R_WELL - 3,
                width: (R_WELL + 3) * 2,
                height: (R_WELL + 3) * 2,
                borderRadius: "50%",
                border: `3px solid ${alpha(WHITE, lightBody ? 0.35 : 0.07)}`,
              }}
            />
            {/* hinges */}
            {[0.22, 0.78].map((f) => (
              <div
                key={f}
                style={{
                  ...ABS,
                  left: WB * f - 11,
                  top: 3,
                  width: 22,
                  height: 7,
                  borderRadius: 2,
                  background: "linear-gradient(180deg, #0a0a0a, #2b2b2d)",
                  boxShadow: `0 1px 0 ${alpha(WHITE, 0.08)}`,
                }}
              />
            ))}
            {/* model badge */}
            <div
              style={{
                ...ABS,
                left: 24,
                top: D - 50,
                font: "700 15px/1 ui-sans-serif, system-ui, sans-serif",
                letterSpacing: 0.5,
                color: mark,
              }}
            >
              <span style={{ color: alpha(accent, 1) }}>{modelName.slice(0, 1)}</span>
              {modelName.slice(1)}
            </div>
            <div
              style={{
                ...ABS,
                left: 24,
                top: D - 30,
                font: "500 6.5px/1 ui-sans-serif, system-ui, sans-serif",
                letterSpacing: 2,
                color: lightBody ? alpha(BLACK, 0.4) : alpha(WHITE, 0.3),
              }}
            >
              {brandName.toUpperCase()} RECORDS
            </div>
            {/* LCD */}
            <div
              style={{
                ...ABS,
                left: WB - 162,
                top: D - 54,
                width: 146,
                height: 38,
                borderRadius: 4,
                background: "linear-gradient(180deg, #0a0c0f, #040506)",
                boxShadow: `inset 0 1px 3px rgba(0,0,0,.9), 0 0 0 1px ${alpha(WHITE, lightBody ? 0.4 : 0.06)}, 0 1px 0 ${alpha(WHITE, 0.08)}`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  ...ABS,
                  inset: 0,
                  background: "linear-gradient(160deg, rgba(255,255,255,.09), rgba(255,255,255,0) 40%)",
                }}
              />
              {/* status icon */}
              <div style={{ ...ABS, left: 8, top: 7, color: lcdOn, filter: `drop-shadow(0 0 3px ${alpha(lcd, 0.6)})` }}>
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                  {mode === "play" && <path d="M1 0.5 L9 5 L1 9.5 Z" fill="currentColor" />}
                  {mode === "pause" && (
                    <>
                      <rect x="1" y="0.5" width="2.8" height="9" fill="currentColor" />
                      <rect x="6.2" y="0.5" width="2.8" height="9" fill="currentColor" />
                    </>
                  )}
                  {mode === "stop" && <rect x="1" y="1" width="8" height="8" fill="currentColor" opacity={hasDisc ? 1 : 0.15} />}
                </svg>
              </div>
              <div
                style={{
                  ...ABS,
                  left: 8,
                  top: 22,
                  font: "600 10px/1 ui-monospace, SFMono-Regular, Menlo, monospace",
                  color: small ? lcdOn : alpha(lcd, 0.08),
                  textShadow: small ? glow : "none",
                }}
              >
                {small || "88"}
              </div>
              <div
                style={{
                  ...ABS,
                  right: 9,
                  top: 5,
                  font: "500 22px/1 ui-monospace, SFMono-Regular, Menlo, monospace",
                  letterSpacing: 1,
                  color: alpha(lcd, 0.07),
                  whiteSpace: "pre",
                }}
              >
                {message ? "8888888" : "88:88"}
              </div>
              <div
                style={{
                  ...ABS,
                  right: 9,
                  top: 5,
                  font: "500 22px/1 ui-monospace, SFMono-Regular, Menlo, monospace",
                  letterSpacing: 1,
                  color: lcdOn,
                  textShadow: glow,
                  whiteSpace: "pre",
                }}
              >
                {big}
              </div>
            </div>
            {/* power LED */}
            <div
              style={{
                ...ABS,
                left: WB - 178,
                top: D - 39,
                width: 5,
                height: 5,
                borderRadius: "50%",
                background: playing ? alpha(accent, 1) : alpha(accent, 0.25),
                boxShadow: playing ? `0 0 6px 1px ${alpha(accent, 0.8)}` : "none",
              }}
            />
          </div>

          {/* ---------------- wood block top ---------------- */}
          <div
            style={{
              ...ABS,
              left: WB,
              top: 0,
              width: WW,
              height: D,
              borderRadius: "0 6px 6px 0",
              transform: `translateZ(${H}px)`,
              background: `linear-gradient(90deg, rgba(0,0,0,.16), rgba(0,0,0,0) 14%, ${alpha(WHITE, 0.07)} 60%, rgba(0,0,0,.1)), ${WOOD_FINE}, ${WOOD_LIGHT}, ${WOOD_DARK}, ${woodTop}`,
              backgroundSize: "auto, 160px 480px, 160px 480px, 160px 480px, auto",
              boxShadow: `inset 1px 0 0 ${alpha(BLACK, 0.45)}, inset 0 1px 0 ${alpha(WHITE, 0.18)}`,
            }}
          >
            {keys.map((k) => (
              <React.Fragment key={k.id}>
                <div
                  style={{
                    ...ABS,
                    left: KEY_X - WB - 3,
                    top: k.y - 3,
                    width: KEY_W + 6,
                    height: KEY_H + 6,
                    borderRadius: 4,
                    background: "rgba(0,0,0,.6)",
                    boxShadow: "inset 0 2px 3px rgba(0,0,0,.7), 0 1px 0 rgba(255,255,255,.18)",
                  }}
                />
                <div
                  style={{
                    ...ABS,
                    left: 12,
                    top: k.y - 0.5,
                    filter: "drop-shadow(0 0.6px 0 rgba(255,255,255,.28))",
                  }}
                >
                  <KeyIcon kind={k.icon} color={engrave} />
                </div>
              </React.Fragment>
            ))}
            <div
              style={{
                ...ABS,
                left: KNOB.x - WB - KNOB.r - 4,
                top: KNOB.y - KNOB.r - 4,
                width: (KNOB.r + 4) * 2,
                height: (KNOB.r + 4) * 2,
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(0,0,0,.7) 60%, rgba(0,0,0,.25) 80%, rgba(0,0,0,0) 100%)",
              }}
            />
            {/* volume scale */}
            {Array.from({ length: 11 }, (_, i) => {
              const a = ((-135 + i * 27 - 90) * Math.PI) / 180;
              const r = KNOB.r + 9;
              return (
                <div
                  key={`t${i}`}
                  style={{
                    ...ABS,
                    left: KNOB.x - WB + r * Math.cos(a) - 1,
                    top: KNOB.y + r * Math.sin(a) - 1,
                    width: 2,
                    height: 2,
                    borderRadius: 1,
                    background: i <= KNOB_POS / 3 ? "rgba(40,22,8,.7)" : "rgba(40,22,8,.28)",
                  }}
                />
              );
            })}
          </div>

          {/* ---------------- transport keys ---------------- */}
          {keys.map((k) => {
            const down = pressed === k.id || (k.id === "play" && playing);
            const z = H + (pressed === k.id ? 0.6 : down ? 1.6 : 3.4);
            return (
              <div
                key={k.id}
                ref={k.id === "play" ? playKeyRef : undefined}
                role="button"
                tabIndex={0}
                aria-label={k.label}
                onClick={() => pressKey(k.id, k.fn)}
                onKeyDown={(e) => {
                  if (isActivate(e)) pressKey(k.id, k.fn);
                }}
                style={{
                  ...P3D,
                  left: KEY_X,
                  top: k.y,
                  width: KEY_W,
                  height: KEY_H,
                  cursor: "pointer",
                  transform: `translateZ(${z}px)`,
                  transition: reduced ? "none" : "transform 90ms ease-out",
                }}
              >
                {Array.from({ length: 6 }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      ...ABS,
                      inset: 0,
                      borderRadius: 2.5,
                      transform: `translateZ(${-(i + 1) * 0.8}px)`,
                      background: k.accent ? mix(accent, BLACK, 0.35) : keySide,
                    }}
                  />
                ))}
                <div
                  style={{
                    ...ABS,
                    inset: 0,
                    borderRadius: 2.5,
                    background: k.accent
                      ? `linear-gradient(180deg, ${mix(accent, WHITE, 0.22)}, ${alpha(accent, 1)} 55%, ${mix(accent, BLACK, 0.12)})`
                      : `linear-gradient(180deg, ${mix(body, WHITE, lightBody ? 0.2 : 0.18)}, ${keyTop} 50%, ${mix(body, BLACK, 0.05)})`,
                    boxShadow: `inset 0 1px 0 ${alpha(WHITE, 0.25)}`,
                  }}
                />
              </div>
            );
          })}

          {/* ---------------- volume dial ---------------- */}
          <div
            aria-hidden="true"
            style={{
              ...P3D,
              left: KNOB.x - KNOB.r,
              top: KNOB.y - KNOB.r,
              width: KNOB.r * 2,
              height: KNOB.r * 2,
              borderRadius: "50%",
              pointerEvents: "none",
              transform: `translateZ(${H}px)`,
            }}
          >
            {Array.from({ length: KNOB.h }, (_, i) => (
              <div
                key={i}
                style={{
                  ...ABS,
                  inset: 0,
                  borderRadius: "50%",
                  transform: `translateZ(${i + 0.5}px)`,
                  background: `repeating-conic-gradient(from ${knobAngle}deg, rgba(255,255,255,.07) 0deg 3deg, rgba(0,0,0,.25) 3deg 6deg), conic-gradient(from 300deg, ${mix(body, WHITE, 0.25)}, ${knobSide} 110deg, ${mix(body, BLACK, 0.5)} 200deg, ${mix(body, WHITE, 0.12)} 360deg)`,
                }}
              />
            ))}
            <div
              style={{
                ...ABS,
                inset: 0,
                borderRadius: "50%",
                transform: `translateZ(${KNOB.h + 0.5}px) rotateZ(${knobAngle}deg)`,
                background: `radial-gradient(circle at 50% 50%, ${mix(body, WHITE, 0.05)} 0 55%, ${mix(body, WHITE, 0.16)} 70%, ${mix(body, BLACK, 0.2)} 100%)`,
                boxShadow: `inset 0 0 0 1px ${alpha(WHITE, 0.12)}`,
              }}
            >
              <div
                style={{
                  ...ABS,
                  inset: 0,
                  borderRadius: "50%",
                  background: `repeating-radial-gradient(circle, ${alpha(WHITE, 0.03)} 0 1px, rgba(0,0,0,0) 1px 2px)`,
                }}
              />
              <div
                style={{
                  ...ABS,
                  left: KNOB.r - 2,
                  top: 4,
                  width: 4,
                  height: 7,
                  borderRadius: 2,
                  background: alpha(accent, 1),
                  boxShadow: `0 0 4px ${alpha(accent, 0.6)}`,
                }}
              />
            </div>
          </div>

          {/* ---------------- lid ---------------- */}
          <div
            aria-hidden="true"
            style={{
              ...P3D,
              left: LID_INSET,
              top: LID_INSET,
              width: LID_W,
              height: LID_L,
              transformOrigin: "50% 0",
              transform: `translateZ(${H + 0.8}px) rotateX(${lidOpen ? LID_OPEN_DEG : 0}deg)`,
              transition: reduced
                ? "none"
                : lidOpen
                  ? "transform 900ms cubic-bezier(0.23, 1, 0.32, 1)"
                  : "transform 450ms cubic-bezier(0.77, 0, 0.175, 1)",
            }}
          >
            {/* outer face */}
            <div
              style={{
                ...ABS,
                inset: 0,
                borderRadius: 5,
                backfaceVisibility: "hidden",
                transform: `translateZ(${LID_T}px)`,
                background: `linear-gradient(145deg, ${alpha(WHITE, 0.35)}, rgba(255,255,255,0) 40%, rgba(0,0,0,.08)), ${MATTE_DARK}, ${lidOuter}`,
                boxShadow: `inset 0 0 0 1px ${alpha(WHITE, 0.4)}`,
              }}
            >
              <div
                style={{
                  ...ABS,
                  left: 0,
                  right: 0,
                  top: LID_L * 0.47,
                  textAlign: "center",
                  font: "600 22px/1 ui-sans-serif, system-ui, sans-serif",
                  letterSpacing: 9,
                  textTransform: "uppercase",
                  color: mix(lid, BLACK, 0.5),
                  textShadow: `0 1px 0 ${alpha(WHITE, 0.5)}`,
                }}
              >
                {brandName}
              </div>
            </div>
            {/* inner face */}
            <div
              style={{
                ...ABS,
                inset: 0,
                borderRadius: 5,
                backfaceVisibility: "hidden",
                transform: "rotateX(180deg)",
                background: `linear-gradient(180deg, rgba(0,0,0,.06), rgba(255,255,255,0) 35%, ${alpha(WHITE, 0.18)}), ${MATTE_DARK}, ${lidInner}`,
                boxShadow: `inset 0 0 0 1px ${alpha(BLACK, 0.08)}`,
              }}
            >
              {/* clamp puck, aligned with the spindle when closed */}
              <div
                style={{
                  ...ABS,
                  left: CX - LID_INSET - 26,
                  top: LID_L - (CY - LID_INSET) - 26,
                  width: 52,
                  height: 52,
                  borderRadius: "50%",
                  background: `radial-gradient(circle at 50% 45%, ${mix(lid, WHITE, 0.25)}, ${mix(lid, BLACK, 0.1)} 75%, ${mix(lid, BLACK, 0.22)})`,
                  boxShadow: `0 1px 2px rgba(0,0,0,.25), inset 0 0 0 1px ${alpha(WHITE, 0.3)}`,
                }}
              />
              <div
                style={{
                  ...ABS,
                  left: 0,
                  right: 0,
                  bottom: 26,
                  textAlign: "center",
                  font: "600 13px/1 ui-sans-serif, system-ui, sans-serif",
                  letterSpacing: 7,
                  textTransform: "uppercase",
                  color: mix(lid, BLACK, 0.32),
                  textShadow: `0 1px 0 ${alpha(WHITE, 0.45)}`,
                }}
              >
                {brandName}
              </div>
            </div>
            {/* edges */}
            <div
              style={{
                ...ABS,
                left: 0,
                top: LID_L - LID_T,
                width: LID_W,
                height: LID_T,
                transformOrigin: "50% 100%",
                transform: "rotateX(-90deg)",
                background: `linear-gradient(180deg, ${alpha(WHITE, 0.3)}, ${lidEdge})`,
              }}
            />
            <div
              style={{
                ...ABS,
                left: LID_W - LID_T,
                top: 0,
                width: LID_T,
                height: LID_L,
                transformOrigin: "100% 50%",
                transform: "rotateY(90deg)",
                background: `linear-gradient(90deg, ${alpha(WHITE, 0.25)}, ${lidEdge})`,
              }}
            />
            <div
              style={{
                ...ABS,
                left: 0,
                top: 0,
                width: LID_T,
                height: LID_L,
                transformOrigin: "0 50%",
                transform: "rotateY(-90deg)",
                background: lidEdge,
              }}
            />
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}

export default PortableCdPlayer;
