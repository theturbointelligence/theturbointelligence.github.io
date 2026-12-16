"use client";

import { useState } from "react";
import { check, FIELDS, INTERESTS } from "@/firebase/functions/request.js";
import { track } from "@/lib/analytics";
import type { FirebaseWeb } from "@/lib/services";

// The demo request (atx-website-plan.md WSD10): checked here with firebase/functions/request.js, then sent to the
// company's Formspree form, which mails it to the company's address (the owner, 2026-12-15); the Firebase route stays
// for a build that has a Firebase project and no Formspree form. With neither, the form says it isn't connected and
// sends nothing.

type State = "idle" | "invalid" | "sending" | "sent" | "failed" | "offline";
type Key = keyof typeof FIELDS;

const LABEL: Record<string, string> = { atx: "ATX", optipro: "OptiPro", ffs: "FFS", other: "Something else" };

async function send(config: FirebaseWeb, appCheckKey: string, data: Record<string, string>) {
  const { initializeApp, getApps } = await import("firebase/app");
  const { addDoc, collection, getFirestore, serverTimestamp } = await import("firebase/firestore");
  const app = getApps()[0] ?? initializeApp(config);
  if (appCheckKey) {
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import("firebase/app-check");
    try {
      initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(appCheckKey), isTokenAutoRefreshEnabled: false });
    } catch {
      // already initialised by an earlier send on this page
    }
  }
  await addDoc(collection(getFirestore(app), "demoRequests"), { ...data, createdAt: serverTimestamp() });
}

// Formspree's AJAX answer is JSON: { ok: true } or { errors: [{ field, message }] }. The reply goes to the visitor's
// address (_replyto); _gotcha is its honeypot, left empty by people and filled by bots.
async function formspree(id: string, data: Record<string, string>, gotcha: string) {
  const r = await fetch(`https://formspree.io/f/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, _replyto: data.email, _subject: `Demo request: ${data.name} (${data.organisation})`, _gotcha: gotcha }),
  });
  if (!r.ok) {
    const body = (await r.json().catch(() => ({}))) as { errors?: { message?: string }[] };
    throw new Error(body.errors?.map((e) => e.message).join("; ") || `HTTP ${r.status}`);
  }
}

export function ContactForm({ formspreeId, config, appCheckKey, channel }: {
  formspreeId: string;
  config: FirebaseWeb | null;
  appCheckKey: string;
  channel: string;
}) {
  const [state, setState] = useState<State>(formspreeId || config ? "idle" : "offline");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data: Record<string, string> = {};
    for (const k of Object.keys(FIELDS) as Key[]) {
      const v = String(form.get(k) ?? "").trim();
      if (v) data[k] = v;
    }
    data.page = location.pathname + location.search;
    const found = check(data);
    setErrors(found);
    if (Object.keys(found).length) return setState("invalid");
    if (!formspreeId && !config) return setState("offline");
    setState("sending");
    try {
      if (formspreeId) await formspree(formspreeId, data, String(form.get("_gotcha") ?? ""));
      else await send(config!, appCheckKey, data);
      track("demo_request", { interest: data.interest });
      setState("sent");
    } catch {
      setState("failed");
    }
  }

  if (state === "sent") {
    return (
      <p className="rounded-lg border border-line bg-cyan-soft p-6 text-navy" role="status" data-form-state="sent">
        Thank you. Your request has reached us, and we will reply to the address you gave.
      </p>
    );
  }

  const field = (k: Key, input: React.ReactNode) => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-slate">
        {FIELDS[k].label}
        {!FIELDS[k].required && <span className="font-normal text-muted"> (optional)</span>}
      </span>
      {input}
      {errors[k] && <span className="text-channel-red" id={`${k}-error`} data-error={k}>{errors[k]}</span>}
    </label>
  );
  const box = "rounded-md border border-line px-3 py-2 text-slate";
  const aria = (k: Key) => ({ name: k, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined });

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid max-w-2xl gap-5"
      data-form-state={state}
      data-form-route={formspreeId ? "formspree" : config ? "firebase" : "none"}
      data-contact-form
    >
      <div className="grid gap-5 md:grid-cols-2">
        {field("name", <input {...aria("name")} autoComplete="name" maxLength={FIELDS.name.max} className={box} />)}
        {field("organisation", <input {...aria("organisation")} autoComplete="organization" maxLength={FIELDS.organisation.max} className={box} />)}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {field("email", <input {...aria("email")} type="email" autoComplete="email" maxLength={FIELDS.email.max} className={box} />)}
        {field(
          "interest",
          <select {...aria("interest")} defaultValue="" className={box}>
            <option value="" disabled>Choose one</option>
            {INTERESTS.map((i) => <option key={i} value={i}>{LABEL[i]}</option>)}
          </select>,
        )}
      </div>
      {field("message", <textarea {...aria("message")} rows={5} maxLength={FIELDS.message.max} className={box} />)}
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn bg-cyan text-navy" disabled={state === "sending"}>
          {state === "sending" ? "Sending..." : "Request a demo"}
        </button>
        {state === "invalid" && <p className="text-sm text-channel-red" role="alert">Please check the fields marked above.</p>}
        {state === "failed" && (
          <p className="text-sm text-channel-red" role="alert">
            The request could not be sent: the form&apos;s service did not take it. Please try again, or reach us through{" "}
            <a href={channel} className="underline">the channel</a>.
          </p>
        )}
        {state === "offline" && (
          <p className="text-sm text-muted" role="status">
            The form is not connected yet. Until it is, reach us through <a href={channel} className="underline">the channel</a>.
          </p>
        )}
      </div>
      <p className="text-xs text-muted">
        We use what you send only to reply to this request. <a href="/privacy.html#website" className="underline">Privacy policy</a>
      </p>
    </form>
  );
}
