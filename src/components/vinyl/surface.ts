import type { Product } from "@/data/types";
import type { VinylSurface } from "./vinyl-face";

/** A release's record surface for VinylFace: its own image, its own colour, or none (a black record). */
export function surfaceOf(p: Pick<Product, "disc" | "discColor">): VinylSurface | undefined {
  if (p.disc) return { image: p.disc };
  if (p.discColor) return { color: p.discColor };
  return undefined;
}
