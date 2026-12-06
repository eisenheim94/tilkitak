"use client";

import type { CSSProperties } from "react";
import { useCart } from "@/components/playback/cart-provider";
import { usePlayback } from "@/components/playback/playback-provider";
import { SpotifyEmbedSlot } from "@/components/playback/spotify-embed-slot";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Product } from "@/data/types";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { releaseFacts } from "./release-facts";
import { SilentTracklist } from "./silent-tracklist";

/** A panel item travels in with the player; `i` is its place, which sets its delay. */
const item = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * The column next to the player. `release` is null only before the first record is chosen,
 * when the view is hidden; the embed slot is still rendered so the Spotify controller can
 * get ready in the background.
 */
export function ReleasePanel({ release }: { release: Product | null }) {
  const { mode } = usePlayback();
  const { add } = useCart();
  const silent = mode === "silent";
  const rows = release ? releaseFacts(release) : [];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {release ? (
        <header className="flex flex-col gap-2">
          {release.artist ? (
            <p style={item(0)} className="st-item font-sans text-sm text-muted">
              {release.artist}
            </p>
          ) : null}
          <h2 style={item(1)} className="st-item font-display text-3xl leading-[1.05] font-bold tracking-[-0.02em] break-normal hyphens-none text-balance md:text-4xl">
            {release.title}
          </h2>
        </header>
      ) : null}

      {/*
        The embed stays mounted for every record. In silent mode it is moved out of sight
        (opacity 0, inert, taken out of the flow) and never hidden with display: none, which
        would stop the controller for the next record that has a Spotify source.
      */}
      <div style={item(2)} className="st-item relative">
        <div
          inert={silent}
          className={cn(
            "w-full",
            silent && "pointer-events-none absolute inset-x-0 top-0 opacity-0",
          )}
        >
          <SpotifyEmbedSlot className="w-full" />
        </div>
        {silent && release ? <SilentTracklist release={release} /> : null}
      </div>

      {rows.length > 0 ? (
        <dl
          style={item(3)}
          className="st-item grid grid-cols-[auto_minmax(0,1fr)] gap-x-8 gap-y-2 font-mono text-[13px]"
        >
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-subtle">{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {release?.priceUah !== undefined ? (
        <p style={item(4)} className="st-item font-mono text-xl">
          {formatPrice(release.priceUah)}
        </p>
      ) : null}

      {release ? (
        <div style={item(5)} className="st-item flex flex-wrap items-center gap-3">
          {release.soldOut ? (
            <p className="font-mono text-[13px] text-muted">Тираж продано</p>
          ) : (
            <Button onClick={() => add(release.slug)}>В кошик</Button>
          )}
          <a
            href={release.url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "secondary" })}
          >
            Детальніше
          </a>
        </div>
      ) : null}
    </div>
  );
}
