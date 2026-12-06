#!/usr/bin/env node
// One-off scraper for https://tt-records.com.ua/.
// Writes what it finds, untouched, to src/data/raw/*.json and downloads the
// images the prototype uses into public/covers and public/site.
// The typed content in src/data/products.ts and src/data/site.ts is written by
// hand from the raw JSON.
//
// Usage: node scripts/fetch-data.mjs
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIVE = "https://tt-records.com.ua";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

// The 16 products of the «Нові релізи» block, in the order of the live home grid
// (the spec table lists the CD before the postcard, the live grid does not).
const SLUGS = [
  "jevgen-xmara-rizdviani-istoriyi",
  "kolo-pisen",
  "mertvii-piven-eto",
  "komu-vniz-komu-vniz-1990",
  "karna-gucul-metal-perevidannia",
  "osinni-pisni",
  "jevsan-zillia-yusan-zillia",
  "epolets-garmoniia-xaosu",
  "gonia-sabotaz",
  "gonia-ni-v-kut-ni-v-dveri",
  "yuvi-viskra",
  "monokate-live-in-kyiv",
  "muzicna-listivka-shhedrik",
  "pokruc-pkrc-golosni",
  "futbolka-skeleton-corna",
  "futbolka-skeleton-rozeva",
];

const SITE_IMAGES = [
  { url: `${LIVE}/storage/settings/5/image/group.png`, file: "logo.png", key: "logo" },
  { url: `${LIVE}/storage/menu_items/313/image/plativki.jpg`, file: "format-vinyl.jpg", key: "vinyl" },
  { url: `${LIVE}/storage/menu_items/308/image/sd.jpg`, file: "format-cd.jpg", key: "cd" },
  { url: `${LIVE}/storage/menu_items/309/image/kaseti.jpg`, file: "format-cassettes.jpg", key: "cassettes" },
  { url: `${LIVE}/storage/menu_items/310/image/merc.jpg`, file: "format-merch.jpg", key: "merch" },
  // The image of the «Відтворюй своє звучання» block on the home page.
  { url: `${LIVE}/storage/static_blocks/2/image/travis-yewell-f-b7kwlkxdq-unsplash.jpg`, file: "services.jpg", key: "services" },
  { url: `${LIVE}/front/img/payments/mastercard-logo.svg`, file: "payment-mastercard.svg", key: "mastercard" },
  { url: `${LIVE}/front/img/payments/visa-logo.svg`, file: "payment-visa.svg", key: "visa" },
];

// ---------------------------------------------------------------- helpers

const NAMED = {
  nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">",
  laquo: "«", raquo: "»", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘",
};

function decode(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
}

/** Strips tags, decodes entities, collapses runs of spaces; keeps line breaks. */
function textOf(html) {
  return decode(
    html
      .replace(/<svg[\s\S]*?<\/svg>/g, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h\d)>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t ]+/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const oneLine = (html) => textOf(html).replace(/\s+/g, " ").trim();

function stripScripts(html) {
  return html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "");
}

async function get(url, as = "text", attempt = 1) {
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "uk" } });
  if (!res.ok) {
    if (attempt < 3 && res.status >= 500) return get(url, as, attempt + 1);
    throw new Error(`${res.status} ${url}`);
  }
  return as === "text" ? res.text() : Buffer.from(await res.arrayBuffer());
}

function imageSize(buf, ext) {
  if (ext === ".png") return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (ext === ".svg") {
    const s = buf.toString("utf8");
    const w = s.match(/<svg[^>]*\swidth="([\d.]+)"/);
    const h = s.match(/<svg[^>]*\sheight="([\d.]+)"/);
    if (w && h) return { width: Number(w[1]), height: Number(h[1]) };
    const vb = s.match(/viewBox="[\d.\s-]*?([\d.]+)\s+([\d.]+)"/);
    if (vb) return { width: Number(vb[1]), height: Number(vb[2]) };
    throw new Error("svg without a size");
  }
  // JPEG: walk the markers until a start-of-frame segment.
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error("jpeg without a frame header");
}

async function download(url, dir, name) {
  const buf = await get(url, "buffer");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  const ext = path.extname(name).toLowerCase();
  return { source: url, file: name, bytes: buf.length, ...imageSize(buf, ext) };
}

const rel = (p) => path.relative(ROOT, p);

// ------------------------------------------------------------ home page grid

function parseGrid(home) {
  const start = home.indexOf("js-products-carousel");
  const end = home.indexOf("section-carousel-footer", start);
  const blocks = home.slice(start, end).split('<div class="product-block').slice(1);
  return blocks.map((b) => {
    const href = b.match(/href="([^"]+)"/)[1];
    return {
      slug: href.replace(`${LIVE}/`, ""),
      title: oneLine(b.match(/class="product-title"[^>]*>([\s\S]*?)<\/a>/)[1]),
      badges: [...b.matchAll(/<span class="label label-([a-z_]+)"[^>]*>([^<]*)<\/span>/g)].map((m) => ({
        cls: m[1],
        label: decode(m[2]).trim(),
      })),
      formats: [...b.matchAll(/class="product-format-item"[\s\S]*?alt="([^"]*)"/g)].map((m) => decode(m[1])),
    };
  });
}

