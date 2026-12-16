import Link from "next/link";
import type { ReactNode } from "react";

type Action = { label: string; href: string };

// The hero states the platform (WSD30). Dark, in the navy of the palette, with the viewer's dark below it so a
// machine or a screenshot sits in it naturally (WSD8).
export function Hero({ eyebrow, headline, lead, actions = [], children }: {
  eyebrow?: string;
  headline: string;
  lead?: string;
  actions?: Action[];
  children?: ReactNode;
}) {
  return (
    <section className="bg-gradient-to-b from-navy to-viewer-bg text-viewer-text">
      <div className="wrap grid items-center gap-10 py-16 md:py-24 lg:grid-cols-[1.1fr_1fr]">
        <div>
          {eyebrow && <p className="eyebrow text-cyan">{eyebrow}</p>}
          <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-paper md:text-5xl">{headline}</h1>
          {lead && <p className="mt-5 max-w-xl text-lg leading-relaxed text-viewer-muted">{lead}</p>}
          {actions.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-3">
              {actions.map((a, i) => (
                <Link key={a.href} href={a.href} className={i === 0 ? "btn btn-primary" : "btn btn-ghost text-paper"}>
                  {a.label}
                </Link>
              ))}
            </div>
          )}
        </div>
        {children && <div>{children}</div>}
      </div>
    </section>
  );
}

export function PageHeader({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: string }) {
  return (
    <section className="border-b border-line bg-mist">
      <div className="wrap py-12 md:py-16">
        {eyebrow && <p className="eyebrow text-blue">{eyebrow}</p>}
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-navy md:text-4xl">{title}</h1>
        {lead && <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted">{lead}</p>}
      </div>
    </section>
  );
}
