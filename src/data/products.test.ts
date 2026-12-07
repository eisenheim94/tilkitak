import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CASCADE_START, cascadeReleases, findProduct, products, soundModeOf } from "./products";
import { faq, footer, formats, nav } from "./site";

const pub = (p: string) => join(process.cwd(), "public", p);

interface RawVariant {
  title: string;
  attributes: { name: string; value: string }[];
  priceUah: number | null;
}
interface RawProduct {
  slug: string;
  page: { variants: RawVariant[]; trackList: { pos: string | null; title: string }[] | null };
}
const raw: RawProduct[] = JSON.parse(
  readFileSync(join(process.cwd(), "src/data/raw/products.json"), "utf8"),
);
const rawOf = (slug: string) => {
  const r = raw.find((x) => x.slug === slug);
  if (!r) throw new Error(`no raw data for ${slug}`);
  return r;
};

describe("products", () => {
  it("has the 16 new releases with unique slugs", () => {
    expect(products).toHaveLength(16);
    expect(new Set(products.map((p) => p.slug)).size).toBe(16);
  });
  it("has a cover file and a non-empty title for every product", () => {
    for (const p of products) {
      expect(p.title.trim(), p.slug).not.toBe("");
      expect(existsSync(pub(p.cover)), p.cover).toBe(true);
      expect(p.url.startsWith("https://tt-records.com.ua/"), p.slug).toBe(true);
    }
  });
  it("has a file for every record surface, on a vinyl record only", () => {
    const withDisc = products.filter((p) => p.disc !== undefined);
    expect(withDisc.map((p) => p.slug)).toContain("karna-gucul-metal-perevidannia");
    for (const p of withDisc) {
      expect(p.kind, p.slug).toBe("vinyl");
      expect(p.disc?.startsWith("/discs/"), p.slug).toBe(true);
      expect(existsSync(pub(p.disc ?? "")), p.disc).toBe(true);
    }
  });
  it("gives a record its own colour as #RRGGBB, never together with a surface image, on vinyl only", () => {
    const coloured = products.filter((p) => p.discColor !== undefined);
    expect(coloured.find((p) => p.slug === "osinni-pisni")?.discColor).toBe("#FA3701");
    expect(coloured.find((p) => p.slug === "epolets-garmoniia-xaosu")?.discColor).toBe("#D8CFC9");
    for (const p of coloured) {
      expect(p.kind, p.slug).toBe("vinyl");
      expect(p.discColor, p.slug).toMatch(/^#[0-9A-F]{6}$/);
      expect(p.disc, p.slug).toBeUndefined();
    }
  });
  it("never stores an empty optional field", () => {
    for (const p of products)
      for (const [k, v] of Object.entries(p))
        if (typeof v === "string") expect(v.trim(), `${p.slug}.${k}`).not.toBe("");
  });
  it("puts exactly the 12 vinyl releases in the cascade", () => {
    expect(cascadeReleases).toHaveLength(12);
    expect(cascadeReleases.every((p) => p.kind === "vinyl")).toBe(true);
    expect(cascadeReleases.some((p) => p.slug === "pokruc-pkrc-golosni")).toBe(false);
  });
  it("stands Epolets just before Karna in the cascade, and keeps the site's order elsewhere", () => {
    const slugs = cascadeReleases.map((p) => p.slug);
    expect(slugs.indexOf("epolets-garmoniia-xaosu")).toBe(slugs.indexOf("karna-gucul-metal-perevidannia") - 1);
    expect(new Set(slugs).size).toBe(12);
    const rest = slugs.filter((s) => s !== "epolets-garmoniia-xaosu");
    const siteOrder = products.filter((p) => p.inCascade && p.slug !== "epolets-garmoniia-xaosu").map((p) => p.slug);
    expect(rest).toEqual(siteOrder);
  });
  it("opens the shelf on Karna, a release in the cascade", () => {
    expect(CASCADE_START).toBe("karna-gucul-metal-perevidannia");
    expect(cascadeReleases.some((p) => p.slug === CASCADE_START)).toBe(true);
  });
  it("assigns the sound modes from the spec", () => {
    const mode = Object.fromEntries(cascadeReleases.map((p) => [p.slug, soundModeOf(p)]));
    expect(Object.values(mode).filter((m) => m === "album")).toHaveLength(8);
    expect(mode["jevgen-xmara-rizdviani-istoriyi"]).toBe("artist");
    expect(mode["jevsan-zillia-yusan-zillia"]).toBe("artist");
    expect(mode["kolo-pisen"]).toBe("silent");
    expect(mode["osinni-pisni"]).toBe("silent");
  });
  it("lists track URIs for every album source", () => {
    for (const p of cascadeReleases)
      if (p.spotify?.type === "album") {
        expect(p.spotify.trackUris.length, p.slug).toBeGreaterThan(0);
        expect(p.spotify.trackUris.every((u) => u.startsWith("spotify:track:")), p.slug).toBe(true);
      }
  });
  it("keeps every label crop a full circle", () => {
    for (const p of products) {
      if (!p.labelFocus) continue;
      const { x, y, scale } = p.labelFocus;
      expect(scale, p.slug).toBeGreaterThanOrEqual(1);
      expect(x, p.slug).toBeGreaterThanOrEqual(0);
      expect(x, p.slug).toBeLessThanOrEqual(100);
      expect(y, p.slug).toBeGreaterThanOrEqual(0);
      expect(y, p.slug).toBeLessThanOrEqual(100);
      // The zoomed cover must still reach every edge of the circle.
      const lo = 50 / scale - 1e-9;
      const hi = 100 - 50 / scale + 1e-9;
      expect(x, `${p.slug} x leaves a gap`).toBeGreaterThanOrEqual(lo);
      expect(x, `${p.slug} x leaves a gap`).toBeLessThanOrEqual(hi);
      expect(y, `${p.slug} y leaves a gap`).toBeGreaterThanOrEqual(lo);
      expect(y, `${p.slug} y leaves a gap`).toBeLessThanOrEqual(hi);
    }
  });
  it("marks the sold-out vinyl of КОМУ ВНИЗ", () => {
    expect(findProduct("komu-vniz-komu-vniz-1990")?.soldOut).toBe(true);
    expect(products.filter((p) => p.soldOut).map((p) => p.slug)).toEqual(["komu-vniz-komu-vniz-1990"]);
  });
  it("lists the four discs of Коло пісень with 43 tracks", () => {
    const t = findProduct("kolo-pisen")?.tracklist ?? [];
    expect(t).toHaveLength(43);
    expect(new Set(t.map((x) => x.disc)).size).toBe(4);
    expect(t.every((x) => x.disc)).toBe(true);
  });
  it("uses the Spotify URIs given in the spec", () => {
    const uri = (slug: string) => products.find((p) => p.slug === slug)?.spotify?.uri;
    expect(uri("komu-vniz-komu-vniz-1990")).toBe("spotify:album:4xZEa7qrBtBTOK3SCzu1k5");
    expect(uri("mertvii-piven-eto")).toBe("spotify:album:7v5p0eiw4gCG2JhczHxv2x");
    expect(uri("jevgen-xmara-rizdviani-istoriyi")).toBe("spotify:artist:2R8q4HIzAzdCpf8gulTmWy");
  });
});

describe("products against the raw scrape", () => {
  it("takes edition, colour, pressing, date and price from a raw variant of the same slug", () => {
    for (const p of products) {
      const variants = rawOf(p.slug).page.variants;
      const attr = (name: string) =>
        variants.flatMap((v) => v.attributes.filter((a) => a.name === name).map((a) => a.value));
      if (p.edition) expect(variants.map((v) => v.title), `${p.slug}.edition`).toContain(p.edition);
      if (p.color) expect(attr("Колір:"), `${p.slug}.color`).toContain(p.color);
      if (p.pressing) expect(attr("Тираж:"), `${p.slug}.pressing`).toContain(p.pressing);
      if (p.releaseDate) expect(attr("Дата релізу:"), `${p.slug}.releaseDate`).toContain(p.releaseDate);
      if (p.priceUah !== undefined)
        expect(variants.map((v) => v.priceUah), `${p.slug}.priceUah`).toContain(p.priceUah);
    }
  });
  it("takes every track from the raw track lines of the same slug", () => {
    for (const p of products) {
      if (!p.tracklist) continue;
      const lines = rawOf(p.slug).page.trackList ?? [];
      for (const t of p.tracklist)
        expect(
          lines.some((l) => l.pos === t.pos && l.title === t.title),
          `${p.slug} ${t.pos} ${t.title}`,
        ).toBe(true);
    }
  });
});

describe("site", () => {
  it("has the navigation, formats, FAQ and footer from the live site", () => {
    expect(nav.map((n) => n.label)).toEqual(["Ми видаємо", "Хочеш видатись", "Наші проєкти", "Контакти"]);
    expect(formats.map((f) => f.label)).toEqual(["Вініл", "CD диски", "Аудіокасети", "Мерч"]);
    expect(faq).toHaveLength(5);
    expect(footer.groups).toHaveLength(3);
    expect(footer.socials.map((s) => s.name).sort()).toEqual(["facebook", "instagram", "tiktok", "youtube"]);
    for (const f of formats) expect(existsSync(pub(f.image)), f.image).toBe(true);
  });
});
