import type { Product } from "@/data/types";

export interface ReleaseFact {
  label: string;
  value: string;
}

/** The edition facts that exist, in the order colour, pressing, release date. */
export function releaseFacts(release: Pick<Product, "color" | "pressing" | "releaseDate">): ReleaseFact[] {
  const rows = [
    { label: "Колір", value: release.color },
    { label: "Тираж", value: release.pressing },
    { label: "Дата релізу", value: release.releaseDate },
  ];
  return rows.filter((r): r is ReleaseFact => Boolean(r.value));
}
