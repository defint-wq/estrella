import { Schema } from "mongoose";

export const authEmailTokenSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "Employees",
      required: true,
    },
    email: { type: String, required: true, lowercase: true, trim: true },
    type: {
      type: String,
      enum: ["VERIFY_EMAIL", "PASSWORD_RESET"],
      required: true,
    },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);
