// On each new demo request, check it again and mail the owner a notice (atx-website-plan.md WSD10). The mail goes
// through the "Trigger Email from Firestore" extension: this writes a document to its `mail` collection and the
// extension sends it with the SMTP account the owner gives it, so no mail credential is in this code. The owner's
// address is the NOTIFY_TO parameter, set at deploy; it is never in the repository (the site shows no address).
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { defineString } from "firebase-functions/params";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { check, FIELDS } from "./request.js";

initializeApp();
const NOTIFY_TO = defineString("NOTIFY_TO", { description: "The address demo requests are mailed to" });

export const notifyDemoRequest = onDocumentCreated("demoRequests/{id}", async (event) => {
  const data = event.data?.data();
  if (!data) return;
  const db = getFirestore();
  const errors = check(data);
  if (Object.keys(errors).length) {
    // the rules let it through, so the form and the rules have drifted: keep it, mark it, and say so in the mail
    await event.data.ref.update({ status: "rejected", errors });
  }
  const lines = Object.entries(FIELDS).map(([k, f]) => `${f.label}: ${data[k] ?? ""}`);
  await db.collection("mail").add({
    to: NOTIFY_TO.value(),
    replyTo: data.email,
    message: {
      subject: `Demo request: ${data.name} (${data.organisation})${Object.keys(errors).length ? " - check it" : ""}`,
      text: [...lines, "", Object.keys(errors).length ? `Failed checks: ${JSON.stringify(errors)}` : "", `Request ${event.params.id}`].join("\n"),
    },
  });
});
