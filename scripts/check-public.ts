// Nothing private in the public repository or the built site (docs/designs/presentations/atx-website-plan.md WSD14,
// WSD27). Runs after the build, over the repository and out/.
import path from "node:path";
import { checkPublic } from "../lib/public";
import { report } from "./report";

report("public", checkPublic(process.cwd(), path.join(process.cwd(), "out")));
