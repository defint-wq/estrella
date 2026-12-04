import { Router, type Request } from "express";
import bcrypt from "bcryptjs";
import { getModels } from "../../connectionResolver.js";
import { allowEmailSend } from "../services/emailRateLimit.js";
import {
  consumeEmailToken,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "../services/emailTokens.js";
import {
  clearSessionCookie,
  createSession,
  requireAuthentication,
  revokeSession,
  toAuthUser,
  type AuthenticatedRequest,
} from "./session.js";

export const authRouter = Router();

authRouter.use((_request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  next();
});

authRouter.post("/login", async (request, response) => {
  const { username, password } = request.body ?? {};
  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username.trim() ||
    !password
  ) {
    response.status(400).json({ error: "Username and password are required." });
    return;
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    response.status(401).json({ error: "Invalid username or password." });
    return;
  }

  const employees = getModels().Employees;
  const loginIdentifier = username.trim().toLowerCase();
  const employeeByUsername = await employees
    .findOne({ username: loginIdentifier })
    .select("+password");
  const employeeByPhone = employeeByUsername
    ? null
    : await employees.findOne({ phone: loginIdentifier }).select("+password");
  const employeeByEmail =
    employeeByUsername || employeeByPhone
      ? null
      : await employees.findOne({ email: loginIdentifier }).select("+password");
  const employee = employeeByUsername ?? employeeByPhone ?? employeeByEmail;
  if (!employee || !(await bcrypt.compare(password, employee.password))) {
    response.status(401).json({ error: "Invalid username or password." });
    return;
  }
  await createSession(employee._id.toString(), response);
  response.json({ user: toAuthUser(employee) });
});

const genericEmailResponse = {
  message: "If an eligible account exists, an email will be sent shortly.",
};
const normalizeEmail = (email: unknown) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";
const requestIp = (request: Request) =>
  request.ip ?? request.socket.remoteAddress ?? "unknown";
const isValidEmail = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

authRouter.post("/verification/resend", async (request, response) => {
  const email = normalizeEmail(request.body?.email);
  if (!allowEmailSend(requestIp(request), email)) {
    response.status(429).json({ error: "Please try again later." });
    return;
  }
  if (isValidEmail(email)) {
    const employee = await getModels().Employees.findOne({
      email,
      emailVerified: false,
    });
    if (employee?.email) {
      try {
        await sendVerificationEmail(getModels(), {
          _id: employee._id,
          email: employee.email,
        });
      } catch (error) {
        console.error("Could not send verification email:", error);
      }
    }
  }
  response.status(202).json(genericEmailResponse);
});

authRouter.post("/verify-email", async (request, response) => {
  const token = request.body?.token;
  if (typeof token !== "string" || token.length > 200) {
    response.status(400).json({ error: "This verification link is invalid or expired." });
    return;
  }
  const tokenRecord = await consumeEmailToken(
    getModels(),
    token,
    "VERIFY_EMAIL",
  );
  if (!tokenRecord) {
    response.status(400).json({ error: "This verification link is invalid or expired." });
    return;
  }
  const employee = await getModels().Employees.findOneAndUpdate(
    { _id: tokenRecord.employeeId, email: tokenRecord.email },
    { $set: { emailVerified: true } },
    { new: true },
  );
  if (!employee) {
    response.status(400).json({ error: "This verification link is invalid or expired." });
    return;
  }
  response.json({ message: "Email verified. You can now sign in." });
});

authRouter.post("/password-reset/request", async (request, response) => {
  const email = normalizeEmail(request.body?.email);
  if (!allowEmailSend(requestIp(request), email)) {
    response.status(429).json({ error: "Please try again later." });
    return;
  }
  if (isValidEmail(email)) {
    const employee = await getModels().Employees.findOne({ email });
    if (employee?.email) {
      try {
        await sendPasswordResetEmail(getModels(), {
          _id: employee._id,
          email: employee.email,
        });
      } catch (error) {
        console.error("Could not send password reset email:", error);
      }
    }
  }
  response.status(202).json(genericEmailResponse);
});

authRouter.post("/password-reset", async (request, response) => {
  const { token, password } = request.body ?? {};
  if (
    typeof token !== "string" ||
    token.length > 200 ||
    typeof password !== "string" ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    response.status(400).json({
      error: "The reset link or new password is invalid.",
    });
    return;
  }
  const tokenRecord = await consumeEmailToken(
    getModels(),
    token,
    "PASSWORD_RESET",
  );
  if (!tokenRecord) {
    response.status(400).json({ error: "The reset link is invalid or expired." });
    return;
  }
  const employee = await getModels()
    .Employees.findById(tokenRecord.employeeId)
    .select("+password");
  if (!employee || employee.email !== tokenRecord.email) {
    response.status(400).json({ error: "The reset link is invalid or expired." });
    return;
  }
  employee.password = password;
  await employee.save();
  await getModels().AuthSessions.deleteMany({ employeeId: employee._id });
  response.json({ message: "Password updated. You can now sign in." });
});

authRouter.get(
  "/me",
  requireAuthentication,
  (request: AuthenticatedRequest, response) => {
    response.json({ user: request.authUser });
  },
);

authRouter.post("/logout", async (request, response) => {
  await revokeSession(request);
  clearSessionCookie(response);
  response.status(204).end();
});
