import type { CSSProperties } from "react";
import Image from "next/image";

export interface VinylFaceProps {
  cover: string;
  alt: string;
  /** Circular crop of the cover on the label, see `Product.labelFocus`. Default 50, 50, 1. */
  labelFocus?: { x: number; y: number; scale: number };
  /** Static highlight, fixed to the record: it turns when the record turns. Default true. */
  sheen?: boolean;
  /** Strength of the highlight, 0 to 1. Default 1. */
  sheenOpacity?: number;
  /** Load the image immediately instead of lazily. Default false. */
  eager?: boolean;
  className?: string;
}

// Everything below is in percent of the record's radius, so the face scales with its parent.
// The label is 46% of the diameter, the spindle hole 2.4%.
const LABEL = 46;
const HOLE = 2.4;

/** The grooved field (56% to 94% of the radius). Exported for anything that has to stay off the label. */
export const VINYL_FIELD_MASK = "radial-gradient(circle closest-side, transparent 0 55%, #000 56% 94%, transparent 95%)";
const FIELD_MASK = VINYL_FIELD_MASK;
const SPINDLE_MASK = `radial-gradient(circle closest-side, transparent ${HOLE}%, #000 ${HOLE + 0.4}%)`;

const fill: CSSProperties = { position: "absolute", inset: 0, borderRadius: "50%" };

const root: CSSProperties = {
  ...fill,
  overflow: "hidden",
  background: "#0c0c0c",
  WebkitMaskImage: SPINDLE_MASK,
  maskImage: SPINDLE_MASK,
};

// Fine grooves: a thin light line and a thin dark line, about 2.4% of the radius per turn (finer than that turns to moire when the record is small).
const grooves: CSSProperties = {
  ...fill,
  background:
    "repeating-radial-gradient(circle closest-side, transparent 0, rgba(255,255,255,.11) .9%, transparent 1.7%, rgba(0,0,0,.4) 2%, transparent 2.4%)",
  WebkitMaskImage: FIELD_MASK,
  maskImage: FIELD_MASK,
};

// Smooth parts of the record: the band by the label, three gaps between tracks,
// and the lead-in rim.
const bands: CSSProperties = {
  ...fill,
  background: [
    "radial-gradient(circle closest-side, transparent 0 94.5%, #161616 95% 99%, transparent 99.4%)",
    "radial-gradient(circle closest-side, transparent 0 63.4%, rgba(255,255,255,.04) 63.8% 64.4%, transparent 64.8%, transparent 75.4%, rgba(255,255,255,.04) 75.8% 76.4%, transparent 76.8%, transparent 86.4%, rgba(255,255,255,.04) 86.8% 87.4%, transparent 87.8%)",
    `radial-gradient(circle closest-side, transparent 0 ${LABEL}%, #171717 ${LABEL + 1}% 55%, transparent 56%)`,
  ].join(","),
};

// Two opposite soft glares, like light across a pressed record.
const GLARE =
  "conic-gradient(from 25deg, transparent 0deg, rgba(255,255,255,.13) 8deg, rgba(255,255,255,.28) 20deg, rgba(255,255,255,.13) 34deg, transparent 58deg, transparent 180deg, rgba(255,255,255,.07) 189deg, rgba(255,255,255,.14) 200deg, rgba(255,255,255,.07) 214deg, transparent 238deg, transparent 360deg)";
/** The sheen layer: light fixed to the record, so it turns when the record turns. Fills the record's box. */
export const VINYL_SHEEN: CSSProperties = {
  ...fill,
  mixBlendMode: "screen",
  background: GLARE,
  WebkitMaskImage: FIELD_MASK,
  maskImage: FIELD_MASK,
};

/**
 * Light on a record lying in the player's well: white only, on the grooved field. It belongs to
 * the platter, not to the record, so the record turns under it. Fills the record's box. The player
 * draws it over the spinning record, and the flying copy fades it in on its way to the well.
 */
export const PLATTER_GLARE: CSSProperties = {
  ...fill,
  pointerEvents: "none",
  background:
    "conic-gradient(from 305deg, rgba(255,255,255,0) 0deg, rgba(255,255,255,.16) 9deg, rgba(255,255,255,0) 24deg, rgba(255,255,255,0) 180deg, rgba(255,255,255,.1) 189deg, rgba(255,255,255,0) 204deg)",
  WebkitMaskImage: FIELD_MASK,
  maskImage: FIELD_MASK,
};

// A thin light line on the very edge so the silhouette separates from a near-black page.
const rim: CSSProperties = {
  ...fill,
  boxShadow: "inset 0 0 0 1px rgba(255,255,255,.18)",
};

const labelBox: CSSProperties = {
  position: "absolute",
  left: `${50 - LABEL / 2}%`,
  top: `${50 - LABEL / 2}%`,
  width: `${LABEL}%`,
  height: `${LABEL}%`,
  borderRadius: "50%",
  overflow: "hidden",
  background: "#0c0c0c",
};

// Same crop as the data preview: the point (x%, y%) of the cover goes to the middle of the label.
function cropStyle(focus: { x: number; y: number; scale: number }): CSSProperties {
  const { x, y, scale } = focus;
  return {
    objectFit: "cover",
    objectPosition: `${x}% ${y}%`,
    transformOrigin: `${x}% ${y}%`,
    transform: `translate(${50 - x}%, ${50 - y}%) scale(${scale})`,
  };
}

const labelRim: CSSProperties = {
  ...fill,
  boxShadow: "inset 0 0 0 1px rgba(0,0,0,.55), inset 0 0 6px 1px rgba(0,0,0,.35)",
};

/**
 * A black record with a cover on its label. Fills its parent: the parent decides the size
 * and gives the face a square box. Pure markup, no state.
 */
export function VinylFace({
  cover,
  alt,
  labelFocus = { x: 50, y: 50, scale: 1 },
  sheen = true,
  sheenOpacity = 1,
  eager = false,
  className,
}: VinylFaceProps) {
  return (
    <span style={root} className={className}>
      <span aria-hidden="true" style={grooves} />
      <span aria-hidden="true" style={bands} />
      <span aria-hidden="true" style={rim} />
      {sheen ? <span aria-hidden="true" style={{ ...VINYL_SHEEN, opacity: sheenOpacity }} /> : null}
      <span style={labelBox}>
        <Image
          src={cover}
          alt={alt}
          fill
          sizes="240px"
          loading={eager ? "eager" : "lazy"}
          draggable={false}
          decoding="async"
          style={cropStyle(labelFocus)}
        />
        <span aria-hidden="true" style={labelRim} />
      </span>
    </span>
  );
}
