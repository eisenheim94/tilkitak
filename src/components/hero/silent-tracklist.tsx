"use client";

import { useEffect, useRef } from "react";
import { usePlayback } from "@/components/playback/playback-provider";
import type { Product, SiteTrack } from "@/data/types";
import { cn } from "@/lib/utils";

interface Group {
  heading: string | null;
  tracks: { track: SiteTrack; index: number }[];
}

/** Consecutive tracks with the same disc heading, each keeping its index in the whole list. */
function groupByDisc(tracklist: SiteTrack[]): Group[] {
  const groups: Group[] = [];
  tracklist.forEach((track, index) => {
    const heading = track.disc ?? null;
    const last = groups[groups.length - 1];
    if (last && last.heading === heading) last.tracks.push({ track, index });
    else groups.push({ heading, tracks: [{ track, index }] });
  });
  return groups;
}

/**
 * The site track list as plain text, with an honest line about why there is no embed.
 * The highlight follows the playback track index: positions repeat across discs, so the
 * index is the only reliable key.
 */
export function SilentTracklist({ release }: { release: Product }) {
  const { state } = usePlayback();
  const listRef = useRef<HTMLDivElement>(null);
  const current = state.trackIndex;
  const tracklist = release.tracklist;

  // Keep the highlighted line inside the scroll box without moving the page.
  useEffect(() => {
    const box = listRef.current;
    if (!box || current === null) return;
    const row = box.querySelector<HTMLElement>("[aria-current]");
    if (!row) return;
    const top = row.offsetTop - box.offsetTop;
    if (top < box.scrollTop) box.scrollTop = top;
    else if (top + row.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = top + row.offsetHeight - box.clientHeight;
    }
  }, [current]);

  const line = release.spotify ? "Spotify зараз недоступний" : "Цього релізу немає на Spotify";

  return (
    <div className="flex flex-col gap-4">
      <p className="font-mono text-[13px] text-muted">{line}</p>
      {tracklist && tracklist.length > 0 ? (
        <div ref={listRef} className="relative max-h-[352px] overflow-y-auto pr-2">
          {groupByDisc(tracklist).map((group, g) => (
            <div key={g} className={cn(g > 0 && "mt-5")}>
              {group.heading ? (
                <h3 className="mb-2 font-mono text-xs tracking-[0.08em] text-subtle uppercase">
                  {group.heading}
                </h3>
              ) : null}
              <ol className="flex flex-col">
                {group.tracks.map(({ track, index }) => (
                  <li
                    key={index}
                    aria-current={index === current ? "true" : undefined}
                    className={cn(
                      "-mx-2 flex items-baseline gap-4 px-2 py-1.5 text-sm break-normal hyphens-none",
                      index === current ? "bg-surface-2 text-foreground" : "text-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "w-8 shrink-0 font-mono text-xs",
                        index === current ? "text-foreground" : "text-subtle",
                      )}
                    >
                      {track.pos}
                    </span>
                    <span>{track.title}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
