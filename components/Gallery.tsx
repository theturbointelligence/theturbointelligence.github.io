import { Figure } from "./Figure";

/** The platform doing a product's or solution's work, in cleared pictures from media.yaml (WSD7). */
export function Gallery({ ids, title = "On the platform" }: { ids: string[]; title?: string }) {
  if (!ids.length) return null;
  return (
    <section className="bg-mist" aria-label={title}>
      <div className="wrap py-14 md:py-16">
        <h2 className="text-2xl font-semibold tracking-tight text-navy">{title}</h2>
        <div className="mt-6 grid gap-x-6 md:grid-cols-2" data-gallery>
          {ids.map((id) => (
            <Figure key={id} id={id} showAlt />
          ))}
        </div>
      </div>
    </section>
  );
}
