const NARROW_NBSP = "\u202f";

/** 2700 -> "2 700 грн" (U+202F between thousands, a normal space before the currency). */
export function formatPrice(uah: number): string {
  const grouped = Math.round(Number.isFinite(uah) ? uah : 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, NARROW_NBSP);
  return `${grouped} грн`;
}

/** Milliseconds as mm:ss, clamped at 00:00 for negative or non-finite input. */
export function formatClock(ms: number): string {
  const totalSeconds = Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 1000)) : 0;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
