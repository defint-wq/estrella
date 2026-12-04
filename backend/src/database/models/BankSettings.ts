import mongoose, { type Model } from "mongoose";
import type { IBankSettingsDocument } from "../../../@types/BankSettings.js";
import { bankSettingsSchema } from "../definition/bankSettings.js";

export const loadBankSettingsModel = () =>
  mongoose.model<IBankSettingsDocument, Model<IBankSettingsDocument>>(
    "BankSettings",
    bankSettingsSchema,
    "bankSettings",
  );
