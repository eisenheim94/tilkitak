"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRightIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { ProductCard } from "@/components/sections/product-card";
import { Reveal } from "@/components/site/reveal";
import { Button, buttonVariants } from "@/components/ui/button";
import { products } from "@/data/products";
import { links } from "@/data/site";
import { cn } from "@/lib/utils";

// Same inline padding as the page container (max-w-7xl, px-5 / px-8), so the first card lines up
// with the heading while the row itself runs to the edge of the screen.
const ROW_INSET = "px-5 md:px-8 xl:px-[calc((100%-80rem)/2+2rem)]";
const ROW_SCROLL_INSET = "scroll-pl-5 md:scroll-pl-8 xl:scroll-pl-[calc((100%-80rem)/2+2rem)]";

export function NewArrivals() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  // Track the two end cards with an observer rather than a scroll listener: the arrows
  // are disabled when there is nowhere left to go.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const first = listRef.current?.firstElementChild;
    const last = listRef.current?.lastElementChild;
    if (!scroller || !first || !last) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === first) setAtStart(entry.isIntersecting);
          if (entry.target === last) setAtEnd(entry.isIntersecting);
        }
      },
      { root: scroller, threshold: 0.95 },
    );
    io.observe(first);
    io.observe(last);
    return () => io.disconnect();
  }, []);

  function scrollRow(direction: 1 | -1) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const cards = listRef.current?.children;
    const step =
      cards && cards.length > 1
        ? (cards[1] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft
        : scroller.clientWidth;
    const perPage = Math.max(1, Math.floor(scroller.clientWidth / step));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollBy({ left: direction * perPage * step, behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <section className="py-24 md:py-32">
      <div className="mx-auto flex max-w-7xl items-end justify-between gap-6 px-5 md:px-8">
        <Reveal as="h2" className="font-display text-3xl md:text-5xl">
          Усі новинки
        </Reveal>
        <div className="hidden gap-2 md:flex">
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Попередні"
            aria-disabled={atStart}
            className="aria-disabled:opacity-50"
            onClick={() => !atStart && scrollRow(-1)}
          >
            <CaretLeftIcon aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Наступні"
            aria-disabled={atEnd}
            className="aria-disabled:opacity-50"
            onClick={() => !atEnd && scrollRow(1)}
          >
            <CaretRightIcon aria-hidden />
          </Button>
        </div>
      </div>

      <Reveal className="mt-10 md:mt-14">
        <div
          ref={scrollerRef}
          role="region"
          aria-label="Усі новинки"
          tabIndex={0}
          className={`focus-visible:outline-offset-[-2px] focus-visible:[box-shadow:inset_0_0_0_4px_#101010,inset_-1px_-1px_0_6px_#9af0e0,inset_1px_1px_0_6px_#4100f7] snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-4 [scrollbar-color:var(--line)_transparent] [scrollbar-width:thin] ${ROW_SCROLL_INSET}`}
        >
          <ul ref={listRef} className={`flex w-max items-stretch gap-4 ${ROW_INSET}`}>
            {products.map((product) => (
              <li key={product.slug} className="flex">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </div>
      </Reveal>

      <div className="mx-auto mt-10 max-w-7xl px-5 md:mt-14 md:px-8">
        <Reveal>
          <a
            href={links.newReleases}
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
