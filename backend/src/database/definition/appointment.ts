import { model, Schema } from "mongoose";
import { IAppointmentDocument } from "../../../@types/Appointment.js";

const appointmentServiceSchema = new Schema(
  {
    serviceId: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

export const appointmentSchema = new Schema(
  {
    // Аль өвчтөнд хамааралтайг заах холбоос (Reference)
    patientId: { type: Schema.Types.ObjectId, ref: "Patients", required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "Employees", required: true },
    startTime: { type: Date, required: true },
    endTime: {type: Date, required: true},
    doctorName: { type: String, required: true },
    status: {
      type: String,
      enum: ["SCHEDULED", "COMPLETED", "CANCELLED"],
      default: "SCHEDULED",
    },
    diagnosis: { type: String },
    diagnosisCode: { type: String, trim: true },
    diagnosisName: { type: String, trim: true },
    examinationNotes: { type: String, trim: true },
    symptoms: { type: String, trim: true },
    treatment: { type: String, trim: true },
    services: { type: [appointmentServiceSchema], default: [] },
    totalAmount: { type: Number, min: 0, default: 0 },
    paymentStatus: {
      type: String,
      enum: ["PAID", "UNPAID", "PENDING"],
      default: "PENDING",
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ doctorId: 1, startTime: 1, endTime: 1, status: 1 });
appointmentSchema.index({ doctorName: 1, startTime: 1, endTime: 1, status: 1 });

export const AppointmentModel = model<IAppointmentDocument>("Appointment", appointmentSchema);