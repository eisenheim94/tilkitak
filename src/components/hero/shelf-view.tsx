"use client";

import { memo, useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { PlayIcon } from "@phosphor-icons/react";
import { usePlayback } from "@/components/playback/playback-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import DiscCascadeCarousel from "@/components/ui/disc-cascade-carousel";
import { CASCADE_START, cascadeReleases } from "@/data/products";
import { surfaceOf } from "@/components/vinyl/surface";
import { formatPrice } from "@/lib/format";
import { useBlurSwap } from "./use-blur-swap";
import { cn } from "@/lib/utils";

const display = "var(--font-display), ui-sans-serif, system-ui, sans-serif";
const sans = "var(--font-onest), ui-sans-serif, system-ui, sans-serif";

// Memoised with stable props, so the playback reports that re-render the shelf's text leave the
// twelve sleeves alone.
const Cascade = memo(DiscCascadeCarousel);
const NO_NAV: never[] = [];

const items = cascadeReleases.map((p) => ({
  id: p.slug,
  title: p.title,
  src: p.cover,
  labelFocus: p.labelFocus,
  surface: surfaceOf(p),
}));

function indexOfSlug(slug: string | null): number | null {
  if (slug === null) return null;
  const i = cascadeReleases.findIndex((p) => p.slug === slug);
  return i === -1 ? null : i;
}

/**
 * The longest titles must stay within two lines of the text block. From xl up the size also
 * follows the screen's height (the smaller size at 800 px and below, the larger at 920 px and
 * above), because on a short screen the previous record rises close under the buttons.
 */
function titleSize(title: string): string {
  return title.length <= 14
    ? "text-4xl xl:[font-size:clamp(2.25rem,calc(2.25rem+(100dvh-800px)*0.1),3rem)]"
    : "text-3xl xl:[font-size:clamp(1.875rem,calc(1.875rem+(100dvh-800px)*0.05),2.25rem)]";
}

function Rule() {
  return <span aria-hidden="true" className="h-3.5 w-px bg-line" />;
}

interface ShelfViewProps {
  /** Receives the element of the chosen record's slide, for the shelf to player flight. */
  activeSlideRef?: RefObject<HTMLElement | null>;
  /** The chosen record is out of its sleeve (it is in the player and no copy is moving it). */
  recordOut?: boolean;
}

/**
 * The cascade of records and the chosen release's text. From lg up the text sits over the
 * cascade at the top left; below lg it sits under the cascade. The chosen record follows the
 * playback provider: when another part of the page selects a release, the shelf moves to it.
 */
export function ShelfView({ activeSlideRef, recordOut = false }: ShelfViewProps) {
  const { state, select } = usePlayback();
  const [index, setIndex] = useState(() => indexOfSlug(state.slug) ?? indexOfSlug(CASCADE_START) ?? 0);
  const [seenSlug, setSeenSlug] = useState(state.slug);
  const carouselBoxRef = useRef<HTMLDivElement>(null);
  const swapRef = useRef<HTMLDivElement>(null);

  // Adjusting state while rendering: the provider's choice moved, so the shelf follows it.
  if (state.slug !== seenSlug) {
    setSeenSlug(state.slug);
    const next = indexOfSlug(state.slug);
    if (next !== null) setIndex(next);
  }

  // The carousel keeps its slides to itself; the active one carries data-active.
  useLayoutEffect(() => {
    if (!activeSlideRef) return;
    activeSlideRef.current =
      carouselBoxRef.current?.querySelector<HTMLElement>("[data-id][data-active]") ?? null;
  }, [index, activeSlideRef]);

  const release = cascadeReleases[index];
  const inPlayer = state.view === "player";
  // The shelf stays live for a moment after a choice (while the sleeve slides off): not twice.
  const onSelect = useCallback(
    (_: unknown, i: number) => {
      if (!inPlayer) select(cascadeReleases[i].slug);
    },
    [inPlayer, select],
  );
  // The title and the line under it change through blur; the buttons always act on the chosen record.
  const shown = useBlurSwap(release, swapRef);

  return (
    <div
      className={cn(
        // Below lg the text sits on the hero's bottom edge and the cascade (with its arrows) at the
        // top: a title of one line or two only changes the gap between them, so nothing jumps.
        "relative flex grow flex-col justify-between lg:block",
        // From lg the text sits over the cascade. On a short screen the records sit lower by
        // --dcc-shift (the carousel's own hook; nothing on a tall screen) and are limited by the
        // height as well as the width, so the previous record never reaches the buttons.
        "lg:[--dcc-shift:clamp(0px,calc((960px-100dvh)*0.53),72px)]",
        "[--shelf-h:clamp(300px,calc(100dvh-68px-17rem),520px)] lg:[--shelf-h:calc(100dvh-68px)]",
        "[--shelf-disc:clamp(180px,50vw,280px)] lg:[--shelf-disc:clamp(150px,min(40vmin,30vw,calc(var(--shelf-h)*0.62)),340px)]",
      )}
    >
      <div ref={carouselBoxRef} className="relative">
        {/* The light behind the cascade is its own layer, so it can travel at its own pace. */}
        <div
          aria-hidden="true"
          className="st-light absolute inset-0 bg-[radial-gradient(ellipse_62%_50%_at_50%_calc(52%+var(--dcc-shift,0px)),var(--color-surface-2),var(--color-background))]"
        />
        <div className="st-cascade relative">
          <Cascade
            items={items}
            height="var(--shelf-h)"
            discSize="var(--shelf-disc)"
            loop
            autoplay={0}
            index={index}
            onIndexChange={setIndex}
            onSelect={onSelect}
            pulledId={recordOut ? state.slug : null}
            // The chosen record turns slowly, a turn in 6 s, under the pointer or all the time on a
            // touch screen: a record being shown, not played.
            spin={6}
            // Sleeves are square and the record peeks out on the right: a wider, steeper line than
            // bare records need, so the next sleeve does not cover the chosen record.
            spacing={1.4}
            rise={0.3}
            brand=""
            nav={NO_NAV}
            indexLabel="Усі релізи"
            details={false}
            reviews={false}
            frame={false}
            hint=""
            background="transparent"
            color="var(--color-foreground)"
            serif={display}
            sans={sans}
            display={display}
            fontHref={null}
            ariaLabel="Каскад платівок"
          />
        </div>
      </div>

      <div className="st-text pointer-events-none px-(--page-gutter) pt-6 pb-10 lg:absolute lg:top-20 lg:left-(--page-gutter) xl:top-24 lg:w-[min(26rem,46%)] lg:p-0">
        <p className="font-mono text-xs tracking-[0.14em] text-subtle uppercase">Нові релізи</p>
        <div ref={swapRef} className="mt-3">
          <h1
            className={cn(
              "font-display leading-[1.05] font-bold tracking-[-0.02em] break-normal hyphens-none text-balance",
              titleSize(shown.title),
            )}
          >
            {shown.title}
          </h1>
          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[13px] text-muted">
            {shown.artist ? (
              <>
                <span>{shown.artist}</span>
                <Rule />
              </>
            ) : null}
            <span>Вініл</span>
            {shown.priceUah !== undefined ? (
              <>
                <Rule />
                <span>{formatPrice(shown.priceUah)}</span>
              </>
            ) : null}
          </p>
        </div>
        <div className="pointer-events-auto mt-6 flex w-fit flex-wrap gap-3">
          <Button onClick={() => select(release.slug)}>
            <PlayIcon aria-hidden weight="fill" data-icon="inline-start" />
            Поставити платівку
          </Button>
          <a
            href={release.url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "secondary" })}
          >
            Детальніше
          </a>
        </div>
      </div>
    </div>
  );
}
