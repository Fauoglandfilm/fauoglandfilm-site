import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

for (const key of [
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
  "RESEND_API_KEY",
]) delete process.env[key];

const localRequire = createRequire(resolve(process.cwd(), "package.json"));
const { POST } = localRequire("./.next/server/app/api/contact/route.js").routeModule.userland;
const calls = [];
const logs = [];
let notificationOutcome = "accepted";
let receiptOutcome = "accepted";
const rejectedDetails = "Synthetic private provider detail: test@example.invalid";

globalThis.fetch = async (input, init) => {
  assert.equal(String(input), "https://api.resend.com/emails");
  assert.equal(init.redirect, "error");
  assert.equal(new Headers(init.headers).get("authorization"), "Bearer synthetic-only");
  const outgoing = JSON.parse(init.body);
  const receipt = outgoing.to[0] === "test@example.invalid";
  calls.push(new Headers(init.headers).get("idempotency-key"));
  if ((receipt ? receiptOutcome : notificationOutcome) === "rejected") {
    return Response.json({ message: rejectedDetails }, { status: 422 });
  }
  return Response.json({ id: receipt ? "fake-receipt" : "fake-notification" });
};
console.warn = (...args) => logs.push(args);
console.error = (...args) => logs.push(args);

const submissionId = "13e5819c-957b-4cf3-94ba-2f453236827a";
const notificationKey = `contact-notification/${submissionId}`;
const receiptKey = `contact-confirmation/${submissionId}`;
const payload = { name: "Local QA", company: "", email: "test@example.invalid", message: "Syntetisk prosjektbeskrivelse" };

async function request(body = payload, language = "nb") {
  calls.length = 0;
  const response = await POST(new Request("http://localhost/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept-Language": language, "Idempotency-Key": submissionId },
    body: JSON.stringify(body),
  }));
  assert.equal(response.headers.get("cache-control"), "no-store");
  return [response.status, await response.json()];
}

let [status, result] = await request();
assert.deepEqual([status, result.ok, result.code, calls.length], [503, false, "unavailable", 0]);
assert.match(result.message, /utilgjengelig/);
process.env.RESEND_API_KEY = "synthetic-only";
process.env.CONTACT_TO_EMAIL = "team@example.invalid";

[status, result] = await request({});
assert.deepEqual([status, result.ok, result.code, calls.length], [400, false, "invalid", 0]);

notificationOutcome = "rejected";
[status, result] = await request(payload, "en");
assert.deepEqual([status, result.ok, result.code, calls], [502, false, "unconfirmed", [notificationKey]]);
assert.match(result.message, /could not confirm/);

notificationOutcome = "accepted";
receiptOutcome = "rejected";
[status, result] = await request();
assert.deepEqual([status, result, calls], [200, { ok: true, confirmation: "unconfirmed" }, [notificationKey, receiptKey]]);

receiptOutcome = "accepted";
[status, result] = await request();
assert.deepEqual([status, result, calls], [200, { ok: true, confirmation: "queued" }, [notificationKey, receiptKey]]);
assert.doesNotMatch(JSON.stringify(logs), /example\.invalid|Synthetic private provider detail|prosjektbeskrivelse/);
console.log("5 built-contact cases passed: missing config, invalid payload, notification failure, receipt failure and both accepted. Retry keys and redacted logs verified.");
