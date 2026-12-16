import type { ReactNode } from "react";

export function Section({ id, eyebrow, title, lead, children, tone = "paper" }: {
  id?: string;
  eyebrow?: string;
  title?: string;
  lead?: string;
  children?: ReactNode;
  tone?: "paper" | "mist";
}) {
  return (
    <section id={id} className={tone === "mist" ? "bg-mist" : undefined}>
      <div className="wrap py-14 md:py-20">
        {eyebrow && <p className="eyebrow text-blue">{eyebrow}</p>}
        {title && <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy md:text-3xl">{title}</h2>}
        {lead && <p className="mt-3 max-w-3xl text-muted">{lead}</p>}
        <div className={title || lead ? "mt-8" : undefined}>{children}</div>
      </div>
    </section>
  );
}
