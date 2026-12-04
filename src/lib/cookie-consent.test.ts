import assert from "node:assert/strict";
import test from "node:test";

import {
  createCookieConsentRecord,
  DEFAULT_COOKIE_PREFERENCES,
  parseCookieConsent,
  readCookieValue,
  serializeCookieConsent,
  shouldReloadForConsentChange,
} from "@/lib/cookie-consent";

test("cookie consent round-trips through serialization", () => {
  const consent = createCookieConsentRecord({
    analytics: true,
    externalMedia: true,
    marketing: false,
  });

  const parsed = parseCookieConsent(serializeCookieConsent(consent));

  assert.deepEqual(parsed, consent);
});

test("invalid cookie consent payload returns null", () => {
  assert.equal(parseCookieConsent("not-json"), null);
  assert.equal(
    parseCookieConsent(
      encodeURIComponent(
        JSON.stringify({
          analytics: "yes",
          externalMedia: false,
          marketing: false,
          consentedAt: new Date().toISOString(),
          version: "1",
        }),
      ),
    ),
    null,
  );
});

test("readCookieValue extracts the requested cookie", () => {
  const cookieValue = readCookieValue(
    "fau_cookie_consent",
    "foo=bar; fau_cookie_consent=abc123; theme=dark",
  );

  assert.equal(cookieValue, "abc123");
});

test("enabling only external media keeps the current player open", () => {
  const previous = DEFAULT_COOKIE_PREFERENCES;
  const mediaOnly = { ...previous, externalMedia: true };
  assert.equal(shouldReloadForConsentChange(null, mediaOnly), false);
  assert.equal(shouldReloadForConsentChange(previous, previous), false);
  assert.equal(shouldReloadForConsentChange(previous, mediaOnly), false);
});

test("external media revocation and tracking changes still reload", () => {
  const previous = DEFAULT_COOKIE_PREFERENCES;
  assert.equal(shouldReloadForConsentChange({ ...previous, externalMedia: true }, previous), true);
  assert.equal(shouldReloadForConsentChange(previous, { ...previous, analytics: true }), true);
  assert.equal(shouldReloadForConsentChange(previous, { ...previous, marketing: true }), true);
});
