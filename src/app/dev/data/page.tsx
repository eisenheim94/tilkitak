import type { CSSProperties } from "react";
import { cascadeReleases } from "@/data/products";
import type { Product } from "@/data/types";

// The label of a record is a circle of 46% of the record's diameter. labelFocus
// puts the point (x%, y%) of the cover in the middle of that circle and zooms
// around it. The same style object is what the record face has to apply.
function cropStyle(p: Product): CSSProperties {
  const { x, y, scale } = p.labelFocus ?? { x: 50, y: 50, scale: 1 };
  return {
    objectFit: "cover",
    objectPosition: `${x}% ${y}%`,
    transformOrigin: `${x}% ${y}%`,
    transform: `translate(${50 - x}%, ${50 - y}%) scale(${scale})`,
  };
}

const PANEL = 200;

function Circle({ p, size }: { p: Product; size: number }) {
  return (
    <div
      className="relative shrink-0 overflow-hidden bg-[#0c0c0c]"
      style={{ width: size, height: size, borderRadius: "50%" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- same plain img as the record face */}
      <img
        src={p.cover}
        alt=""
        className="absolute inset-0 size-full"
        style={cropStyle(p)}
        draggable={false}
      />
    </div>
  );
}

export default function DataPreviewPage() {
  return (
    <main className="mx-auto max-w-[1360px] px-6 py-12">
      <h1 className="mb-2 font-display text-4xl font-bold">Обкладинки каскаду</h1>
      <p className="mb-10 font-mono text-sm text-subtle">
        Квадрат, вініл з колом 46%, те саме коло збільшене
      </p>
      <div className="grid grid-cols-1 gap-x-10 gap-y-10 xl:grid-cols-2">
        {cascadeReleases.map((p) => (
          <section key={p.slug} data-slug={p.slug} className="border-t border-line pt-4">
            <h2 className="mb-1 text-sm text-muted">
              {p.artist ? `${p.artist}: ${p.title}` : p.title}
            </h2>
            <p className="mb-3 font-mono text-xs text-subtle">
              {p.slug} / {p.coverWidth}x{p.coverHeight} / focus{" "}
              {p.labelFocus
                ? `${p.labelFocus.x} ${p.labelFocus.y} ${p.labelFocus.scale}`
                : "default"}
            </p>
            <div className="flex items-start gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- dev preview of the raw file */}
              <img
                src={p.cover}
                alt=""
                width={PANEL}
                height={PANEL}
                className="shrink-0"
                style={{ width: PANEL, height: PANEL }}
              />
              <div
                className="relative grid shrink-0 place-items-center bg-[#0c0c0c]"
                style={{ width: PANEL, height: PANEL, borderRadius: "50%" }}
              >
                <Circle p={p} size={PANEL * 0.46} />
              </div>
              <Circle p={p} size={PANEL} />
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
