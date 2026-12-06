import { describe, expect, it } from "vitest";
import { parseAnswer } from "./faq-answer";

describe("parseAnswer", () => {
  it("turns consecutive '* ' lines into one list", () => {
    expect(parseAnswer("* one\n* two\n* three")).toEqual([
      { kind: "ul", items: ["one", "two", "three"] },
    ]);
  });

  it("keeps a lead-in line as a paragraph and starts a new list after other text", () => {
    expect(parseAnswer("Rules:\n* a\n* b\nClosing line\n* c")).toEqual([
      { kind: "p", text: "Rules:", strong: false },
      { kind: "ul", items: ["a", "b"] },
      { kind: "p", text: "Closing line", strong: false },
      { kind: "ul", items: ["c"] },
    ]);
  });

  it("marks a numbered lead-in as strong but not as a list", () => {
    expect(parseAnswer("1. Type:\n* belt")).toEqual([
      { kind: "p", text: "1. Type:", strong: true },
      { kind: "ul", items: ["belt"] },
    ]);
  });

  it("returns a single paragraph for an answer with no list", () => {
    expect(parseAnswer("Just one paragraph.")).toEqual([
      { kind: "p", text: "Just one paragraph.", strong: false },
    ]);
  });

  it("skips blank lines", () => {
    expect(parseAnswer("a\n\nb")).toHaveLength(2);
  });
});
