// The owner's Google services, configured at build from environment variables (CLAUDE.md: configuration through
// variables, not hard-coded): the deploy workflow passes them from the repository's variables. With one unset, the
// part of the site that needs it stays off and says so, and the privacy policy says only what is on (WSD10, WSD11).
// Firebase's web configuration and a GA4 measurement id are public by design: they name a project, they grant nothing.

import { site } from "./site";

export type FirebaseWeb = { apiKey: string; authDomain?: string; projectId: string; appId: string };

function firebaseConfig(): FirebaseWeb | null {
  const raw = process.env.NEXT_PUBLIC_FIREBASE_CONFIG;
  if (!raw) return null;
  const c = JSON.parse(raw) as Partial<FirebaseWeb>;
  if (!c.apiKey || !c.projectId || !c.appId) throw new Error("NEXT_PUBLIC_FIREBASE_CONFIG needs apiKey, projectId and appId");
  return c as FirebaseWeb;
}

export const services = {
  // the demo request's Formspree form id; a build variable overrides the one in lib/site.ts (tests use a stand-in)
  formspree: process.env.NEXT_PUBLIC_FORMSPREE_ID ?? site.formspree,
  firebase: firebaseConfig(),
  // the reCAPTCHA Enterprise site key App Check uses
  appCheckKey: process.env.NEXT_PUBLIC_APPCHECK_KEY ?? "",
  // the GA4 measurement id; a non-empty build variable overrides the one in lib/site.ts (the workflow passes an unset
  // repository variable as an empty string, hence || and not ??)
  ga4: process.env.NEXT_PUBLIC_GA4_ID || site.ga4,
};
