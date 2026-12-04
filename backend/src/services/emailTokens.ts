import { createHash, randomBytes } from "node:crypto";
import type { IModels } from "../../connectionResolver.js";
import { sendEmail } from "./email.js";
import {
  passwordResetEmailHtml,
  verificationEmailHtml,
} from "./emailTemplates.js";

export const EMAIL_TOKEN_TTL_MS = 15 * 60 * 1000;

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

const createToken = async (
  models: IModels,
  employeeId: string,
  email: string,
  type: "VERIFY_EMAIL" | "PASSWORD_RESET",
) => {
  const token = randomBytes(32).toString("base64url");
  await models.AuthEmailTokens.deleteMany({ employeeId, type });
  await models.AuthEmailTokens.create({
    employeeId,
    email,
    type,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + EMAIL_TOKEN_TTL_MS),
  });
  return token;
};

const emailLink = (path: string, token: string) => {
  const origin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
  const url = new URL(path, origin);
  url.searchParams.set("token", token);
  return url.toString();
};

export const sendVerificationEmail = async (
  models: IModels,
  employee: { _id: { toString(): string }; email: string },
) => {
  const token = await createToken(
    models,
    employee._id.toString(),
    employee.email,
    "VERIFY_EMAIL",
  );
  try {
    await sendEmail({
      to: employee.email,
      subject: "Verify your Bodhi System email",
      html: verificationEmailHtml(emailLink("/verify-email", token)),
    });
  } catch (error) {
    await models.AuthEmailTokens.deleteOne({
      tokenHash: hashToken(token),
    });
    throw error;
  }
};

export const sendPasswordResetEmail = async (
  models: IModels,
  employee: { _id: { toString(): string }; email: string },
) => {
  const token = await createToken(
    models,
    employee._id.toString(),
    employee.email,
    "PASSWORD_RESET",
  );
  try {
    await sendEmail({
      to: employee.email,
      subject: "Reset your Bodhi System password",
      html: passwordResetEmailHtml(emailLink("/password-reset", token)),
    });
  } catch (error) {
    await models.AuthEmailTokens.deleteOne({
      tokenHash: hashToken(token),
    });
    throw error;
  }
};

export const consumeEmailToken = (
  models: IModels,
  token: string,
  type: "VERIFY_EMAIL" | "PASSWORD_RESET",
) =>
  models.AuthEmailTokens.findOneAndDelete({
    tokenHash: hashToken(token),
    type,
    expiresAt: { $gt: new Date() },
  });
