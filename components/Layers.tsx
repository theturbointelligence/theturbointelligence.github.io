import type { Layer, LayerId } from "@/lib/content";

// The platform's four layers, which are the draft's four pillars (WSD30): physics-based simulation with TurboTides,
// engineering design in ATX, engineering intelligence in DIS, agentic AI in the AI Turbo Engineer.
export function LayersDiagram({ layers, highlight }: { layers: Layer[]; highlight?: LayerId[] }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" aria-label="The platform's layers">
      {layers.map((l) => {
        const on = !highlight || highlight.includes(l.id);
        return (
          <li
            key={l.id}
            id={l.id}
            className={`rounded-lg border p-5 ${on ? "border-blue/30 bg-paper shadow-sm" : "border-line bg-mist opacity-70"}`}
          >
            <p className="eyebrow text-cyan-ink">{l.part}</p>
            <h3 className="mt-2 text-lg font-semibold text-navy">{l.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{l.summary}</p>
          </li>
        );
      })}
    </ol>
  );
}

/** A strip naming the layers a page uses (WSD30). */
export function LayersStrip({ layers, used }: { layers: Layer[]; used: LayerId[] }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
      <span className="font-medium text-slate">On the platform:</span>
      {layers
        .filter((l) => used.includes(l.id))
        .map((l) => (
          <a key={l.id} href={`/platform#${l.id}`} className="rounded-full bg-highlight px-3 py-0.5 text-navy hover:bg-cyan-soft">
            {l.name}
          </a>
        ))}
    </p>
  );
}
