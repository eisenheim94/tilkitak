"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRightIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { ProductCard } from "@/components/sections/product-card";
import { Reveal } from "@/components/site/reveal";
import { Button, buttonVariants } from "@/components/ui/button";
import { products } from "@/data/products";
import { links } from "@/data/site";
import { cn } from "@/lib/utils";
import { sectionHeading } from "./styles";

// The row starts on the page container's left edge (--page-gutter), so the first card lines up
// with the heading, and runs to the edge of the screen on the right.
const ROW_INSET = "pl-(--page-gutter) pr-(--page-pad)";
const ROW_SCROLL_INSET = "scroll-pl-(--page-gutter)";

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
    <section className="section-y">
      <div className="container-page flex items-end justify-between gap-6">
        <Reveal as="h2" className={sectionHeading}>
          Усі новинки
        </Reveal>
        <div className="hidden gap-2 md:flex">
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Попередні"
            aria-disabled={atStart}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
            onClick={() => !atStart && scrollRow(-1)}
          >
            <CaretLeftIcon aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Наступні"
            aria-disabled={atEnd}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
            onClick={() => !atEnd && scrollRow(1)}
          >
            <CaretRightIcon aria-hidden />
          </Button>
        </div>
      </div>

      <Reveal delay={50} className="mt-10 md:mt-14">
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

      <div className="container-page mt-10 md:mt-14">
        <Reveal delay={100}>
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
