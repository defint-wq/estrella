import mongoose, { type Document, type Model, type Types } from "mongoose";
import { authEmailTokenSchema } from "../definition/authEmailToken.js";

export type AuthEmailTokenType = "VERIFY_EMAIL" | "PASSWORD_RESET";

export interface IAuthEmailTokenDocument extends Document {
  tokenHash: string;
  employeeId: Types.ObjectId;
  email: string;
  type: AuthEmailTokenType;
  expiresAt: Date;
}

export const loadAuthEmailTokenModel = () =>
  mongoose.model<IAuthEmailTokenDocument, Model<IAuthEmailTokenDocument>>(
    "AuthEmailTokens",
    authEmailTokenSchema,
  );
