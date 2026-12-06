# TilkiTak Records Home Page Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A one-page Next.js prototype of the TilkiTak Records home page whose hero is a cascade of vinyl records that turns into a record player synced to a visible Spotify embed.

**Architecture:** A server-rendered page composed of section components, with client islands for the hero stage, the now-playing bar and small interactive pieces. All playback logic lives in a pure reducer (`reduce`, `commandsFor`, `elapsedMs`) that a React provider wires to the Spotify iFrame API; the two vendored components (carousel, player) are presentational and controlled from outside. Content is a static, typed data file generated once from the live site.

**Tech Stack:** Next 16 (App Router), React 19, TypeScript, Tailwind 4, shadcn/ui, `motion`, `@phosphor-icons/react`, Vitest, Playwright (screenshots and one sound check), pnpm.

**Spec:** `docs/superpowers/specs/2026-12-06-tt-records-redesign-design.md` (Ukrainian). Read it before your task. Where this plan and the spec disagree, the spec wins; report the conflict.

## Global Constraints

- Read the relevant page in `node_modules/next/dist/docs/` before writing Next.js code. Do not rely on remembered APIs. Same for shadcn, Tailwind 4 and `motion`: check the installed version's docs or types.
- No AI or assistant attribution anywhere: not in code comments, file headers, commit messages, package metadata or page text.
- Do not run `git add`, `git commit` or any other git write command. Report the files you changed; the controller commits.
- Never delete or move anything outside `/Users/demyd/Claude/tilkitak`. State what a delete removes and `ls` it first.
- One dev server is already running at `http://localhost:3210` (started by the controller). Do not start another one and do not run `pnpm build`; use `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm shots`. Other tasks may be editing other files at the same time: ignore type or lint errors in files that are not yours, and list them in your report.
- UI language is Ukrainian. Use only copy that exists in `src/data/site.ts`, `src/data/products.ts` or this plan. Do not invent marketing copy, prices, quotes or track names.
- No em dash or en dash in any new string you write (labels, buttons, alt text, aria labels). Copy taken verbatim from the live site keeps its own punctuation.
- Theme: one dark theme. Background `#101010`, surfaces `#1B1B1B` / `#202020`, lines `#3E3E3E`, text `#FAFAFA` / `#BCBCBC` / `#808080`. No pure `#000` or `#fff`.
- Radius is 0 for every UI element. Exceptions: the 3D player and the Spotify iframe.
- The spectrum gradient `linear-gradient(90deg, #97AFCA 0%, #4100F7 16.8%, #19146F 30%, #1A1414 41.5%, #341715 48%, #FF4733 62%, #FF712D 70%, #F6EC32 86.5%, #9AF0E0 100%)` is used only for release badges, the playback progress line and the focus ring. `#FF4733` only on the player and on form errors.
- Primary button: `#FAFAFA` background, `#101010` text. One label per intent: «Зв'язатися з нами», «Детальніше», «Дивитися всі».
- Fonts: `font-display` = Sporting Grotesque UA (400, 700), `font-sans` = Onest, `font-mono` = JetBrains Mono. Section headings no larger than `text-5xl` on desktop. No mid-word breaks in Ukrainian words.
- Motion: animate only `transform` and `opacity` in new code; never `transition: all`; never `ease-in`; no `scroll` event listeners. Entry easing `cubic-bezier(0.23, 1, 0.32, 1)`, on-screen movement `cubic-bezier(0.77, 0, 0.175, 1)`. Pressable elements get `scale(0.97)` on `:active` over 160 ms. Hover effects only inside `@media (hover: hover) and (pointer: fine)`.
- `prefers-reduced-motion: reduce` removes all movement (fades stay).
- Icons: `@phosphor-icons/react` only. No hand-drawn icon SVGs, no lucide.
- Every control does something. No dead buttons, links or knobs.
- At most three small uppercase eyebrow labels on the whole page; the hero uses one («Нові релізи»). Sections other than the hero use none.
- Layout must work at 390, 768 and 1440 px wide with no horizontal scroll. Use `min-h-[100dvh]`-style units, never `h-screen`.
- z-index values come only from `src/lib/z.ts`.
- External links to the live site open in a new tab with `rel="noopener noreferrer"`.
- Verified Spotify facts are in spec section 7. Use only the documented controller methods listed there.

## Review Focus

1. **Spotify script blocked or offline.** With `open.spotify.com` unreachable, choosing a record must still open the player, and within 15 s it must fall back to silent mode with the «Spotify зараз недоступний» line. Nothing may stay stuck on a loading state. Test: Task 3 (`engine-unavailable` cases), Task 7 step 5.
2. **Quick switching between records.** Select A, go back, select B fast: a late `paused` update from A must not flip B out of `starting`, and B must not show A's track number. Test: Task 3.
3. **Playback started inside the Spotify embed.** The visitor presses play or picks a song in the iframe while our state is `idle`, `paused` or `blocked`: the record must spin and the LCD must run. Test: Task 3.
4. **Autoplay blocked.** No playing update within 2.5 s of `play()`: state becomes `blocked`, LCD shows `PLAY`, the next press of the play key resumes. Test: Task 3.
5. **Long titles in the wide display font at 390 px.** «Гуцул-Mетал (Перевидання)» and «РІЗДВЯНІ ІСТОРІЇ» must stay within two lines and inside the viewport in the hero, the release panel and the now-playing bar. Test: Task 6 step 5, Task 7 step 5, Task 9 step 4.

---

## File Structure

```
CLAUDE.md                                   project guide (kept current by every task)
docs/reference/{cd-prompt,vinyl-prompt}.txt original component sources
scripts/fetch-data.mjs                      one-off scraper, writes src/data/raw/*.json and public assets
scripts/shots.mjs                           screenshot helper
scripts/check-sound.mjs                     end-to-end sound check
public/fonts/                               SportingGrotesque-{Regular,Bold}.otf
public/covers/<slug>.<ext>                  full-size covers
public/site/                                logo, category images, section images, payment logos
src/app/{layout.tsx,page.tsx,globals.css}
src/app/dev/<name>/page.tsx                 preview routes used for screenshots (kept in the prototype)
src/lib/{z.ts,format.ts,utils.ts}
src/data/{types.ts,products.ts,site.ts,products.test.ts}
src/lib/playback/{types.ts,reducer.ts,reducer.test.ts,spotify-api.ts}
src/components/playback/{playback-provider.tsx,spotify-embed-slot.tsx,use-elapsed.ts,cart-provider.tsx}
src/components/vinyl/vinyl-face.tsx
src/components/ui/                          shadcn components + disc-cascade-carousel.tsx + portable-cd-player.tsx
src/components/hero/{hero-stage.tsx,shelf-view.tsx,player-view.tsx,release-panel.tsx,silent-tracklist.tsx,flying-vinyl.tsx}
src/components/site/{header.tsx,mobile-nav.tsx,footer.tsx,now-playing-bar.tsx,reveal.tsx}
src/components/sections/{formats.tsx,new-arrivals.tsx,product-card.tsx,services.tsx,about.tsx,faq.tsx,newsletter.tsx}
```

Task order and dependencies: 1 → 2 → {3, 4, 5, 8, 9a, 9b in any order} → 6 → 7 → 10. Tasks in braces touch disjoint files.

---

### Task 1: Scaffold, tokens, fonts, tooling

