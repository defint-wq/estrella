import { Schema } from "mongoose";

export const bankSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "clinic" },
    bankName: { type: String, required: true, trim: true },
    accountNumber: { type: String, required: true, trim: true },
    accountHolderName: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: "bankSettings" },
);
