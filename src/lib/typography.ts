const SPACE_BEFORE_DASH = / ([—–])/g;

/**
 * Turns the space before an em or en dash into a no-break space (U+00A0), so a dash
 * never starts a line: it stays at the end of the previous one. Everything else is left alone.
 */
export function nbspBeforeDash(text: string): string {
  return text.replace(SPACE_BEFORE_DASH, " $1");
}
