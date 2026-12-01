import assert from "node:assert/strict";
import test from "node:test";
import { ownedBy } from "../lib/case-access.ts";
import { safeNextPath } from "../lib/auth-navigation.ts";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth } from "firebase/auth";

test("Firebase app and auth SDKs share a compatible app instance", async () => {
  const app = initializeApp({ apiKey: "test-key", projectId: "demo-test", appId: "test-app" }, "sdk-test");
  try {
    assert.equal(getAuth(app).app, app);
  } finally {
    await deleteApp(app);
  }
});

const realCase = { complete: true, sample: false, ownerId: "user-a", intake: { email: "contact@example.com" } };

test("Firebase owner retains access with a different contact email", () => {
  assert.equal(ownedBy(realCase, "google@example.com", "user-a"), true);
  assert.equal(ownedBy(realCase, "contact@example.com", "user-b"), false);
});

test("legacy cases require matching normalized verified email", () => {
  const legacy = { ...realCase, ownerId: undefined };
  assert.equal(ownedBy(legacy, " CONTACT@example.com ", "user-a"), true);
  assert.equal(ownedBy(legacy, "other@example.com", "user-b"), false);
});

test("demo identity cannot open real or account-owned sample cases", () => {
  assert.equal(ownedBy(realCase, "contact@example.com", "demo"), false);
  assert.equal(ownedBy({ ...realCase, ownerId: undefined }, "contact@example.com", "demo"), false);
  assert.equal(ownedBy({ ...realCase, sample: true }, "contact@example.com", "demo"), false);
  assert.equal(ownedBy({ ...realCase, sample: true, ownerId: undefined }, "omar@example.com", "demo"), true);
});

test("incomplete requests do not appear as owned finished cases", () => {
  assert.equal(ownedBy({ ...realCase, complete: false }, "contact@example.com", "user-a"), false);
});

test("post-login navigation preserves internal paths and queries", () => {
  assert.equal(safeNextPath("/start?step=5#request"), "/start?step=5#request");
  assert.equal(safeNextPath("/case/records"), "/case/records");
});

test("post-login navigation rejects external URLs, control characters and login loops", () => {
  for (const next of [null, "https://evil.example", "//evil.example", "/\\evil.example", "/\n/evil.example", "javascript:alert(1)", "/login", "/start/../login?next=/login"]) {
    assert.equal(safeNextPath(next), "/account");
  }
});
