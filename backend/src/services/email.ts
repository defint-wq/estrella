import { Resend } from "resend";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
}

type ResendClient = {
  emails: {
    send: (message: { from: string } & EmailMessage) => Promise<{
      error: { message: string } | null;
    }>;
  };
};

export const createEmailService = (client: ResendClient, from: string) => ({
  sendEmail: async ({ to, subject, html }: EmailMessage) => {
    let result: Awaited<ReturnType<ResendClient["emails"]["send"]>>;
    try {
      result = await client.emails.send({ from, to, subject, html });
    } catch (error) {
      console.error("Resend email delivery failed:", error);
      throw new Error(
        `Email delivery failed: ${error instanceof Error ? error.message : "Unknown Resend error."}`,
        { cause: error },
      );
    }
    const { error } = result;
    if (error) {
      console.error("Resend email delivery failed:", error);
      throw new Error(`Email delivery failed: ${error.message}`);
    }
  },
});

export const sendEmail = async (message: EmailMessage) => {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey) throw new Error("RESEND_API_KEY is not configured.");
  if (!from) throw new Error("EMAIL_FROM is not configured.");

  const service = createEmailService(new Resend(apiKey), from);
  await service.sendEmail(message);
};
