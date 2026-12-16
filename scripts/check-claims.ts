// Every figure on the site is a claim with a built source (docs/designs/presentations/atx-website-plan.md WSD4).
import { checkClaims } from "../lib/claims";
import { report } from "./report";

report("claims", checkClaims());
