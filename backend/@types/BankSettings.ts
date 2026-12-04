import type { Document, Types } from "mongoose";

export interface IBankSettings {
  key: string;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
}

export interface IBankSettingsDocument extends IBankSettings, Document {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