**Files:**
- Create: the Next project in the repo root, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx` (placeholder), `src/app/dev/tokens/page.tsx`, `src/lib/z.ts`, `src/lib/format.ts`, `src/lib/format.test.ts`, `scripts/shots.mjs`, `public/fonts/*`, `vitest.config.ts`
- Modify: `CLAUDE.md` (fill the Commands section with what actually works), `.gitignore`

**Interfaces:**
- Produces:
  - `package.json` scripts: `dev` (`next dev -p 3210`), `build`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `shots` (`node scripts/shots.mjs`).
  - `src/lib/z.ts`: `export const Z = { base: 0, stage: 10, header: 40, nowPlaying: 45, overlay: 50, toast: 60 } as const`.
  - `src/lib/format.ts`: `formatPrice(uah: number): string` (`2700` → `"2 700 грн"`, narrow no-break space U+202F as the thousands separator, normal space before `грн`), `formatClock(ms: number): string` (`0` → `"00:00"`, `83500` → `"01:23"`, negative → `"00:00"`).
  - Tailwind theme tokens usable as classes: `bg-background` `#101010`, `bg-surface` `#1B1B1B`, `bg-surface-2` `#202020`, `border-line` `#3E3E3E`, `text-foreground` `#FAFAFA`, `text-muted` `#BCBCBC`, `text-subtle` `#808080`, `text-accent`/`bg-accent` `#FF4733`, `bg-spectrum` (the gradient, as a utility class), `font-display`, `font-sans`, `font-mono`. CSS variables `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` and `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`.
  - `scripts/shots.mjs`: `pnpm shots <path> [--name <name>] [--widths 390,768,1440] [--click <css selector>]... [--wait <ms>] [--viewport-only]`. Opens `http://localhost:3210<path>` in headless Chromium, runs the clicks in order, waits, and writes `.shots/<name>-<width>.png` (full page unless `--viewport-only`). Prints each file path and `document.documentElement.scrollWidth > innerWidth` as `overflow: true|false` per width. Exit code 1 if any width overflows.
  - shadcn components installed: `button`, `sheet`, `accordion`, `input`, `label`, `sonner`.

- [ ] **Step 1: Scaffold.** `create-next-app` (latest 16.x) into the repo root with TypeScript, Tailwind, ESLint, App Router, `src/` directory, import alias `@/*`, pnpm. The root already holds `.git`, `docs/` and `CLAUDE.md`. If the tool refuses a non-empty directory, scaffold into `./_scaffold`, move its contents up (do not overwrite `CLAUDE.md`, `docs/` or `.git`), then remove the empty `./_scaffold`. If the scaffold produced its own `CLAUDE.md` or `AGENTS.md`, keep `AGENTS.md` and merge anything useful into the existing `CLAUDE.md`.
- [ ] **Step 2: Dependencies.** Add `motion`, `@phosphor-icons/react`; dev: `vitest`, `playwright`. Run `shadcn init` (check its docs for Tailwind 4 and for choosing a non-lucide icon library; if it cannot use Phosphor, remove lucide usages from the generated components by hand) and add the six components listed above. Set the shadcn radius variable to `0`.
- [ ] **Step 3: Fonts.** Download `https://tt-records.com.ua/front/fonts/SportingGrotesque/SportingGrotesque-Regular.otf` and `...-Bold.otf` into `public/fonts/`. Wire them with `next/font/local` as `--font-display` (weights 400 and 700). Wire Onest and JetBrains Mono with `next/font/google`, subsets `latin` and `cyrillic`. If `next/font` reports no Cyrillic subset for either, use Manrope / IBM Plex Mono instead and say so in the report.
- [ ] **Step 4: Tokens and layout.** `globals.css` defines the tokens above and maps shadcn's variables onto them (dark values only, no light theme). `layout.tsx`: `<html lang="uk">`, the three font variables on `<body>`, `bg-background text-foreground font-sans antialiased`, metadata title «ТількиТак Records». A global `:focus-visible` style: 2 px outline using the spectrum gradient (a `border-image` or an outline in `#FAFAFA` with a spectrum `box-shadow` ring; pick whichever renders reliably) with 2 px offset. A global `@media (prefers-reduced-motion: reduce)` block that sets `animation-duration: 0.01ms` and `transition-duration: 0.01ms` for transform-based motion.
- [ ] **Step 5: Write the failing test** `src/lib/format.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { formatClock, formatPrice } from "./format";

describe("formatPrice", () => {
  it("groups thousands and appends the currency", () => {
    expect(formatPrice(2700)).toBe("2 700 грн");
    expect(formatPrice(950)).toBe("950 грн");
    expect(formatPrice(12500)).toBe("12 500 грн");
  });
});

describe("formatClock", () => {
  it("formats milliseconds as mm:ss", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(83500)).toBe("01:23");
    expect(formatClock(-5)).toBe("00:00");
    expect(formatClock(3599999)).toBe("59:59");
  });
});
```

- [ ] **Step 6:** Run `pnpm test`. Expected: FAIL, `format` has no exports.
- [ ] **Step 7:** Implement `formatPrice` and `formatClock` in `src/lib/format.ts`, and `src/lib/z.ts`.
- [ ] **Step 8:** Run `pnpm test`. Expected: PASS.
- [ ] **Step 9: Screenshot helper and tokens page.** Write `scripts/shots.mjs` per the interface. `src/app/dev/tokens/page.tsx` shows: the three fonts with the pangram «Жебракують філософи при ґанку церкви в Гадячі, ще й шатро їхнє п'яне знаємо» and the digits `0123456789`, every colour token as a swatch, the spectrum bar, a primary and a secondary `Button`, an `Input` with a label.
- [ ] **Step 10: Verify.** This task is the one exception to the dev-server and build rules in Global Constraints: no shared server exists yet. Run `pnpm build` once and confirm it succeeds. Start `pnpm dev` yourself in the background, run `pnpm typecheck && pnpm lint && pnpm test`, then `pnpm shots /dev/tokens --name tokens`, and stop your dev server before you finish (confirm port 3210 is free). Expected: all pass, `overflow: false` at all three widths. Open the three PNGs and confirm Cyrillic renders in Sporting Grotesque (wide letterforms) with no fallback-font glyphs.
- [ ] **Step 11:** Update `CLAUDE.md` Commands section with the exact commands that worked. Report files changed. Controller commit message: `Scaffold Next app with brand tokens, fonts and tooling`.

---

### Task 2: Content data and assets

**Files:**
- Create: `scripts/fetch-data.mjs`, `src/data/raw/*.json` (scraper output), `src/data/types.ts`, `src/data/products.ts`, `src/data/site.ts`, `src/data/products.test.ts`, `public/covers/*`, `public/site/*`, `src/app/dev/data/page.tsx`

**Interfaces:**
- Produces (`src/data/types.ts`):

```ts
export type ProductKind = "vinyl" | "cd" | "merch";
export type Badge = "new" | "top" | "recommended" | "exclusive" | "new-format";
export const BADGE_LABEL: Record<Badge, string>; // NEW, TOP, ТТР РЕКОМЕНДУЄ, ЕКСКЛЮЗИВНО, НОВИЙ ФОРМАТ
export type SoundMode = "album" | "artist" | "silent";
export type SpotifySource =
  | { type: "album"; uri: string; trackUris: string[] }
  | { type: "artist"; uri: string };
export interface SiteTrack { pos: string; title: string }
export interface Product {
  slug: string;
  url: string;                 // absolute live-site URL
  kind: ProductKind;
  artist?: string;             // absent for compilations and merch
  title: string;
  badges: Badge[];
  priceUah?: number;
  edition?: string;            // e.g. "1xLP, Limited Edition, Hand Numbered, 180g"
  color?: string;              // colour name as written on the site
  pressing?: string;           // e.g. "499 примірників"
  releaseDate?: string;        // as written on the site
  cover: string;               // "/covers/<slug>.<ext>"
  coverWidth: number;
  coverHeight: number;
  labelFocus?: { x: number; y: number; scale: number }; // percent, percent, multiplier; default 50, 50, 1
  inCascade: boolean;
  tracklist?: SiteTrack[];
  spotify?: SpotifySource;
}
```

- Produces (`src/data/products.ts`): `products: Product[]` (16, in live-site order), `cascadeReleases: Product[]` (the 12 with `inCascade`), `findProduct(slug: string): Product | undefined`, `soundModeOf(p: Product): SoundMode`.
- Produces (`src/data/site.ts`):

```ts
export const LIVE = "https://tt-records.com.ua";
export const logo: { src: string; width: number; height: number };
export const nav: { label: string; href: string }[];                       // 4 items, spec 6.1
export const account: { favorites: string; cabinet: string; cart: string }; // live-site URLs
export const formats: { label: string; href: string; image: string; width: number; height: number }[]; // Вініл, CD диски, Аудіокасети, Мерч
export const services: { heading: string; body: string; image: string; width: number; height: number; cta: { label: string; href: string } };
export const about: { statement: string; body: string; href: string };
export const faq: { q: string; a: string }[];                               // 5
export const newsletter: { heading: string; label: string; button: string };
export const footer: {
  groups: { title: string; links: { label: string; href: string }[] }[];    // 3
  socials: { name: "facebook" | "instagram" | "youtube" | "tiktok"; href: string }[];
  payments: { name: string; src: string }[];
  copyright: string;
};
```

- [ ] **Step 1: Write the failing test** `src/data/products.test.ts`:

```ts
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
```

- [ ] **Step 2:** Run `pnpm test src/data`. Expected: FAIL, modules not found.
- [ ] **Step 3: Write `scripts/fetch-data.mjs`.** It fetches, with a plain browser User-Agent and no personal data:
  - the home page `https://tt-records.com.ua/` (nav, category tiles, the «Відтворюй своє звучання» block, the «Про нас» block, the five FAQ items, footer groups, socials, payment logos, copyright line);
  - `/about` (mission text) and `/want-to-go-out` (services text);
  - the 16 product pages listed in spec section 8 (title, badges from the home grid, price, edition line, «Колір», «Тираж», «Дата релізу», «Тип носія», track list, the Spotify `iframe` src, the full-size cover at `/storage/catalog_products/<id>/image/<file>`);
  - for each album URI, `https://open.spotify.com/embed/album/<id>` and reads `props.pageProps.state.data.entity.trackList[].uri` from the `__NEXT_DATA__` JSON.
  It downloads covers to `public/covers/<slug>.<ext>`, the logo (`/storage/settings/5/image/group.png`), the four category images (`/storage/menu_items/313/image/plativki.jpg` vinyl, `/308/image/sd.jpg` CD, `/309/image/kaseti.jpg` cassettes, `/310/image/merc.jpg` merch), the services images (`/storage/static_blocks/6/image/image-409223774.jpg` and `/storage/static_blocks/6/secondary_image/image.jpg`) and the payment logos (`/front/img/payments/mastercard-logo.svg`, `visa-logo.svg`) to `public/site/`. It writes what it found, untouched, to `src/data/raw/products.json` and `src/data/raw/site.json`, including image pixel sizes.
- [ ] **Step 4: Run it** (`node scripts/fetch-data.mjs`) and read the raw JSON. Compare each product against its live page by eye for at least: price, colour, pressing, track count.
- [ ] **Step 5: Write `products.ts` and `site.ts` by hand from the raw JSON.** Rules:
  - Split artist and title manually (`"Мертвий Півень – Ето"` → artist `Мертвий Півень`, title `Ето`). `КОЛО ПІСЕНЬ` and `Осінні пісні` have no artist. Keep the site's capitalisation of names, but do not keep ALL-CAPS titles except where the artist writes it that way (`YUVI`, `КОМУ ВНИЗ`).
  - Omit any field the page does not state. Never write an empty string.
  - `komu-vniz-komu-vniz-1990` is `kind: "vinyl"`, `inCascade: true`. Its page shows the CD variant by default: include `color`, `pressing`, `priceUah` only if the page markup lets you attribute them to the vinyl variant; otherwise omit them.
  - `pokruc-pkrc-golosni` is `kind: "cd"`, `inCascade: false`. The three merch items are `kind: "merch"`.
  - Spotify URIs must equal the table in spec section 8. Do not search Spotify for the two releases that have none.
  - `newsletter`: heading «Дізнавайтесь про новинки першими», label «Електронна пошта», button «Підписатись».
  - `services.heading`: «Створимо нову музичну історію разом.»; `services.cta`: «Зв'язатися з нами» → `/contacts`.
  - `about.statement`: «ТІЛЬКИТАК Records — незалежний український лейбл, заснований у 2023 році.»
  - `footer.copyright`: the live site's line with the year changed to 2026.
- [ ] **Step 6:** Run `pnpm test src/data`. Expected: PASS.
- [ ] **Step 7: Check the circular crops.** `src/app/dev/data/page.tsx` renders every cascade cover twice: as a square, and cropped to a circle at 46% scale (`border-radius: 50%`, `object-fit: cover`, `object-position` from `labelFocus`). Run `pnpm shots /dev/data --name data --widths 1440`, open the PNG, and set `labelFocus` for any cover whose circle cuts through the main subject or the title. Re-run until each crop reads well.
- [ ] **Step 8:** `pnpm typecheck && pnpm lint`. Report files changed, plus any product whose data you could not verify. Controller commit message: `Add product and site content from the live site`.

---

### Task 3: Playback logic, provider, cart

**Files:**
- Create: `src/lib/playback/types.ts`, `src/lib/playback/reducer.ts`, `src/lib/playback/reducer.test.ts`, `src/lib/playback/spotify-api.ts`, `src/components/playback/playback-provider.tsx`, `src/components/playback/spotify-embed-slot.tsx`, `src/components/playback/use-elapsed.ts`, `src/components/playback/cart-provider.tsx`, `src/app/dev/playback/page.tsx`

**Interfaces:**
- Consumes: `Product`, `SoundMode`, `findProduct`, `soundModeOf`, `cascadeReleases` (Task 2).
- Produces (`src/lib/playback/types.ts`):

```ts
import type { SoundMode } from "@/data/types";

export type EngineStatus = "loading" | "ready" | "unavailable";
export type PlayStatus = "idle" | "starting" | "playing" | "paused" | "blocked";

export interface PlaybackState {
  view: "shelf" | "player";
  slug: string | null;
  engine: EngineStatus;
  declaredMode: SoundMode;   // from the product data
  uri: string | null;        // Spotify URI of the selected release
  loaded: boolean;           // true once load-and-play was issued for this selection
  status: PlayStatus;
  trackUris: string[];       // album mode only
  silentTrackCount: number;  // length of the site track list, 0 if none
  playingUri: string | null;
  trackIndex: number | null; // 0-based
  positionMs: number;        // position sampled at positionAt
  durationMs: number;        // 0 when unknown
  positionAt: number;        // ms timestamp of the sample
}

export type PlaybackEvent =
  | { type: "engine-ready" }
  | { type: "engine-unavailable" }
  | { type: "select"; slug: string; declaredMode: SoundMode; uri: string | null; trackUris: string[]; silentTrackCount: number; now: number }
  | { type: "back"; now: number }
  | { type: "play-pressed"; now: number }
  | { type: "next-pressed"; now: number }
  | { type: "prev-pressed"; now: number }
  | { type: "start-timeout" }
  | { type: "spotify-update"; isPaused: boolean; isBuffering: boolean; positionMs: number; durationMs: number; playingUri: string; now: number };

export type Command =
  | { type: "load-and-play"; uri: string }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "seek-end" }
  | { type: "restart" };

export const ENGINE_TIMEOUT_MS = 15000;
export const START_TIMEOUT_MS = 2500;
```

- Produces (`src/lib/playback/reducer.ts`): `initialState: PlaybackState`, `effectiveMode(s: PlaybackState): SoundMode` (`"silent"` when `s.engine === "unavailable"`, else `s.declaredMode`), `reduce(s: PlaybackState, e: PlaybackEvent): PlaybackState`, `commandsFor(s: PlaybackState, e: PlaybackEvent): Command[]` (computed from the state *before* the event), `elapsedMs(s: PlaybackState, now: number): number`.
- Produces (`src/components/playback/playback-provider.tsx`, client):

```ts
export interface PlaybackApi {
  state: PlaybackState;
  mode: SoundMode;                 // effectiveMode(state)
  release: Product | null;
  select(slug: string): void;      // must be called synchronously inside a user click
  back(): void;
  togglePlay(): void;
  next(): void;
  prev(): void;
  canNext: boolean;                // false only in silent mode with no site track list
  canPrev: boolean;                // as canNext, and false in Spotify modes when SPOTIFY_PREV_SUPPORTED is false
  lcdMessage: string | null;       // "LOAD" | "PLAY" | null
}
export function PlaybackProvider(props: { children: React.ReactNode }): React.JSX.Element;
export function usePlayback(): PlaybackApi;
```

- Produces: `useElapsedMs(): number` (`use-elapsed.ts`; re-renders about 4 times a second while playing, not every frame), `<SpotifyEmbedSlot className?: string />` (`spotify-embed-slot.tsx`), `CartProvider` and `useCart(): { count: number; add(slug: string): void }` (`cart-provider.tsx`; `add` also fires a sonner toast «Додано в кошик»).

Reducer rules (the tests below pin them):

- `select`: `view: "player"`, stores `slug`, `declaredMode`, `uri`, `trackUris`, `silentTrackCount`; clears `playingUri`, `trackIndex`, `positionMs`, `durationMs`.
  - effective mode silent → `status: "playing"`, `positionAt: now`, `trackIndex: silentTrackCount > 0 ? 0 : null`; no commands.
  - effective mode album/artist and `engine: "ready"` → `status: "starting"`, `loaded: true`; command `load-and-play`.
  - effective mode album/artist and `engine: "loading"` → `status: "blocked"`, `loaded: false`; no commands.
- `engine-unavailable` while `view: "player"` and status is `starting` or `blocked` → `status: "paused"`, position 0.
- `spotify-update`: ignored unless `view === "player"` and effective mode is not silent. Otherwise stores `playingUri`, position, duration, `positionAt: now`; `trackIndex = trackUris.indexOf(playingUri)`, or `null` when not found. Status: `isBuffering` → unchanged; `!isPaused` → `"playing"`; `isPaused` → `"paused"` unless the current status is `"starting"` (then unchanged).
- `start-timeout`: `"starting"` → `"blocked"`; anything else unchanged.
- `play-pressed`:
  - silent: toggles `playing` ↔ `paused`; pausing freezes `positionMs` at `elapsedMs(s, now)`; resuming sets `positionAt: now`.
  - album/artist: `playing` → `paused` (optimistic, freeze position), command `pause`. `paused` → `starting`, command `resume`. `blocked` or `idle` with `engine: "ready"` → `starting`, command `load-and-play` when `!loaded` (and set `loaded`), else `resume`. With `engine: "loading"` → unchanged, no commands.
- `next-pressed`: album/artist while `playing` or `paused` → command `seek-end`. Silent with `silentTrackCount > 0` → `trackIndex = (trackIndex + 1) % count`, position 0, `positionAt: now`. Otherwise nothing.
- `prev-pressed`: album/artist while `playing` or `paused` → command `restart`. Silent with a track list → if `elapsedMs < 3000` and `trackIndex > 0` go to the previous track; position 0 either way.
- `back`: `view: "shelf"`, `status: "idle"`, position 0, `playingUri: null`, `trackIndex: null`; `slug` is kept. Command `pause` when effective mode is not silent and status was `playing` or `starting`.
- `elapsedMs`: `positionMs + (now - positionAt)` while `playing`, else `positionMs`; never negative; capped at `durationMs` when `durationMs > 0`.

- [ ] **Step 1: Write the failing tests** `src/lib/playback/reducer.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import type { PlaybackEvent, PlaybackState } from "./types";
import { commandsFor, elapsedMs, initialState, reduce } from "./reducer";

const ALBUM = { slug: "a", declaredMode: "album" as const, uri: "spotify:album:A", trackUris: ["spotify:track:1", "spotify:track:2"], silentTrackCount: 7 };
const SILENT = { slug: "s", declaredMode: "silent" as const, uri: null, trackUris: [], silentTrackCount: 3 };
const run = (s: PlaybackState, ...events: PlaybackEvent[]) => events.reduce(reduce, s);
const ready = run(initialState, { type: "engine-ready" });
const update = (o: Partial<Extract<PlaybackEvent, { type: "spotify-update" }>>): PlaybackEvent => ({
  type: "spotify-update", isPaused: false, isBuffering: false, positionMs: 0, durationMs: 20000, playingUri: "spotify:track:1", now: 1000, ...o,
});

describe("select", () => {
  it("starts an album release through Spotify", () => {
    const e: PlaybackEvent = { type: "select", ...ALBUM, now: 0 };
    expect(commandsFor(ready, e)).toEqual([{ type: "load-and-play", uri: "spotify:album:A" }]);
    const s = reduce(ready, e);
    expect(s).toMatchObject({ view: "player", slug: "a", status: "starting", loaded: true });
  });
  it("plays a release without Spotify silently from 00:00", () => {
    const e: PlaybackEvent = { type: "select", ...SILENT, now: 500 };
    expect(commandsFor(ready, e)).toEqual([]);
    expect(reduce(ready, e)).toMatchObject({ status: "playing", trackIndex: 0, positionMs: 0, positionAt: 500 });
  });
  it("treats every release as silent when Spotify is unavailable", () => {
    const down = run(initialState, { type: "engine-unavailable" });
    const e: PlaybackEvent = { type: "select", ...ALBUM, now: 0 };
    expect(commandsFor(down, e)).toEqual([]);
    expect(reduce(down, e).status).toBe("playing");
  });
  it("waits when the engine is still loading, then loads on the next play press", () => {
    const s = run(initialState, { type: "select", ...ALBUM, now: 0 });
    expect(s).toMatchObject({ status: "blocked", loaded: false });
    const s2 = reduce(s, { type: "engine-ready" });
    const press: PlaybackEvent = { type: "play-pressed", now: 10 };
    expect(commandsFor(s2, press)).toEqual([{ type: "load-and-play", uri: "spotify:album:A" }]);
    expect(reduce(s2, press)).toMatchObject({ status: "starting", loaded: true });
  });
});

describe("spotify updates", () => {
  const starting = run(ready, { type: "select", ...ALBUM, now: 0 });
  it("becomes playing and resolves the track index", () => {
    const s = reduce(starting, update({ playingUri: "spotify:track:2", positionMs: 1500, now: 2000 }));
    expect(s).toMatchObject({ status: "playing", trackIndex: 1, positionMs: 1500, positionAt: 2000, durationMs: 20000 });
  });
  it("hides the track number for a URI outside the album", () => {
    expect(reduce(starting, update({ playingUri: "spotify:track:zzz" })).trackIndex).toBeNull();
  });
  it("ignores a stale paused update while starting", () => {
    expect(reduce(starting, update({ isPaused: true })).status).toBe("starting");
  });
  it("keeps the status while buffering", () => {
    expect(reduce(starting, update({ isBuffering: true })).status).toBe("starting");
  });
  it("follows playback started inside the embed", () => {
    const paused = run(starting, update({}), { type: "play-pressed", now: 3000 });
    expect(paused.status).toBe("paused");
    expect(reduce(paused, update({ now: 4000 })).status).toBe("playing");
    const blocked = run(starting, { type: "start-timeout" });
    expect(reduce(blocked, update({})).status).toBe("playing");
  });
  it("ignores updates on the shelf and in silent mode", () => {
    expect(reduce(ready, update({}))).toEqual(ready);
    const silent = run(ready, { type: "select", ...SILENT, now: 0 });
    expect(reduce(silent, update({}))).toEqual(silent);
  });
});

describe("autoplay block", () => {
  it("turns starting into blocked after the timeout, and resumes on the next press", () => {
    const blocked = run(ready, { type: "select", ...ALBUM, now: 0 }, { type: "start-timeout" });
    expect(blocked.status).toBe("blocked");
    const press: PlaybackEvent = { type: "play-pressed", now: 5000 };
    expect(commandsFor(blocked, press)).toEqual([{ type: "resume" }]);
    expect(reduce(blocked, press).status).toBe("starting");
  });
  it("leaves a playing state alone when the timeout fires late", () => {
    const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({}));
    expect(reduce(playing, { type: "start-timeout" }).status).toBe("playing");
  });
});

describe("keys", () => {
  const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({ positionMs: 4000, now: 1000 }));
  it("pauses optimistically and freezes the clock", () => {
    const press: PlaybackEvent = { type: "play-pressed", now: 3000 };
    expect(commandsFor(playing, press)).toEqual([{ type: "pause" }]);
    const s = reduce(playing, press);
    expect(s).toMatchObject({ status: "paused", positionMs: 6000 });
    expect(elapsedMs(s, 9000)).toBe(6000);
  });
  it("maps next and prev to seek-end and restart", () => {
    expect(commandsFor(playing, { type: "next-pressed", now: 0 })).toEqual([{ type: "seek-end" }]);
    expect(commandsFor(playing, { type: "prev-pressed", now: 0 })).toEqual([{ type: "restart" }]);
  });
  it("steps through the site track list in silent mode", () => {
    const s0 = run(ready, { type: "select", ...SILENT, now: 0 });
    const s1 = reduce(s0, { type: "next-pressed", now: 5000 });
    expect(s1).toMatchObject({ trackIndex: 1, positionMs: 0, positionAt: 5000 });
    expect(run(s1, { type: "next-pressed", now: 6000 }, { type: "next-pressed", now: 7000 }).trackIndex).toBe(0);
    expect(reduce(s1, { type: "prev-pressed", now: 6000 }).trackIndex).toBe(0);
    expect(reduce(s1, { type: "prev-pressed", now: 9000 })).toMatchObject({ trackIndex: 1, positionMs: 0 });
    expect(commandsFor(s0, { type: "next-pressed", now: 0 })).toEqual([]);
  });
  it("does nothing on skip keys when a silent release has no track list", () => {
    const s = run(ready, { type: "select", ...SILENT, silentTrackCount: 0, now: 0 });
    expect(s.trackIndex).toBeNull();
    expect(reduce(s, { type: "next-pressed", now: 1 })).toEqual(s);
  });
});

describe("back and quick switching", () => {
  it("pauses Spotify and returns to the shelf", () => {
    const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({}));
    const e: PlaybackEvent = { type: "back", now: 2000 };
    expect(commandsFor(playing, e)).toEqual([{ type: "pause" }]);
    expect(reduce(playing, e)).toMatchObject({ view: "shelf", status: "idle", slug: "a", playingUri: null, trackIndex: null, positionMs: 0 });
  });
  it("does not let a late update from the previous record leak into the next one", () => {
    const B = { ...ALBUM, slug: "b", uri: "spotify:album:B", trackUris: ["spotify:track:9"] };
    const s = run(ready,
      { type: "select", ...ALBUM, now: 0 }, update({}),
      { type: "back", now: 100 },
      { type: "select", ...B, now: 200 },
      update({ isPaused: true, playingUri: "spotify:track:1", now: 250 }));
    expect(s).toMatchObject({ slug: "b", status: "starting", trackIndex: null });
  });
});

describe("elapsedMs", () => {
  const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({ positionMs: 1000, durationMs: 20000, now: 1000 }));
  it("interpolates while playing and never passes the duration", () => {
    expect(elapsedMs(playing, 3500)).toBe(3500);
    expect(elapsedMs(playing, 999999)).toBe(20000);
    expect(elapsedMs(playing, 0)).toBe(0);
  });
  it("counts up without a cap in silent mode", () => {
    const s = run(ready, { type: "select", ...SILENT, now: 0 });
    expect(elapsedMs(s, 125000)).toBe(125000);
  });
});
```

- [ ] **Step 2:** Run `pnpm test src/lib/playback`. Expected: FAIL, `./reducer` not found.
- [ ] **Step 3:** Implement `types.ts` and `reducer.ts` per the rules above.
- [ ] **Step 4:** Run `pnpm test src/lib/playback`. Expected: PASS, all tests.
- [ ] **Step 5: `spotify-api.ts`.** `export const SPOTIFY_PREV_SUPPORTED: boolean` (start with `true`; step 9 decides the final value). Types for the iFrame API (`IFrameAPI.createController(element, { uri, width, height }, callback)`, controller methods `loadUri`, `play`, `pause`, `resume`, `togglePlay`, `seek`, `restart`, `destroy`, `addListener`) and `loadSpotifyIframeApi(): Promise<IFrameAPI>` which injects `https://open.spotify.com/embed/iframe-api/v1` once, resolves through `window.onSpotifyIframeApiReady`, and rejects on script error or after `ENGINE_TIMEOUT_MS`.
- [ ] **Step 6: Provider.** `useReducer(reduce)`; every dispatch first computes `commandsFor(state, event)` and runs them against the controller synchronously in the same call stack (this is what keeps `play()` inside the user's click). Command mapping: `load-and-play` → `loadUri(uri)` then `play()`; `pause` → `pause()`; `resume` → `resume()`; `seek-end` → `seek(durationMs / 1000 + 5)`; `restart` → `restart()`. After a `load-and-play` or `resume`, arm a `START_TIMEOUT_MS` timer that dispatches `start-timeout`; clear it on any non-paused update. Load the API in an effect after hydration; create one controller inside the element that `SpotifyEmbedSlot` registers, with the first cascade album's URI, width `"100%"`, height `352`; dispatch `engine-ready` on the controller's `ready`, `engine-unavailable` on load failure. Forward `playback_update` as `spotify-update` with `now: performance.now()`. The silent mode needs no timer in the provider: `elapsedMs` derives the time.
  `lcdMessage`: `"LOAD"` when effective mode is not silent and (`status === "starting"` or (`status === "blocked"` and `engine === "loading"`)); `"PLAY"` when `status === "blocked"` and `engine === "ready"`; else `null`.
  `SpotifyEmbedSlot`: a React-owned wrapper `div` (min width 280 px, height 352 px). The API replaces the element it is given with an iframe, so create a child element with `document.createElement` inside the wrapper and hand that to the provider; never give it a React-rendered node.
- [ ] **Step 7: `use-elapsed.ts` and `cart-provider.tsx`** per the interfaces.
- [ ] **Step 8: Preview route** `src/app/dev/playback/page.tsx`: wrapped in both providers; a button per cascade release calling `select(slug)`, buttons for back / play / next / prev, the `SpotifyEmbedSlot`, and a `<pre data-testid="state">` with `JSON.stringify` of `state`, `mode`, `lcdMessage` and `useElapsedMs()`.
- [ ] **Step 9: Verify in the browser.** Write a throwaway Playwright script under the scratchpad directory given in your prompt (not in the repo) that opens `/dev/playback`, clicks the «КОМУ ВНИЗ» button, waits 6 s and prints the state. Expected: `status: "playing"`, `trackIndex: 0`, elapsed above 2000. Then click next: expected `trackIndex: 1` within 3 s. Then click prev: record whether the position returns to near 0 within 3 s (this is the unverified `restart()` from spec section 7). If it does not, set `SPOTIFY_PREV_SUPPORTED = false` so the prev key disappears in Spotify modes, as the spec requires. Report the result either way. Then block `open.spotify.com` with `page.route` and reload: expected `engine: "unavailable"` within 16 s and a silent `playing` state after selecting any release.
- [ ] **Step 10:** `pnpm typecheck && pnpm lint && pnpm test`. Report files changed and the `restart()` result. Controller commit message: `Add playback state machine, Spotify bridge and cart counter`.

---

### Task 4: Vinyl face and the cascade carousel

**Files:**
- Create: `src/components/vinyl/vinyl-face.tsx`, `src/components/ui/disc-cascade-carousel.tsx` (copied from `docs/reference/cd-prompt.txt`, the block that starts at `disc-cascade-carousel.tsx` and ends before `demo.tsx`), `src/app/dev/cascade/page.tsx`

**Interfaces:**
- Consumes: `Product`, `cascadeReleases` (Task 2).
- Produces:

```ts
// vinyl-face.tsx: fills its parent (position absolute, inset 0). Pure markup, no state, works in server and client trees.
export interface VinylFaceProps {
  cover: string;
  alt: string;
  labelFocus?: { x: number; y: number; scale: number };
  sheen?: boolean;       // static highlight; default true. The carousel passes false and keeps its own moving glint.
  eager?: boolean;       // image loading; default false
  className?: string;
}
export function VinylFace(props: VinylFaceProps): React.JSX.Element;
```

  `DiscCascadeCarousel` keeps its existing props and export. `DiscCascadeItem` gains optional `labelFocus`.

- [ ] **Step 1: `VinylFace`.** A black record `#0c0c0c` with fine concentric grooves (repeating radial gradient), a slightly lighter lead-in rim and run-out band, the cover clipped to a circle of 46% diameter in the centre, a 2.4% spindle hole showing the background behind, and an optional soft conic highlight. Use a plain `<img>` (the carousel transforms it in 3D and the flying copy clones it), `draggable={false}`, `decoding="async"`.
- [ ] **Step 2: Vendor the carousel.** Copy the source into `src/components/ui/disc-cascade-carousel.tsx`. Add a short comment block at the top listing your changes.
- [ ] **Step 3: Draw vinyl instead of CDs.** For items with `src`, render `<VinylFace cover={item.src} alt={item.alt ?? item.title} labelFocus={item.labelFocus} sheen={false} />` in place of the `<img>`, the `Print` overlay and the `Hub`. Change the `.dcc-edge, .dcc-disc` mask from the CD-sized hole (16.6%) to the spindle hole, make the edge and disc base dark (no silver gradient, no white inset ring), and tone the `.dcc-sheen` glint down so it reads as light on black vinyl. Keep the generated-art path (items without `src`) compiling but unchanged.
- [ ] **Step 4: Ukrainian accessibility strings.** Slide `aria-label` → `"{i + 1} з {n}: {title}"`; buttons «Попередня платівка» / «Наступна платівка»; the live region → `"Платівка {i} з {n}: {title}"`.
- [ ] **Step 5: Preview route** `src/app/dev/cascade/page.tsx`: the carousel with `items` from `cascadeReleases` (`title`, `src: cover`, `labelFocus`), `height="calc(100dvh - 68px)"`, `loop`, `autoplay={0}`, `defaultIndex={3}`, `brand=""`, `nav={[]}`, `indexLabel="Усі релізи"`, `details={false}`, `reviews={false}`, `frame={false}`, `hint=""`, `background="transparent"`, `color="#FAFAFA"`, `serif`, `sans` and `display` set to the project font variables, `fontHref={null}`, `ariaLabel="Нові релізи"`.
- [ ] **Step 6: Verify.** `pnpm shots /dev/cascade --name cascade --viewport-only`. Open the three PNGs. Expected: black records with grooves and cover labels, no silver hubs, no arc text, no overflow, the index menu and the prev/next controls visible and not overlapping at 390 px. Then `pnpm typecheck && pnpm lint`.
- [ ] **Step 7:** Report files changed. Controller commit message: `Add vinyl record face and vinyl cascade carousel`.

---

### Task 5: Record player, controlled

**Files:**
- Create: `src/components/ui/portable-cd-player.tsx` (copied from `docs/reference/vinyl-prompt.txt`, the block that starts at `portable-cd-player.tsx` and ends before `demo.tsx`), `src/app/dev/player/page.tsx`

**Interfaces:**
- Consumes: `VinylFace` (Task 4). If Task 4 has not landed yet, build against the `VinylFaceProps` interface above and use a plain black circle in the preview route.
- Produces:

```ts
export interface PortableCdPlayerProps {
  bodyColor?: string;      // default "#1C1C1E"
  woodColor?: string;      // default "#B07A45"
  lidColor?: string;       // default "#CECAC3"
  accentColor?: string;    // default "#FF4733"
  lcdColor?: string;       // default "#EAF2FF"
  backgroundColor?: string; // default "transparent"
  brandName?: string;      // default "ТІЛЬКИТАК"
  modelName?: string;      // default "TT-33"
  size?: number;           // default 640
  lidOpen?: boolean;       // default true; changing it animates the hinge
  clickSound?: boolean;    // default true
  mode: "stop" | "play" | "pause";
  elapsedSec: number;            // shown as mm:ss
  trackNumber?: number | null;   // 1-based; null or undefined hides the small digits
  lcdMessage?: string | null;    // up to 7 characters; replaces the digits, blinks
  disc?: React.ReactNode;        // rendered inside the rotating platter; absent means an empty well
  rpm?: number;                  // default 33.333
  showPrevKey?: boolean;         // default true; false removes the key and closes the gap
  showNextKey?: boolean;         // default true; false removes the key and closes the gap
  discRef?: React.Ref<HTMLDivElement>; // the rotating disc element, for measuring its on-screen rect
  playKeyRef?: React.Ref<HTMLDivElement>;
  onPlayPause?: () => void;
  onNext?: () => void;
  onPrev?: () => void;
  onEject?: () => void;
  className?: string;
  children?: React.ReactNode;
}
export function PortableCdPlayer(props: PortableCdPlayerProps): React.JSX.Element;
```

- [ ] **Step 1: Vendor the source** and add a comment block at the top listing your changes.
- [ ] **Step 2: Make it controlled.** Remove the internal `mode`, `track`, `sec` state, the `TRACKS` / `TOTAL` / `STARTS` constants and everything in the frame loop that advances time or tracks. The loop only spins the disc: it eases angular speed toward `rpm * 6` degrees per second while `mode === "play"` and toward 0 otherwise. The LCD shows `lcdMessage` when set (blinking), otherwise `trackNumber` (two digits, hidden when null) and `elapsedSec` as `mm:ss`; in `pause` the time blinks as in the original; in `stop` it shows `00:00`. Remove `speed`, `showDisc`, `tilt`, `autoPlay`, `onPlayingChange`, `discTitle`, `discPrintColor`.
- [ ] **Step 3: Keys.** The four keys call `onEject`, `onPrev`, `onNext`, `onPlayPause` and keep their press animation and click sound. Aria labels: «Зняти платівку», «Попередній трек», «Наступний трек», «Грати» / «Пауза». Clicking the disc calls `onPlayPause` (label «Грати платівку» / «Пауза»). A key whose `showPrevKey` / `showNextKey` is false is not rendered, and the remaining keys close the gap.
- [ ] **Step 4: Remove the pointer tilt, the lid toggle and the volume control.** Delete the pointer-move tilt handlers and keep the scene at its rest transform. The lid is not clickable and not focusable; `lidOpen` alone drives it. The knob stays as an object but loses `role="slider"`, `tabIndex`, pointer and key handlers, the `volume` state and the `VOL` flash; mark it `aria-hidden`.
- [ ] **Step 5: The disc.** Replace the silver base, the printed label SVG and the clamp hub with a single rotating element that renders `disc` (it must be a positioned, round, `overflow: hidden` box so `VinylFace` fills it), plus a small dark spindle cap in the centre. Keep the drop shadow under the disc. When `disc` is absent the well shows the laser sled as in the original and the disc button is not rendered. Remove every string that says digital audio, CD or compact disc from the body, the deck and the disc; the line under the model badge becomes `ТІЛЬКИТАК RECORDS`.
- [ ] **Step 6: Reduced motion.** Under `prefers-reduced-motion: reduce` the disc does not rotate; the LCD keeps updating from props.
- [ ] **Step 7: Preview route** `src/app/dev/player/page.tsx` (client): the player with local state so the keys work (`mode` toggles on play, `elapsedSec` counts up with `setInterval` while playing, next/prev change `trackNumber`, eject removes the disc), plus three static variants below it at `size={360}`: empty well with `lcdMessage="LOAD"`, `showPrevKey={false}` with `showNextKey={false}`, and `lidOpen={false}`.
- [ ] **Step 8: Verify.** `pnpm shots /dev/player --name player`. Open the PNGs. Expected: a vinyl record with the cover label in the well, the `ТІЛЬКИТАК` lid, the `TT-33` badge, the red play key, no overflow at 390 px. Then run it again with `--click '[aria-label="Грати"]' --wait 1500` and confirm the LCD shows a running time. Move the mouse across the player in a throwaway Playwright script and confirm the scene's `transform` does not change. `pnpm typecheck && pnpm lint`.
- [ ] **Step 9:** Report files changed. Controller commit message: `Add controlled record player with vinyl platter`.

---

### Task 6: Hero stage, shelf and player views

**Files:**
- Create: `src/components/hero/hero-stage.tsx`, `shelf-view.tsx`, `player-view.tsx`, `release-panel.tsx`, `silent-tracklist.tsx`, `src/app/dev/stage/page.tsx`

**Interfaces:**
- Consumes: `usePlayback`, `useElapsedMs`, `SpotifyEmbedSlot`, `useCart` (Task 3); `DiscCascadeCarousel` (Task 4); `PortableCdPlayer` (Task 5); `VinylFace`; `cascadeReleases`, `formatPrice`, `Z`.
- Produces: `<HeroStage />` (client). Its root is `<section id="stage" data-view={state.view} data-status={state.status} aria-label="Нові релізи">`. Both views are always mounted; the inactive one has `opacity: 0`, `pointer-events: none` and the `inert` attribute (never `display: none` or `visibility: hidden`, the Spotify embed must stay rendered). `ShelfView` forwards a ref to the active slide's element and `PlayerView` exposes the player's `discRef`, both through a small context or props, for Task 7.

- [ ] **Step 1: `ShelfView`.** The carousel configured as in Task 4 step 5, controlled by local `index` state (`index`, `onIndexChange`). `onSelect` calls `select(item slug)`. Over it, a left-aligned text block for the active release: eyebrow «Нові релізи» (the page's only hero eyebrow), the title as `<h1>` in `font-display` (at most two lines: scale the font size down by title length, `text-balance`), one line of meta (artist, «Вініл», `formatPrice` when the price exists), and two buttons: primary «Поставити платівку» → `select(slug)`, secondary «Детальніше» → the product URL. The block must not cover the active record at 1440 and 768 px; at 390 px it sits below the record. The text swaps with a 200 ms opacity fade keyed by slug.
- [ ] **Step 2: `ReleasePanel`.** For the selected release, top to bottom: artist, title (`<h2>`, `font-display`, max two lines), `<SpotifyEmbedSlot />` when `mode !== "silent"`, otherwise `<SilentTracklist />`; a compact definition list with only the fields that exist («Колір», «Тираж», «Дата релізу»), no rule under every row; the price; buttons «В кошик» (primary, `useCart().add(slug)`) and «Детальніше» (secondary, product URL).
- [ ] **Step 3: `SilentTracklist`.** The line «Цього релізу немає на Spotify» when the product has no Spotify source, or «Spotify зараз недоступний» when the engine is unavailable; then the site track list as an ordered list (position in `font-mono`, title), the current `trackIndex` highlighted with `aria-current`. If the product has no `tracklist`, render only the line.
- [ ] **Step 4: `PlayerView`.** A button «До платівок» (with a left-arrow icon) top left → `back()`. Desktop: player left, `ReleasePanel` right (`grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]`); below `md`: one column, player first. The player: `mode` from `status` (`playing` → `"play"`, `paused` → `"pause"`, otherwise `"stop"`), `elapsedSec={Math.floor(useElapsedMs() / 1000)}`, `trackNumber={trackIndex === null ? null : trackIndex + 1}`, `lcdMessage`, `showPrevKey={canPrev}`, `showNextKey={canNext}`, `disc={<VinylFace … />}` of the selected release, `onPlayPause={togglePlay}`, `onNext={next}`, `onPrev={prev}`, `onEject={back}`, `size` chosen from the container width (ResizeObserver; about 600 on desktop, container width on mobile). A visually hidden `aria-live="polite"` region announces «Грає: {artist} {title}, трек {n}» when `trackIndex` changes.
- [ ] **Step 5: `HeroStage` and long titles.** `min-height: calc(100dvh - 68px)`, both views stacked in the same grid cell, switched with a 250 ms opacity transition (the full choreography comes in Task 7). `Escape` anywhere inside the stage calls `back()` when `view === "player"`. Preview route `src/app/dev/stage/page.tsx` wraps `<HeroStage />` in `PlaybackProvider` and `CartProvider` with a `Toaster`. Check the longest titles: `pnpm shots /dev/stage --name stage-shelf --viewport-only`, then step the carousel to «Гуцул-Mетал (Перевидання)» and to «Різдвяні історії» with `--click '[aria-label="Наступна платівка"]'` repeated as needed. Expected: title within two lines and inside the viewport at 390 px.
- [ ] **Step 6: Verify the player view.** `pnpm shots /dev/stage --name stage-player --click 'text=Поставити платівку' --wait 5000 --viewport-only` and the same with a full-page shot. Expected at all widths: no overflow, player and panel both visible, the Spotify embed visible and at least 280 px wide, LCD time above `00:00`. Repeat for a silent release (step the carousel to «Коло пісень» first): expected the track list text and the honest line instead of the embed.
- [ ] **Step 7:** `pnpm typecheck && pnpm lint && pnpm test`. Report files changed. Controller commit message: `Add hero stage with shelf and player views`.

---

### Task 7: Stage transition, focus, now-playing bar

**Files:**
- Create: `src/components/hero/flying-vinyl.tsx`, `src/components/site/now-playing-bar.tsx`
- Modify: `src/components/hero/hero-stage.tsx`, `shelf-view.tsx`, `player-view.tsx`, `src/app/dev/stage/page.tsx`

**Interfaces:**
- Consumes: Task 6 components, `usePlayback`, `useElapsedMs`, `Z`.
- Produces: `<NowPlayingBar />` (client, fixed bottom, `z-index: Z.nowPlaying`), rendered by the page next to `<HeroStage />`.

- [ ] **Step 1: Shelf → player choreography** (at most 900 ms in total, started by `select`):
  1. shelf fades and moves away (`opacity` 1 → 0, `translateY` 0 → -24 px, 300 ms, `--ease-out`);
  2. the player view fades and rises in (`translateY` 32 px → 0, 500 ms, `--ease-out`) with `disc` not yet rendered;
  3. `FlyingVinyl`: a fixed-position `VinylFace` that starts at the active slide's `getBoundingClientRect()` and animates with the Web Animations API (`transform` only, 600 ms, `--ease-in-out`, starting 150 ms after the click) to the player disc's rect. Because the disc lies in perspective, the end keyframe uses the rect's centre, its width as the diameter and `scaleY(rect.height / rect.width)`;
  4. when the flight finishes, the flying copy is removed and the player gets its `disc`.
  Sound is requested in the click itself and is independent of the animation. Player → shelf: both views cross-fade in 250 ms, no flight.
- [ ] **Step 2: Reduced motion.** Under `prefers-reduced-motion: reduce` there is no flight and no translate: a 200 ms cross-fade, and the disc is in the player immediately.
- [ ] **Step 3: Interruptions.** Pressing «До платівок» or Escape during the flight cancels the animation, removes the flying copy and shows the shelf. Selecting while a previous transition is still running starts from the current state without leaving a stray copy. Resizing mid-flight is handled by finishing at the freshly measured rect or by cancelling to the end state.
- [ ] **Step 4: Focus.** After the transition, focus moves to the player's play key (`playKeyRef`). After going back, focus returns to the carousel's active slide. `preventScroll: true` on both.
- [ ] **Step 5: `NowPlayingBar`.** Visible when `view === "player"`, status is `playing`, `paused`, `starting` or `blocked`, and the stage is less than 20% in the viewport (one `IntersectionObserver` on `#stage`). Content: the cover thumbnail (40 px square), artist and title on one truncated line, a play/pause button (aria «Грати» / «Пауза»), a button «До програвача» that scrolls `#stage` into view, and a 2 px progress line in the spectrum gradient scaled with `transform: scaleX(elapsed / duration)` (hidden when `durationMs` is 0). It enters and leaves with `translateY(100%)` ↔ `0`, 250 ms `--ease-out`; reduced motion: opacity only. Height at most 64 px; at 390 px the title truncates and nothing wraps. Add a tall spacer below the stage in `/dev/stage` so the bar can be tested.
  Then verify: `pnpm shots /dev/stage --name bar --click 'text=Поставити платівку' --wait 3000` (full page) and, with a throwaway Playwright script, scroll to the bottom after selecting and screenshot the viewport at 390 and 1440. Expected: bar visible, no overflow, long titles truncated. With `open.spotify.com` blocked via `page.route`, select a release: expected the silent player within 16 s, the bar still working, no state stuck on `LOAD`.
- [ ] **Step 6: Verify the transition.** A throwaway Playwright script records frames at 100 ms intervals for 1 s after the click at 1440 px; open four of them and confirm the record travels from the cascade into the well and that no duplicate record remains afterwards. Run the same with `reducedMotion: "reduce"` in the browser context and confirm there is no movement.
- [ ] **Step 7:** `pnpm typecheck && pnpm lint && pnpm test`. Report files changed. Controller commit message: `Add record flight transition, focus handling and now-playing bar`.

---

### Task 8: Header and footer

**Files:**
- Create: `src/components/site/header.tsx`, `mobile-nav.tsx`, `footer.tsx`, `src/app/dev/chrome/page.tsx`

**Interfaces:**
- Consumes: `logo`, `nav`, `account`, `footer`, `formats`, `LIVE` (Task 2); `useCart` (Task 3; if it has not landed, read the count through a prop `cartCount?: number` defaulting to 0 and note it in the report); `Z`; shadcn `Sheet`, `Button`.
- Produces: `<Header />` (server component with a small client child for the cart count and the mobile sheet), `<Footer />` (server component).

- [ ] **Step 1: `Header`.** Sticky, `h-[68px]`, `z-index: Z.header`, background `#101010` at 85% opacity with `backdrop-blur` and a 1 px bottom line in `#3E3E3E`; under `prefers-reduced-transparency: reduce` the background is solid. Left: the logo (`next/image`, link to `/`, alt «ТількиТак Records»). Centre, from `lg` up: the four nav links in `font-display` 13 px uppercase, one line. Right: three icon links with aria labels «Обране», «Кабінет», «Кошик» (Phosphor `Heart`, `User`, `ShoppingBag`), each a 44 px target; the cart shows the count as a small `font-mono` badge when above 0. Below `lg`: a menu button (aria «Меню») opening a right-side `Sheet` with the four nav links, the four format links and the socials.
- [ ] **Step 2: `Footer`.** The three link groups from `footer.groups` in a grid (one column at 390, three from `md`), the socials as icon links with aria labels, the Visa and Mastercard logos, the copyright line. No newsletter here.
- [ ] **Step 3: Preview and verify.** `src/app/dev/chrome/page.tsx`: header, a 150 vh filler, footer. `pnpm shots /dev/chrome --name chrome`. Expected: header on one line and 68 px tall at all widths, nav hidden below 1024 px with the menu button visible, no overflow. Run again at 390 with `--click '[aria-label="Меню"]' --wait 500 --viewport-only` and confirm the sheet lists every link. `pnpm typecheck && pnpm lint`.
- [ ] **Step 4:** Report files changed. Controller commit message: `Add site header with mobile menu and footer`.

---

### Task 9a: Formats and new arrivals

**Files:**
- Create: `src/components/sections/formats.tsx`, `new-arrivals.tsx`, `product-card.tsx`, `src/components/site/reveal.tsx`, `src/app/dev/sections-a/page.tsx`

**Interfaces:**
- Consumes: `formats`, `products`, `BADGE_LABEL`, `formatPrice`, `LIVE`; `usePlayback().select`, `useCart` (Task 3; if not landed, accept `onListen?: (slug: string) => void` and note it).
- Produces: `<Formats />`, `<NewArrivals />`, and `<Reveal as?: keyof React.JSX.IntrinsicElements; delay?: number; className?: string>` (`reveal.tsx`): fades its children in with `opacity` 0 → 1 and `translateY` 16 px → 0 over 500 ms `--ease-out` the first time they enter the viewport, `delay` in ms; implemented with CSS `animation-timeline: view()` where supported or one shared `IntersectionObserver` otherwise; no movement under reduced motion; content is visible without JavaScript.

- [ ] **Step 1: `Formats`.** Heading «Каталог товарів» (`<h2>`, `font-display`). A four-cell asymmetric grid: from `md` up, vinyl spans two rows on the left (`grid-template-columns: 1.4fr 1fr 1fr`), CD and cassettes share the top right, merch spans the bottom right two columns; below `md`, two columns with vinyl full width on top. Each tile is one link (new tab) with the category image (`next/image`, `object-cover`), a dark gradient scrim at the bottom so the label passes AA contrast, the label in `font-display`, and an arrow icon. Hover (fine pointers only): the image scales to 1.04 over 400 ms. After the grid, the link «Дивитися всі» → `${LIVE}/catalog`.
- [ ] **Step 2: `ProductCard`.** Square cover (`next/image`), badges stacked top left as small uppercase chips on `bg-spectrum` with `#FAFAFA` text (check contrast on the yellow stops: add a 35% black overlay inside the chip if the text fails AA), a heart toggle top right (aria «Додати в обране» / «Прибрати з обраного», `aria-pressed`, filled icon when on), then artist (when present), title, a format line (`Вініл`, `CD`, `Мерч`), the price in `font-mono` (when present). Buttons: «Слухати» on cascade releases only, «Детальніше» as the card's main link to the product URL. The whole card is not one giant link: the cover and title link to the product, the buttons are separate.
- [ ] **Step 3: `NewArrivals`.** Heading «Усі новинки». A horizontal scroll-snap row of all 16 cards (`overflow-x: auto`, `scroll-snap-type: x mandatory`, cards 260 px wide at 390, 300 px from `md`), keyboard scrollable (`tabIndex={0}`, `role="region"`, `aria-label="Усі новинки"`), with prev/next buttons from `md` up (aria «Попередні» / «Наступні») that call `scrollBy` with `behavior: "smooth"` (instant under reduced motion). «Слухати» calls `document.getElementById("stage")?.scrollIntoView(...)` and then `select(slug)` in the same click handler. After the row, «Дивитися всі» → `${LIVE}/new`.
- [ ] **Step 4: Preview and verify.** `src/app/dev/sections-a/page.tsx` renders both sections inside the providers. `pnpm shots /dev/sections-a --name sections-a`. Expected: four tiles exactly with readable labels, cards aligned, badges readable, the page itself not scrolling sideways (`overflow: false`). `pnpm typecheck && pnpm lint`.
- [ ] **Step 5:** Report files changed. Controller commit message: `Add formats grid and new arrivals shelf`.

---

### Task 9b: Services, about, FAQ, newsletter

**Files:**
- Create: `src/components/sections/services.tsx`, `about.tsx`, `faq.tsx`, `newsletter.tsx`, `src/app/dev/sections-b/page.tsx`

**Interfaces:**
- Consumes: `services`, `about`, `faq`, `newsletter`, `LIVE` (Task 2); shadcn `Accordion`, `Input`, `Label`, `Button`.
- Produces: `<Services />`, `<About />`, `<Faq />`, `<Newsletter />`. `Services`, `About` are server components; `Faq` and `Newsletter` are client components.

- [ ] **Step 1: `Services`.** Left: `services.heading` as a large `font-display` `<h2>`, `services.body` (max 65ch), one primary button «Зв'язатися з нами» → `${LIVE}/contacts`. Right: `services.image` bleeding past the container's right edge on desktop (`next/image`, fixed aspect ratio, no layout shift); stacked below the text on mobile. This is the only «Зв'язатися з нами» on the page.
- [ ] **Step 2: `About`.** A text-only statement: `about.statement` in `font-display` at up to `text-4xl`, left-aligned, max 22ch per line through `max-width`; `about.body` below at max 65ch; the link «Детальніше» → `about.href`. Generous vertical padding (`py-32` desktop).
- [ ] **Step 3: `Faq`.** Two columns from `lg`: the heading «Часті питання» on the left (sticky inside the section), the accordion on the right; one column below. `Accordion type="single" collapsible`, restyled: no radius, one top line per item, question in `font-sans` 18 px medium, a plus/minus icon that rotates 45°, the answer at max 65ch in `text-muted`. Open/close animates with the shadcn height keyframes (the one accepted exception to the transform/opacity rule, because it is the component's built-in behaviour) at 200 ms `--ease-out`. After the list, the link «Дізнатись більше» → `${LIVE}/cacti-pitannia`.
- [ ] **Step 4: `Newsletter`.** Heading `newsletter.heading`. A form: `Label` above the `Input` (`type="email"`, `autoComplete="email"`, `required`), helper/error text below, the button «Підписатись». States: idle; invalid (message «Вкажіть правильну адресу», text and input border in `#FF4733`, `aria-invalid`, `aria-describedby`); submitting (button disabled, label «Надсилаємо», 900 ms simulated delay, no network request); success (the form is replaced by «Дякуємо. Ви підписані на новини.» with `role="status"`). The address is not stored or sent anywhere.
- [ ] **Step 5: Preview and verify.** `src/app/dev/sections-b/page.tsx` renders the four sections. `pnpm shots /dev/sections-b --name sections-b`. Then: `--click 'text=Підписатись' --wait 300` with an empty field (expected: the error state), and a throwaway Playwright script that types a valid address, submits and screenshots after 1200 ms (expected: the success message). Open one FAQ item and screenshot. `pnpm typecheck && pnpm lint`.
- [ ] **Step 6:** Report files changed. Controller commit message: `Add services, about, FAQ and newsletter sections`.

---

### Task 10: Assemble the page and final checks

**Files:**
- Create: `scripts/check-sound.mjs`
- Modify: `src/app/page.tsx`, `src/app/layout.tsx`, `CLAUDE.md`, any component that fails a check below

**Interfaces:**
- Consumes: everything above.
- Produces: the finished page at `/`; `pnpm check:sound` (`node scripts/check-sound.mjs`).

- [ ] **Step 1: Assemble.** `layout.tsx` wraps the body in `PlaybackProvider` and `CartProvider` and renders the sonner `Toaster` (`z-index: Z.toast`, dark, radius 0). `page.tsx`: `<Header />`, `<main>` with `<HeroStage />`, `<Formats />`, `<NewArrivals />`, `<Services />`, `<About />`, `<Faq />`, `<Newsletter />`, then `<Footer />` and `<NowPlayingBar />`. Wrap section contents (not the hero) in `<Reveal>` with 50 ms steps between siblings. Add a visually hidden «Перейти до вмісту» skip link as the first focusable element. Bottom padding on `<body>` equal to the bar's height while the bar is shown, so it never covers the footer's last line.
- [ ] **Step 2: `scripts/check-sound.mjs`.** Headless Chromium with `--autoplay-policy=document-user-activation-required`: open `/`, click «Поставити платівку», wait until `#stage[data-status="playing"]` (timeout 10 s), read the LCD time twice 3 s apart and assert it grew, press the play key and assert `data-status="paused"` within 2 s. Exit 0 and print `sound ok`, or exit 1 with the reason.
- [ ] **Step 3: Full verification.** Run and record the output of: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm check:sound`, then ask the controller to run `pnpm build` (you do not run it).
- [ ] **Step 4: Screenshots.** `pnpm shots / --name home` (full page, three widths) and `pnpm shots / --name home-player --click 'text=Поставити платівку' --wait 5000`. Open all six PNGs and check against this list; fix what fails:
  - no horizontal overflow; header one line, 68 px;
  - hero fits the first viewport: title ≤ 2 lines, both buttons visible without scrolling, at all three widths;
  - at most three eyebrow labels on the page; no em or en dash in strings that are not live-site copy (`grep -rnE '—|–' src --include='*.tsx'` and check each hit);
  - one accent system: no colour outside the tokens (`grep -rnE '#[0-9a-fA-F]{3,8}' src/components/sections src/components/site src/components/hero` and justify each hit);
  - radius 0 on every UI element (`grep -rn 'rounded' src/components` and justify each hit);
  - no `transition-all`, no `ease-in` (grep);
  - no `lucide` import (grep);
  - «Зв'язатися з нами» appears once; every button label fits on one line at 1440;
  - every image has `alt`; every icon button has an aria label; tab through the page once with a throwaway script and confirm a visible focus ring on each stop;
  - section layouts differ from each other (stage, bento, shelf, split, statement, two-column accordion, form band).
- [ ] **Step 5: Update `CLAUDE.md`:** the final command list, the file map, the preview routes, what is simulated (cart, newsletter, favourites), and the Spotify behaviour that was verified in Task 3 (including the `restart()` result).
- [ ] **Step 6:** Report files changed and paste the verification output. Controller commit message: `Assemble home page and add sound check`.
