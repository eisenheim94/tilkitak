import { describe, expect, it } from "vitest";
import { groupByDisc } from "./disc-groups";

describe("groupByDisc", () => {
  it("puts tracks without a disc heading into one unnamed group", () => {
    const groups = groupByDisc([
      { pos: "А1", title: "Один" },
      { pos: "А2", title: "Два" },
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].heading).toBeNull();
    expect(groups[0].tracks.map((t) => t.index)).toEqual([0, 1]);
  });

  it("groups consecutive tracks of one disc and starts a new group for the next", () => {
    const groups = groupByDisc([
      { pos: "А1", title: "Один", disc: "Диск 1" },
      { pos: "В1", title: "Два", disc: "Диск 1" },
      { pos: "А1", title: "Три", disc: "Диск 2" },
      { pos: "В1", title: "Чотири", disc: "Диск 2" },
    ]);
    expect(groups.map((g) => g.heading)).toEqual(["Диск 1", "Диск 2"]);
    expect(groups.map((g) => g.tracks.map((t) => t.track.title))).toEqual([
      ["Один", "Два"],
      ["Три", "Чотири"],
    ]);
  });

  it("keeps the index in the whole list, so repeated positions stay apart", () => {
    const groups = groupByDisc([
      { pos: "А1", title: "Один", disc: "Диск 1" },
      { pos: "А1", title: "Два", disc: "Диск 2" },
    ]);
    expect(groups.flatMap((g) => g.tracks.map((t) => t.index))).toEqual([0, 1]);
  });

  it("returns no groups for an empty list", () => {
    expect(groupByDisc([])).toEqual([]);
  });
});
