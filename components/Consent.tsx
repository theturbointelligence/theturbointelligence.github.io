"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";

// Google Analytics 4 only after consent (atx-website-plan.md WSD11), with Consent Mode v2: nothing of Google's loads
// until the visitor accepts; declining keeps it so. The choice is kept in the browser and changed from the footer's
// "Cookie settings". With no GA4 id at build, there is no banner and no setting.

const KEY = "tti-consent";
export const OPEN_CONSENT = "tti-open-consent";

function load(id: string) {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer!.push(arguments); // gtag reads its arguments object, not an array
  };
  window.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  window.gtag("consent", "update", { analytics_storage: "granted" });
  window.gtag("js", new Date());
  window.gtag("config", id, { anonymize_ip: true });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

const CHANGED = "tti-consent-changed";
const subscribe = (cb: () => void) => {
  window.addEventListener(CHANGED, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CHANGED, cb);
    window.removeEventListener("storage", cb);
  };
};

export function Consent({ id }: { id: string }) {
  // "" until the visitor chooses; "server" while the page is built, so the banner is never in the HTML itself
  const choice = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) ?? "", () => "server");
  const [reopened, setReopened] = useState(false);
  const open = reopened || choice === "";

  useEffect(() => {
    if (choice === "granted") load(id);
  }, [choice, id]);

  useEffect(() => {
    const reopen = () => setReopened(true);
    // a click on any link to YouTube is the third event
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (a && /(^|\.)youtube\.com$/.test(new URL(a.href, location.href).hostname)) track("youtube_click", { link_url: a.href });
    };
    window.addEventListener(OPEN_CONSENT, reopen);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener(OPEN_CONSENT, reopen);
      document.removeEventListener("click", click, true);
    };
  }, [id]);

  if (!open) return null;
  const choose = (granted: boolean) => {
    localStorage.setItem(KEY, granted ? "granted" : "denied");
    if (!granted && window.gtag) window.gtag("consent", "update", { analytics_storage: "denied" });
    setReopened(false);
    window.dispatchEvent(new Event(CHANGED));
  };
  return (
    <div role="dialog" aria-label="Cookies" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper shadow-lg" data-consent>
      <div className="wrap flex flex-col gap-3 py-4 text-sm md:flex-row md:items-center md:justify-between">
        <p className="max-w-3xl text-slate">
          With your consent we use Google Analytics to count visits and demo requests. Nothing is measured until you
          accept. <a href="/privacy.html#website" className="text-cyan-ink underline">Privacy policy</a>
        </p>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost border border-line text-navy" onClick={() => choose(false)} data-consent-decline>
            Decline
          </button>
          <button type="button" className="btn bg-navy text-paper" onClick={() => choose(true)} data-consent-accept>
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConsentSettings() {
  return (
    <button type="button" className="text-left hover:text-paper" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT))} data-consent-settings>
      Cookie settings
    </button>
  );
}