// ------------------------------------------------------------- product pages

function parseVariants(page) {
  return page
    .split('<div class="product-row product-variant-row">')
    .slice(1)
    .map((chunk) => {
      const block = chunk.split(/<div class="product-row[ "]/)[0];
      const priceHtml = block.match(/product-variant-price[^>]*>([\s\S]*?)<\/div>/);
      const priceText = priceHtml ? oneLine(priceHtml[1]) : null;
      const stock = block.match(/class="stock-status[^"]*"[^>]*>([\s\S]*?)<\/span>/);
      return {
        title: oneLine(block.match(/product-variant-title">([\s\S]*?)<\/h4>/)?.[1] ?? ""),
        attributes: [
          ...block.matchAll(
            /product-variant-attribute__name">([\s\S]*?)<\/span>[\s\S]*?product-variant-attribute__value">([\s\S]*?)<\/span>/g,
          ),
        ].map((m) => ({ name: oneLine(m[1]), value: oneLine(m[2]) })),
        priceText,
        priceUah: priceText ? Number(priceText.replace(/[^\d]/g, "")) || null : null,
        stockStatus: stock ? oneLine(stock[1]) : null,
        hasAddToCart: block.includes("js-meta-add-to-cart"),
      };
    });
}

function parseTracklist(page) {
  const m = page.match(/<div class="track-list" id="track-list">([\s\S]*?)<\/div>/);
  if (!m) return null;
  const body = m[1].replace(/<h2[\s\S]*?<\/h2>/, "");
  const lines = textOf(body)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.map((raw) => {
    const mm = raw.match(/^(\S+?)\s*[–—-]\s*(.*)$/);
    return mm ? { raw, pos: mm[1], title: mm[2].trim() } : { raw, pos: null, title: raw };
  });
}

async function scrapeProduct(slug, gridItem) {
  const url = `${LIVE}/${slug}`;
  const html = stripScripts(await get(url));
  const coverUrl = html.match(/https:\/\/tt-records\.com\.ua\/storage\/catalog_products\/\d+\/image\/[^"'\s)]+/)?.[0] ?? null;
  const iframe = html.match(/<iframe[^>]+src="(https:\/\/open\.spotify\.com\/embed\/[^"]+)"/)?.[1] ?? null;
  let cover = null;
  if (coverUrl) {
    const ext = path.extname(coverUrl).toLowerCase();
    cover = await download(coverUrl, path.join(ROOT, "public/covers"), `${slug}${ext}`);
  }
  let spotifyTracks = null;
  const album = iframe?.match(/embed\/album\/([A-Za-z0-9]+)/);
  if (album) {
    const embed = await get(`https://open.spotify.com/embed/album/${album[1]}`);
    const json = JSON.parse(embed.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]);
    spotifyTracks = json.props.pageProps.state.data.entity.trackList.map((t) => ({
      uri: t.uri,
      title: t.title,
      duration: t.duration,
    }));
  }
  return {
    slug,
    url,
    grid: gridItem ?? null,
    page: {
      h1: oneLine(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ""),
      sku: oneLine(html.match(/class="product-sku">([\s\S]*?)<\/span>/)?.[1] ?? "") || null,
      variants: parseVariants(html),
      trackList: parseTracklist(html),
      spotifyIframe: iframe,
      spotifyTracks,
      coverUrl,
      cover: cover && { file: `/covers/${cover.file}`, bytes: cover.bytes, width: cover.width, height: cover.height },
    },
  };
}

// ----------------------------------------------------------------- site data

function anchors(html) {
  return [...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({
    href: decode(m[1]),
    label: oneLine(m[2]),
  }));
}

function between(html, from, to) {
  const i = html.indexOf(from);
  if (i < 0) throw new Error(`marker not found: ${from}`);
  const j = html.indexOf(to, i + from.length);
  return html.slice(i, j < 0 ? undefined : j);
}

function mainText(html) {
  const m = html.match(/<main[\s\S]*?<\/main>/);
  return textOf(m ? m[0] : html).split("\n").filter(Boolean);
}

async function scrapeSite(homeRaw) {
  const home = stripScripts(homeRaw);
  const header = between(home, '<header id="page-header">', '<div class="header-search">');
  const nav = anchors(between(header, 'class="navbar-nav"', "</ul>"));
  const actions = anchors(between(home, 'class="header-actions"', 'class="hamburger"'));
  const subscribe = between(home, 'id="subscribe"', "</form>");

  const catalog = between(home, 'class="section-catalog-tabs', 'class="section-banner-content');
  const tabs = anchors(between(catalog, 'class="catalog-tabs-nav"', 'class="catalog-tabs-footer"')).filter((a) =>
    a.href.startsWith(LIVE),
  );
  const tabImages = [...catalog.matchAll(/class="catalog-tab-image">[\s\S]*?<img src="([^"]+)" alt="([^"]*)"/g)].map(
    (m) => ({ src: m[1], alt: decode(m[2]) }),
  );
  const catalogAll = anchors(between(catalog, 'class="catalog-tabs-footer"', "</div>")).find((a) => a.href.endsWith("/catalog"));

  const banner = between(home, 'class="section-banner-content', 'class="section-products-carousel');
  const services = {
    heading: oneLine(banner.match(/page-title page-title--lg">([\s\S]*?)<\/div>/)[1]),
    paragraphs: textOf(banner.match(/class="content-text">([\s\S]*?)<\/div>/)[1]).split(/\n\s*\n/).map((p) => p.trim()),
    image: banner.match(/content__image">\s*<img src="([^"]+)"/)[1],
    cta: oneLine(banner.match(/<button[^>]*>([\s\S]*?)<\/button>/)[1]),
  };

  const aboutHtml = between(home, 'class="section-about-media', 'class="section-faq');
  const about = {
    heading: oneLine(aboutHtml.match(/about-media__title">([\s\S]*?)<\/h2>/)[1]),
    textTop: textOf(aboutHtml.match(/about-media__text-top">([\s\S]*?)<\/div>/)[1]),
    text: textOf(aboutHtml.match(/about-media__text">([\s\S]*?)<\/div>/)[1]),
    link: anchors(aboutHtml)[0],
    images: [...aboutHtml.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]),
  };

  const faqHtml = between(home, 'class="section-faq', "</main>");
  const faq = [...faqHtml.matchAll(/faq__question-title">([\s\S]*?)<\/div>[\s\S]*?class="faq__answer">([\s\S]*?)<\/div>/g)].map(
    (m) => ({ q: oneLine(m[1]), a: textOf(m[2]) }),
  );
  const faqMore = anchors(faqHtml.slice(faqHtml.indexOf('class="section-footer"')))[0] ?? null;

  const footer = between(home, '<footer id="page-footer">', "</footer>");
  const cols = footer.split('<div class="footer-col">').slice(1);
  const footerGroups = cols.map((c) => anchors(c.split("</nav>")[0]));
  const socials = anchors(between(footer, 'class="socials-wrap"', 'class="footer-bottom"'));
  const payments = [...between(footer, 'class="payments-list"', "</div>").matchAll(/<img src="([^"]+)" alt="([^"]*)"/g)].map(
    (m) => ({ src: m[1], alt: decode(m[2]) }),
  );
  const copyright = oneLine(footer.match(/class="copyright">([\s\S]*?)<\/div>/)[1]);

  // The cabinet and the cart are modals on the live site; these are the pages behind them.
  const accountPages = {};
  for (const p of ["favorites", "auth/login", "checkout"]) {
    const res = await fetch(`${LIVE}/${p}`, { headers: { "User-Agent": UA } });
    accountPages[p] = { url: `${LIVE}/${p}`, status: res.status };
  }

  const about_page = mainText(stripScripts(await get(`${LIVE}/about`)));
  const wtgo_page = mainText(stripScripts(await get(`${LIVE}/want-to-go-out`)));

  const images = {};
  for (const img of SITE_IMAGES) {
    const { source, ...info } = await download(img.url, path.join(ROOT, "public/site"), img.file);
    images[img.key] = { source, ...info, file: `/site/${img.file}` };
  }

  return {
    nav,
    headerActions: actions,
    accountPages,
    categoryTabs: tabs,
    categoryImages: tabImages,
    catalogAll,
    services,
    about,
    faq,
    faqMore,
    subscribe: {
      text: oneLine(subscribe.match(/default-state">([\s\S]*?)<\/div>/)[1]),
      placeholder: subscribe.match(/placeholder="([^"]*)"/)?.[1] ?? null,
      button: oneLine(subscribe.match(/<button type="submit"[^>]*>([\s\S]*?)<\/button>/)[1]),
    },
    footerGroups,
    socials,
    payments,
    copyright,
    pages: { about: about_page, wantToGoOut: wtgo_page },
    images,
  };
}

// ---------------------------------------------------------------------- main

const homeRaw = await get(`${LIVE}/`);
const grid = parseGrid(stripScripts(homeRaw));
const gridSlugs = grid.map((g) => g.slug);
if (JSON.stringify(gridSlugs) !== JSON.stringify(SLUGS)) {
  console.warn("Home grid differs from the expected slug list:", gridSlugs);
}

const products = [];
for (const slug of SLUGS) {
  products.push(await scrapeProduct(slug, grid.find((g) => g.slug === slug)));
  console.log("fetched", slug);
}

const site = await scrapeSite(homeRaw);

const rawDir = path.join(ROOT, "src/data/raw");
await mkdir(rawDir, { recursive: true });
await writeFile(path.join(rawDir, "products.json"), JSON.stringify(products, null, 2) + "\n");
await writeFile(path.join(rawDir, "site.json"), JSON.stringify(site, null, 2) + "\n");
console.log("wrote", rel(path.join(rawDir, "products.json")), "and", rel(path.join(rawDir, "site.json")));
