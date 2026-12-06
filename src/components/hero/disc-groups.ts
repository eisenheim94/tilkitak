import type { SiteTrack } from "@/data/types";

export interface DiscGroup {
  /** The disc heading as written on the site, null for tracks without one. */
  heading: string | null;
  /** Each track keeps its index in the whole list: positions repeat across discs. */
  tracks: { track: SiteTrack; index: number }[];
}

/** Consecutive tracks with the same disc heading form one group, in the original order. */
export function groupByDisc(tracklist: SiteTrack[]): DiscGroup[] {
  const groups: DiscGroup[] = [];
  tracklist.forEach((track, index) => {
    const heading = track.disc ?? null;
    const last = groups[groups.length - 1];
    if (last && last.heading === heading) last.tracks.push({ track, index });
    else groups.push({ heading, tracks: [{ track, index }] });
  });
  return groups;
}
