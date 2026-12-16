import Link from "next/link";
import type { ReactNode } from "react";

export function LinkCard({ href, eyebrow, title, children }: { href: string; eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-lg border border-line bg-paper p-6 no-underline transition-colors hover:border-blue/50"
    >
      {eyebrow && <p className="eyebrow text-cyan-ink">{eyebrow}</p>}
      <h3 className="mt-2 text-lg font-semibold text-navy group-hover:text-blue">{title}</h3>
      {children && <div className="mt-2 text-sm leading-relaxed text-muted">{children}</div>}
      <span className="mt-auto pt-4 text-sm font-medium text-blue">Read more →</span>
    </Link>
  );
}
