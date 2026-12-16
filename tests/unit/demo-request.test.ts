import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { check, FIELDS, INTERESTS } from "@/firebase/functions/request.js";

// The demo request's one definition (atx-website-plan.md WSD10): the form and the function check with it, and the
// Firestore rules must say the same.

const ok = { name: "A. Engineer", organisation: "A company", email: "a@b.co", interest: "atx", message: "A pump", page: "/contact" };

describe("a demo request's checks", () => {
  it("passes a complete request, the optional fields left out or not", () => {
    expect(check(ok)).toEqual({});
    const { message: _m, page: _p, ...least } = ok;
    void _m;
    void _p;
    expect(check(least)).toEqual({});
  });

  it("names each missing or bad field at the visitor's level", () => {
    expect(check({ ...ok, name: "", email: undefined })).toEqual({ name: "Your name is required", email: "Work email is required" });
    expect(check({ ...ok, email: "nope" })).toEqual({ email: "Work email is not an email address" });
    expect(check({ ...ok, interest: "gpu" })).toEqual({ interest: "Interested in is not one of the choices" });
    expect(check({ ...ok, message: "x".repeat(4001) }).message).toMatch(/longer than 4000/);
    expect(check({ ...ok, admin: "yes" })).toEqual({ admin: "admin is not a field of the form" });
  });

  it("matches the Firestore rules: the same fields, required ones, limits and choices", () => {
    const rules = readFileSync(path.join(process.cwd(), "firebase", "firestore.rules"), "utf8");
    const list = (re: RegExp) => JSON.parse(rules.match(re)![1].replace(/'/g, '"'));
    expect(list(/hasOnly\((\[[^\]]*\])\)/).sort()).toEqual([...Object.keys(FIELDS), "createdAt"].sort());
    const required = Object.entries(FIELDS).filter(([, f]) => f.required).map(([k]) => k);
    expect(list(/hasAll\((\[[^\]]*\])\)/).sort()).toEqual([...required, "createdAt"].sort());
    expect(list(/interest in (\[[^\]]*\])/)).toEqual(INTERESTS);
    for (const [k, f] of Object.entries(FIELDS).filter(([k]) => k !== "interest")) { // interest: bounded by its choices
      const m = rules.match(new RegExp(`(?:text|optional)\\('${k}', (?:\\d+, )?(\\d+)\\)`));
      expect(m, `the rules' limit for ${k}`).not.toBeNull();
      expect(Number(m![1]), k).toBe(f.max);
    }
  });
});
