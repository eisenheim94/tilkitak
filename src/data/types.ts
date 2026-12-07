export type ProductKind = "vinyl" | "cd" | "merch";

export type Badge = "new" | "top" | "recommended" | "exclusive" | "new-format";

export const BADGE_LABEL: Record<Badge, string> = {
  new: "NEW",
  top: "TOP",
  recommended: "ТТР РЕКОМЕНДУЄ",
  exclusive: "ЕКСКЛЮЗИВНО",
  "new-format": "НОВИЙ ФОРМАТ",
};

export type SoundMode = "album" | "artist" | "silent";

export type SpotifySource =
  | { type: "album"; uri: string; trackUris: string[] }
  | { type: "artist"; uri: string };

/** A line of the track list as the live site writes it: position and title, no duration. */
export interface SiteTrack {
  pos: string;
  title: string;
  /** Disc heading as written on the page, for releases that list several discs. */
  disc?: string;
}

export interface Product {
  slug: string;
  /** Absolute live-site URL. */
  url: string;
  kind: ProductKind;
  /** Absent for compilations and merch. */
  artist?: string;
  title: string;
  badges: Badge[];
  priceUah?: number;
  /** Set when the chosen variant shows «Тираж продано» on the live site; absent otherwise. */
  soldOut?: true;
  /** For example "1xLP, Limited Edition, Hand Numbered, 180g". */
  edition?: string;
  /** Colour name as written on the site. */
  color?: string;
  /** For example "499 примірників". */
  pressing?: string;
  /** As written on the site. */
  releaseDate?: string;
  /** "/covers/<slug>.<ext>" */
  cover: string;
  coverWidth: number;
  coverHeight: number;
  /**
   * Circular crop of the cover on the record label: percent, percent, multiplier. Default 50, 50, 1.
   * The point (x%, y%) of the cover is moved to the centre of the circle and the cover is zoomed
   * around it: `object-position` and `transform-origin` are `x% y%`, `transform` is
   * `translate(50-x %, 50-y %) scale(scale)`. A multiplier under 1 shows more of the cover and
   * leaves the dark label background visible around it.
   */
  labelFocus?: { x: number; y: number; scale: number };
  /**
   * "/discs/<slug>.<ext>": the record's own surface (a coloured or marbled pressing), a square seen
   * straight from above with even light and no glare; the record is cut from it as a circle and
   * the label still shows the cover. Absent: a black record. Vinyl only.
   */
  disc?: string;
  /**
   * "#RRGGBB": the colour of a plain coloured pressing that has no surface image (`disc`). The record
   * is that colour under the grooves; the label still shows the cover. Vinyl only.
   */
  discColor?: string;
  inCascade: boolean;
  tracklist?: SiteTrack[];
  spotify?: SpotifySource;
}
