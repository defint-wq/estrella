import assert from "node:assert/strict";
import { test } from "node:test";
import { createEmailService } from "./email.js";

test("sendEmail sends the message with the configured sender", async () => {
  const sent: Array<{
    from: string;
    to: string;
    subject: string;
    html: string;
  }> = [];
  const service = createEmailService(
    {
      emails: {
        send: async (message) => {
          sent.push(message);
          return { error: null };
        },
      },
    },
    "Tanai Site <noreply@tanai-site.mn>",
  );

  await service.sendEmail({
    to: "employee@example.com",
    subject: "Verify your email",
    html: "<p>Verify</p>",
  });

  assert.deepEqual(sent, [
    {
      from: "Tanai Site <noreply@tanai-site.mn>",
      to: "employee@example.com",
      subject: "Verify your email",
      html: "<p>Verify</p>",
    },
  ]);
});

test("sendEmail logs and throws when Resend returns an error", async () => {
  const service = createEmailService(
    {
      emails: {
        send: async () => ({
          error: { message: "Invalid sender" },
        }),
      },
    },
    "Tanai Site <noreply@tanai-site.mn>",
  );
  const loggedErrors: unknown[][] = [];
  const originalError = console.error;
  console.error = (...values: unknown[]) => loggedErrors.push(values);

  try {
    await assert.rejects(
      service.sendEmail({
        to: "employee@example.com",
        subject: "Verify your email",
        html: "<p>Verify</p>",
      }),
      /Email delivery failed: Invalid sender/,
    );
    assert.equal(loggedErrors.length, 1);
  } finally {
    console.error = originalError;
  }
});
