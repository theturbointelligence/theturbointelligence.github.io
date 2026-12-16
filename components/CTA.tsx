import Link from "next/link";
import { demo } from "@/lib/site";

// The call to action closing a page (draft §5.6): request a demonstration, or contact the team.
export function CTA({ title, lead }: { title: string; lead?: string }) {
  return (
    <section className="bg-navy text-paper">
      <div className="wrap flex flex-col items-start gap-6 py-14 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
          {lead && <p className="mt-2 max-w-2xl text-highlight">{lead}</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={demo.href} className="btn btn-primary">{demo.label}</Link>
          <Link href={`${demo.href}?topic=contact`} className="btn btn-ghost">Contact the team</Link>
        </div>
      </div>
    </section>
  );
}
