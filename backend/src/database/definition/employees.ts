import { Schema } from "mongoose";
import bcrypt from "bcryptjs";

export const employeeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    firstName: { type: String, trim: true, default: "" },
    lastName: { type: String, trim: true, default: "" },
    age: { type: Number, required: true },
    gender: { type: String, enum: ["MALE", "FEMALE"], required: true },
    dateOfBirth: { type: Date },
    avatar: { type: String, trim: true },
    phone: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: false,
      trim: true,
      lowercase: true,
      index: {
        unique: true,
        partialFilterExpression: { email: { $type: "string" } },
      },
    },
    emailVerified: { type: Boolean, required: true, default: true },
    registerNumber: { type: String, required: true, unique: true, trim: true },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["ADMIN", "RECEPTION", "DOCTOR"],
      required: true,
    },
    scheduleRevision: { type: Number, default: 0, select: false },
  },
  { timestamps: true },
);

employeeSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});
