"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { ArrowUpRightIcon, HeartIcon, PlayIcon } from "@phosphor-icons/react";
import { usePlaybackActions } from "@/components/playback/playback-provider";
import { Button } from "@/components/ui/button";
import { BADGE_LABEL, type Product, type ProductKind } from "@/data/types";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<ProductKind, string> = {
  vinyl: "Вініл",
  cd: "CD",
  merch: "Мерч",
};

// Brand spectrum behind a 60% dark layer: #FAFAFA on the bright yellow and mint stops
// measures 1.2:1 without it and 2.7:1 with the 35% layer, so 60% is what passes AA
// (lowest ratio across all stops is 5.5:1).
function BadgeChip({ label }: { label: string }) {
  return (
    <span className="relative bg-spectrum px-1.5 py-1 text-[11px] leading-none font-semibold tracking-wide whitespace-nowrap text-foreground">
      <span aria-hidden className="absolute inset-0 bg-background/60" />
      <span className="relative">{label}</span>
    </span>
  );
}

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  // Actions only: a card does not show playback, so the embed's reports never re-render it.
  const { select } = usePlaybackActions();
  const [favorite, setFavorite] = useState(false);
  const titleId = useId();

  // The scroll and select() share one click: select() has to run inside the user gesture.
  // Without a #stage element on the page (a preview route) the scroll is skipped.
  function listen() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("stage")
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    select(product.slug);
  }

  return (
    <article className={cn("flex h-full w-65 shrink-0 snap-start flex-col md:w-75", className)}>
      <div className="relative">
        <a
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          aria-hidden
          className="group relative block aspect-square overflow-hidden bg-surface"
        >
          <Image
            src={product.cover}
            alt=""
            fill
            sizes="(min-width: 768px) 300px, 260px"
            className="object-cover transition-[scale] duration-[400ms] ease-(--ease-out) group-hover:scale-[1.03]"
          />
        </a>

        {product.badges.length > 0 && (
          <ul className="pointer-events-none absolute top-2 left-2 flex flex-col items-start gap-1">
            {product.badges.map((badge) => (
              <li key={badge}>
                <BadgeChip label={BADGE_LABEL[badge]} />
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          aria-pressed={favorite}
          aria-label="Обране"
          aria-describedby={titleId}
          onClick={() => setFavorite((on) => !on)}
          className="group/heart absolute top-1 right-1 flex size-11 items-center justify-center text-foreground transition-[scale] duration-[160ms] ease-(--ease-out) active:scale-[0.97]"
        >
          <span className="flex size-9 items-center justify-center border border-line bg-surface/80">
            <HeartIcon aria-hidden weight={favorite ? "fill" : "regular"} className="size-5" />
          </span>
        </button>
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <p className="min-h-4 text-xs text-muted">{product.artist}</p>
        <h3 id={titleId} className="mt-1 font-display text-lg leading-tight break-normal hyphens-none">
          <a
            href={product.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 decoration-1 hover:underline"
          >
            {product.title}
          </a>
        </h3>
        <p className="mt-1.5 text-xs text-subtle">{KIND_LABEL[product.kind]}</p>

        <div className="mt-auto pt-4">
          {(product.priceUah !== undefined || product.soldOut) && (
            <p className="flex items-baseline justify-between gap-3">
              {product.priceUah !== undefined && (
                <span className="font-mono text-sm">{formatPrice(product.priceUah)}</span>
              )}
              {product.soldOut && <span className="text-xs text-subtle">Тираж продано</span>}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between gap-3">
            {product.inCascade && (
              <Button
                variant="outline"
                size="sm"
                onClick={listen}
                aria-label={`Слухати: ${product.title}`}
              >
                <PlayIcon aria-hidden weight="fill" />
                Слухати
              </Button>
            )}
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Детальніше: ${product.title}`}
              className="ml-auto inline-flex items-center gap-1 py-2 text-sm text-muted transition-colors duration-150 hover:text-foreground"
            >
              Детальніше
              <ArrowUpRightIcon aria-hidden className="size-3.5" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
