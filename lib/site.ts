// The names the site uses, in one place (docs/designs/presentations/atx-website-plan.md WSD29): the company, its
// platform, its partner and its channel. Pages take them from here so they read the same everywhere.

export const site = {
  company: "The Turbo Intelligence",
  platform: "ATX",
  platformLine: "the AI-native turbo design digital platform",
  platformDescriptor: "AI Turbo Engineering Platform",
  partner: "TurboTides",
  url: "https://theturbointelligence.github.io",
  channel: {
    name: "The Turbo Intelligence on YouTube",
    url: "https://www.youtube.com/@TheTurboIntelligence",
    subscribe: "https://www.youtube.com/@TheTurboIntelligence?sub_confirmation=1",
    id: "UCEvi0Rl51GkbqRN_WAE6hEg",
  },
  uploader: "The Turbo Intelligence Uploader",
  // The demo request's Formspree form (the owner, 2026-12-15, in place of WSD10's Firebase): Formspree mails each
  // request to the company's address, which is set in Formspree's dashboard and never in this repository. The id is
  // public by design: it is in every page that has the form.
  formspree: "mbgykreo",
  // The site's GA4 web stream (the owner, 2026-12-16), loaded only after the visitor consents (WSD11). A measurement
  // id is public by design: it is in every page that loads GA4.
  ga4: "G-6D933THBPL",
  // The company's introduction and mission, written once so About, Home, the footer and the Organization data read
  // the same (WSD28).
  intro:
    "The Turbo Intelligence delivers ATX, the AI-native turbo design digital platform, in collaboration with TurboTides, and publishes its engineering cases on YouTube.",
  mission: "To deliver an AI-native turbo design digital platform: from understanding a turbomachine to an optimal version of it.",
} as const;

export type NavItem = { href: string; label: string };

// Platform comes first: the site is organised around the platform (WSD30). Home is the brand; Contact is the
// Request a Demo button (WSD16).
export const nav: NavItem[] = [
  { href: "/platform", label: "Platform" },
  { href: "/products", label: "Products" },
  { href: "/solutions", label: "Solutions" },
  { href: "/insights", label: "Insights" },
  { href: "/about", label: "About" },
];

export const demo: NavItem = { href: "/contact", label: "Request a Demo" };

// The uploader's legal pages keep their published file names: Google's OAuth Branding page points to them (WSD17).
// The uploader's description has a page of its own, off Home (the owner, 2026-12-15): the Branding page's
// application home page is re-pointed to it before launch.
export const legal = {
  privacy: "/privacy.html",
  terms: "/terms.html",
  uploader: "/uploader",
} as const;
