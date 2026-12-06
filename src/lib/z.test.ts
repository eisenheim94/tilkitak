import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Z } from "./z";

const css = readFileSync(
  new URL("../app/globals.css", import.meta.url),
  "utf8",
);

const toCssName = (key: string) =>
  key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

describe("z-index scale", () => {
  for (const [key, value] of Object.entries(Z)) {
    it(`--z-${toCssName(key)} in globals.css equals Z.${key}`, () => {
      const match = css.match(
        new RegExp(`--z-${toCssName(key)}:\\s*(\\d+)\\s*;`),
      );
      expect(match, `--z-${toCssName(key)} is missing`).not.toBeNull();
      expect(Number(match![1])).toBe(value);
    });
  }

  it("has no extra --z-* variables", () => {
    const names = [...css.matchAll(/^\s*--z-([a-z-]+):/gm)].map((m) => m[1]);
    expect(names.sort()).toEqual(Object.keys(Z).map(toCssName).sort());
  });
});
