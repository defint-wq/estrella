import type { PaymentStatus } from "../../clinic/graphql";
import type { AppointmentServiceLine } from "../../patient/types/patient";

export type FinancialPaymentFilter = "ALL" | PaymentStatus;

export interface FinancialReportFilters {
  startDate: string;
  endDate: string;
  paymentStatus: FinancialPaymentFilter;
  search: string;
}

export interface FinancialReportAppointment {
  _id: string;
  startTime: string;
  endTime: string;
  patientName: string;
  doctorName: string;
  services: AppointmentServiceLine[];
  totalAmount: number;
  paymentStatus?: PaymentStatus | null;
}

export interface FinancialReportQuery {
  financialReport: FinancialReportAppointment[];
}

export interface FinancialReportQueryVariables {
  startDate?: string | null;
  endDate?: string | null;
  paymentStatus?: PaymentStatus | null;
  search?: string | null;
}
