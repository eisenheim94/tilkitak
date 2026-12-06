import { describe, expect, it } from "vitest";
import { releaseFacts } from "./release-facts";

describe("releaseFacts", () => {
  it("returns all rows in the order colour, pressing, release date", () => {
    expect(
      releaseFacts({ releaseDate: "01/12/2026", color: "Crystal Clear", pressing: "499 примірників" }),
    ).toEqual([
      { label: "Колір", value: "Crystal Clear" },
      { label: "Тираж", value: "499 примірників" },
      { label: "Дата релізу", value: "01/12/2026" },
    ]);
  });

  it("leaves out the rows without a value", () => {
    expect(releaseFacts({ pressing: "20 боксів" })).toEqual([{ label: "Тираж", value: "20 боксів" }]);
    expect(releaseFacts({})).toEqual([]);
  });
});
