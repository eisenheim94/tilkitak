import Image from "next/image";
import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import { Reveal } from "@/components/site/reveal";
import { buttonVariants } from "@/components/ui/button";
import { LIVE, formats, links } from "@/data/site";
import { cn } from "@/lib/utils";
import { sectionHeading } from "./styles";

interface Tile {
  cell: string;
  shape: string;
  sizes: string;
  position: string;
  label: string;
}

// Placement per tile, keyed by the format's link. From md up the grid is 1.4fr 1fr 1fr: vinyl
// spans both rows on the left, CD and cassettes share the top right, merch fills the bottom
// right. Below md: two columns, vinyl and merch full width, CD and cassettes side by side.
// A format without an entry gets the small default cell and flows into the grid.
const SMALL_TILE: Tile = {
  cell: "",
  shape: "aspect-square md:aspect-auto",
  sizes: "(min-width: 768px) 30vw, 50vw",
  position: "object-center",
  label: "text-base min-[560px]:text-2xl md:text-base lg:text-xl xl:text-4xl",
};

const TILES: Record<string, Tile> = {
  [`${LIVE}/vinil`]: {
    cell: "col-span-2 md:col-span-1 md:row-span-2",
    shape: "aspect-[4/3] md:aspect-auto",
    sizes: "(min-width: 768px) 42vw, 100vw",
    position: "object-[65%_50%]",
    label: "text-2xl md:text-5xl",
  },
  [`${LIVE}/cd-disk`]: SMALL_TILE,
  [`${LIVE}/cassette-tape`]: SMALL_TILE,
  [`${LIVE}/merc`]: {
    cell: "col-span-2",
    shape: "aspect-[16/9] md:aspect-auto",
    sizes: "(min-width: 768px) 58vw, 100vw",
    position: "object-[50%_30%]",
    label: "text-2xl md:text-3xl lg:text-4xl",
  },
};

export function Formats() {
  // First section after the hero: the hero has no padding of its own, so this one takes the full gap.
  return (
    <section className="pt-20 pb-10 md:pt-32 md:pb-16">
      <div className="container-page">
        <Reveal as="h2" className={sectionHeading}>
          Каталог товарів
        </Reveal>

        <div className="mt-10 grid grid-cols-2 gap-3 md:mt-14 md:auto-rows-[clamp(260px,26vw,380px)] md:grid-cols-[1.4fr_1fr_1fr] md:gap-4">
          {formats.map((format, i) => {
            const tile = TILES[format.href] ?? SMALL_TILE;
            return (
              <Reveal key={format.href} delay={i * 50} className={tile.cell}>
                <a
                  href={format.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "group relative block h-full w-full overflow-hidden bg-surface transition-[scale] duration-[160ms] ease-(--ease-out) active:scale-[0.97]",
                    tile.shape,
                  )}
                >
                  <Image
                    src={format.image}
                    alt=""
                    fill
                    sizes={tile.sizes}
                    className={cn(
                      "object-cover transition-[scale] duration-[400ms] ease-(--ease-out) group-hover:scale-[1.04]",
                      tile.position,
                    )}
                  />
                  <div
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-background/90 from-10% via-background/60 via-45% to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 md:p-4 lg:p-6">
                    <span className={cn("font-display leading-none break-normal hyphens-none", tile.label)}>
                      {format.label}
                    </span>
                    <ArrowUpRightIcon aria-hidden className="size-5 shrink-0 xl:size-8" />
                  </div>
                </a>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-10 md:mt-14">
          <a
            href={links.catalog}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
          >
            Дивитися всі
            <ArrowUpRightIcon aria-hidden />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
