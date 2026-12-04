import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { allowEmailSend } from "./emailRateLimit.js";

test("email sends are limited to five per IP and email in a rolling hour", () => {
  const originalNow = Date.now;
  let now = 1_000_000;
  Date.now = () => now;
  const ip = `test-${randomUUID()}`;
  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      assert.equal(
        allowEmailSend(ip, `recipient-${attempt}@example.com`),
        true,
      );
    }
    assert.equal(allowEmailSend(ip, "another@example.com"), false);

    const email = `${randomUUID()}@example.com`;
    for (let attempt = 0; attempt < 5; attempt++) {
      assert.equal(allowEmailSend(`test-${randomUUID()}`, email), true);
    }
    assert.equal(allowEmailSend(`test-${randomUUID()}`, email), false);

    now += 60 * 60 * 1000;
    assert.equal(allowEmailSend(ip, "another@example.com"), true);
  } finally {
    Date.now = originalNow;
  }
});
