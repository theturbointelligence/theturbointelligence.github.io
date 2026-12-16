// The Firestore rules on the emulator (atx-website-plan.md WSD10, WSP4's acceptance). Runs only with the emulator up:
//   cd firebase && npx firebase-tools emulators:exec --only firestore "cd .. && npx vitest run firebase/tests"
// (the Firestore emulator needs Java 21 or later).
import { readFileSync } from "node:fs";
import path from "node:path";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { addDoc, collection, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, beforeAll, describe, it } from "vitest";

const host = process.env.FIRESTORE_EMULATOR_HOST;
let env: RulesTestEnvironment;

const ok = () => ({ name: "A. Engineer", organisation: "A company", email: "a@b.co", interest: "atx", message: "A pump", page: "/contact", createdAt: serverTimestamp() });

describe.skipIf(!host)("demo requests on the emulator", () => {
  beforeAll(async () => {
    const [h, p] = host!.split(":");
    env = await initializeTestEnvironment({
      projectId: "demo-tti-site",
      firestore: { rules: readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8"), host: h, port: Number(p) },
    });
  });
  afterAll(async () => env?.cleanup());

  const db = () => env.unauthenticatedContext().firestore();

  it("lets anyone create a request with the form's fields", async () => {
    await assertSucceeds(addDoc(collection(db(), "demoRequests"), ok()));
  });

  it("refuses a missing field, a field outside the form, a bad email or interest, and a made-up time", async () => {
    const { email: _e, ...noEmail } = ok();
    void _e;
    for (const bad of [noEmail, { ...ok(), admin: true }, { ...ok(), email: "nope" }, { ...ok(), interest: "gpu" }, { ...ok(), createdAt: new Date(0) }]) {
      await assertFails(addDoc(collection(db(), "demoRequests"), bad));
    }
  });

  it("refuses a read, an update and a write anywhere else", async () => {
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), "demoRequests/x"), { name: "x" }));
    await assertFails(getDoc(doc(db(), "demoRequests/x")));
    await assertFails(updateDoc(doc(db(), "demoRequests/x"), { name: "y" }));
    await assertFails(setDoc(doc(db(), "mail/x"), { to: "a@b.co" }));
  });
});
