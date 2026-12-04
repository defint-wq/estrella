import { Document, Types } from "mongoose";

// Уулзалтын төлвийн төрлүүд
export type AppointmentStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";
export type PaymentStatus = "PAID" | "UNPAID" | "PENDING";

export interface IAppointmentService {
  serviceId: Types.ObjectId | string;
  name: string;
  price: number;
}

// 1. Бааз руу шинээр илгээх өгөгдлийн бүтэц
export interface IAppointment {
  patientId: Types.ObjectId | string;
  doctorId: Types.ObjectId | string;
  startTime: Date;
  endTime: Date;
  doctorName: string;
  status?: AppointmentStatus;
  diagnosis?: string;
  diagnosisCode?: string;
  diagnosisName?: string;
  examinationNotes?: string;
  symptoms?: string;
  treatment?: string;
  services?: IAppointmentService[];
  totalAmount?: number;
  paymentStatus?: PaymentStatus;
}

// 2. Баазаас буцаж ирэх Mongoose Document-ийн бүтэц (_id болон цаг хугацаатай)
export interface IAppointmentDocument extends IAppointment, Document {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}