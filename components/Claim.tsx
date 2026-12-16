import { loadClaims, type Claim as ClaimRecord } from "@/lib/claims";

let cache: Map<string, ClaimRecord> | undefined;
const claims = () => (cache ??= loadClaims());

const STATE: Record<ClaimRecord["source"]["state"], string> = {
  built: "Built and checked",
  building: "In development",
  planned: "Planned",
};

/** A claim from content/claims.yaml, shown with its value or text; its source's state and date on hover (WSD4). */
export function Claim({ id, show = "value" }: { id: string; show?: "value" | "text" }) {
  const c = claims().get(id);
  if (!c) throw new Error(`claim "${id}" is not in claims.yaml`);
  const words = show === "value" && c.value ? c.value : c.text;
  return (
    <span className={show === "text" ? "claim-text" : "claim"} data-claim={c.id} title={`${STATE[c.source.state]} in ATX, ${c.date}`}>
      {words}
    </span>
  );
}

/** The platform's vision: steps labelled built, in development or planned, each a claim (WSD28). */
export function Vision({ children }: { children: React.ReactNode }) {
  return <ol className="not-prose my-6 grid gap-3">{children}</ol>;
}

const BADGE: Record<ClaimRecord["source"]["state"], string> = {
  built: "bg-cyan-soft text-navy",
  building: "bg-highlight text-blue",
  planned: "bg-mist text-muted border border-line",
};

export function Step({ claim }: { claim: string }) {
  const c = claims().get(claim);
  if (!c) throw new Error(`vision step's claim "${claim}" is not in claims.yaml`);
  return (
    <li className="flex flex-col gap-2 rounded-lg border border-line bg-paper p-4 sm:flex-row sm:items-start sm:gap-4" data-claim={c.id}>
      <span className={`shrink-0 rounded-full px-3 py-0.5 text-xs font-semibold ${BADGE[c.source.state]}`}>{STATE[c.source.state]}</span>
      <span className="text-sm leading-relaxed text-slate">{c.text}</span>
    </li>
  );
}
