"use client";

import type { Product } from "@/data/types";
import { cn } from "@/lib/utils";
import { groupByDisc } from "./disc-groups";

/**
 * The site track list as plain text, with an honest line about why there is no embed. Nothing
 * is marked as playing: a silent record only turns, with no sound and no current track.
 */
export function SilentTracklist({ release }: { release: Product }) {
  const tracklist = release.tracklist;

  const line = release.spotify ? "Spotify зараз недоступний" : "Цього релізу немає на Spotify";

  return (
    <div className="flex flex-col gap-4">
      <p className="font-mono text-[13px] text-muted">{line}</p>
      {tracklist && tracklist.length > 0 ? (
        <div className="relative pr-2 lg:max-h-[352px] lg:overflow-y-auto">
          {groupByDisc(tracklist).map((group, g) => (
            <div key={g} className={cn(g > 0 && "mt-5")}>
              {group.heading ? (
                <h3 className="mb-2 font-mono text-xs text-subtle">
                  {group.heading}
                </h3>
              ) : null}
              <ol className="flex flex-col">
                {group.tracks.map(({ track, index }) => (
                  <li
                    key={index}
                    className="flex items-baseline gap-4 py-1.5 text-sm text-muted break-normal hyphens-none"
                  >
                    <span className="w-8 shrink-0 font-mono text-xs text-subtle">{track.pos}</span>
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
