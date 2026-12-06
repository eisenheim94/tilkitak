import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cascadeReleases, products, soundModeOf } from "./products";
import { faq, footer, formats, nav } from "./site";

const pub = (p: string) => join(process.cwd(), "public", p);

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
  it("uses the Spotify URIs given in the spec", () => {
    const uri = (slug: string) => products.find((p) => p.slug === slug)?.spotify?.uri;
    expect(uri("komu-vniz-komu-vniz-1990")).toBe("spotify:album:4xZEa7qrBtBTOK3SCzu1k5");
    expect(uri("mertvii-piven-eto")).toBe("spotify:album:7v5p0eiw4gCG2JhczHxv2x");
    expect(uri("jevgen-xmara-rizdviani-istoriyi")).toBe("spotify:artist:2R8q4HIzAzdCpf8gulTmWy");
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
