const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A simple shape check (x@y.z), not RFC validation. Surrounding spaces are ignored.
export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}
