import { media } from "./Figure";
import { MachineViewerClient } from "./MachineViewerClient";

/** The 3D machine (WSD20): its model and still come from content/media.yaml, so both are listed and cleared (WSD7). */
export function MachineViewer({ model, still, label }: { model: string; still: string; label: string }) {
  const m = media().get(model);
  const s = media().get(still);
  if (!m || !s) throw new Error(`MachineViewer: "${!m ? model : still}" is not in media.yaml`);
  if (!m.cleared || !s.cleared) throw new Error(`MachineViewer: "${!m.cleared ? model : still}" is not cleared`);
  return <MachineViewerClient model={`/${m.file}`} still={`/${s.file}`} alt={s.alt} label={label} />;
}
