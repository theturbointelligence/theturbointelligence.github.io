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
export const legal = {
  privacy: "/privacy.html",
  terms: "/terms.html",
  uploader: "/#uploader",
} as const;
