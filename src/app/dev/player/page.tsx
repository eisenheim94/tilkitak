"use client";

import * as React from "react";

import { PortableCdPlayer } from "@/components/ui/portable-cd-player";
import { VinylFace } from "@/components/vinyl/vinyl-face";
import { cascadeReleases } from "@/data/products";

type Mode = "stop" | "play" | "pause";

const release = cascadeReleases[3] ?? cascadeReleases[0];
const TRACK_COUNT = 9;

function Record({ eager = false }: { eager?: boolean }) {
  return (
    <VinylFace
      cover={release.cover}
      alt={release.title}
      labelFocus={release.labelFocus}
      eager={eager}
    />
  );
}

export default function PlayerPreviewPage() {
  const [mode, setMode] = React.useState<Mode>("stop");
  const [elapsed, setElapsed] = React.useState(0);
  const [track, setTrack] = React.useState(1);
  const [hasDisc, setHasDisc] = React.useState(true);

  React.useEffect(() => {
    if (mode !== "play") return;
    const id = setInterval(() => setElapsed((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [mode]);

  return (
    <main className="mx-auto flex max-w-5xl flex-col items-center gap-10 px-4 pb-16">
      <PortableCdPlayer
        mode={mode}
        elapsedSec={elapsed}
        trackNumber={hasDisc ? track : null}
        lcdMessage={hasDisc ? null : "LOAD"}
        disc={hasDisc ? <Record eager /> : undefined}
        onPlayPause={() => setMode((m) => (m === "play" ? "pause" : "play"))}
        onNext={() => {
          setTrack((t) => (t % TRACK_COUNT) + 1);
          setElapsed(0);
        }}
        onPrev={() => setElapsed(0)}
        onEject={() => {
          setHasDisc(false);
          setMode("stop");
          setElapsed(0);
        }}
      >
        {hasDisc ? null : (
          <button
            type="button"
            className="bg-foreground px-4 py-2 text-sm text-background"
            onClick={() => setHasDisc(true)}
          >
            Повернути платівку
          </button>
        )}
      </PortableCdPlayer>

      <div className="flex w-full flex-wrap justify-center gap-8">
        <PortableCdPlayer size={360} mode="stop" elapsedSec={0} lcdMessage="LOAD" />
        <PortableCdPlayer
          size={360}
          mode="pause"
          elapsedSec={73}
          trackNumber={2}
          showPrevKey={false}
          showNextKey={false}
          disc={<Record />}
        />
        <PortableCdPlayer
          size={360}
          mode="stop"
          elapsedSec={0}
          lidOpen={false}
          disc={<Record />}
        />
      </div>
    </main>
  );
}
