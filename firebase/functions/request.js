// A demo request's fields and their checks, in one place (atx-website-plan.md WSD10): the Contact form checks with
// them before sending, the notifying function checks again on arrival, and firestore.rules repeats them as rules
// (tests/unit/demo-request.test.ts keeps the three in step). Plain JavaScript with no imports, so the function
// deploys it as it is.

export const INTERESTS = ["atx", "optipro", "ffs", "other"];

export const FIELDS = {
  name: { label: "Your name", required: true, max: 120 },
  organisation: { label: "Organisation", required: true, max: 160 },
  email: { label: "Work email", required: true, max: 200 },
  interest: { label: "Interested in", required: true, max: 20 },
  message: { label: "Your machine and what you want from it", required: false, max: 4000 },
  page: { label: "The page the request came from", required: false, max: 200 },
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** @param {Record<string, unknown>} data @returns {Record<string, string>} each failing field and why, at the
 * engineer's level ("Work email is required") */
export function check(data) {
  const errors = {};
  for (const [key, f] of Object.entries(FIELDS)) {
    const v = data[key];
    if (v === undefined || v === null || v === "") {
      if (f.required) errors[key] = `${f.label} is required`;
      continue;
    }
    if (typeof v !== "string") errors[key] = `${f.label} must be text`;
    else if (v.trim().length === 0 && f.required) errors[key] = `${f.label} is required`;
    else if (v.length > f.max) errors[key] = `${f.label} is longer than ${f.max} characters`;
  }
  if (!errors.email && typeof data.email === "string" && !EMAIL.test(data.email)) errors.email = "Work email is not an email address";
  if (!errors.interest && typeof data.interest === "string" && !INTERESTS.includes(data.interest)) errors.interest = "Interested in is not one of the choices";
  for (const key of Object.keys(data)) if (!(key in FIELDS) && key !== "createdAt") errors[key] = `${key} is not a field of the form`;
  return errors;
}
