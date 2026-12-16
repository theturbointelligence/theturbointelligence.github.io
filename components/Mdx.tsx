import { compileMDX } from "next-mdx-remote/rsc";
import { Claim, Step, Vision } from "./Claim";
import { Figure } from "./Figure";
import { MachineViewer } from "./MachineViewer";
import { Still } from "./Still";
import { Video } from "./Video";

const components = { Claim, Vision, Step, Figure, MachineViewer, Video, Still };

/** Renders a content file's MDX body at build, with the site's content components. */
export async function Mdx({ source }: { source: string }) {
  const { content } = await compileMDX({ source, components });
  return <div className="prose-site">{content}</div>;
}
