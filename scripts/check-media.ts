// Every picture and model is listed and cleared (docs/designs/presentations/atx-website-plan.md WSD7).
import { checkMedia } from "../lib/media";
import { report } from "./report";

report("media", checkMedia());
