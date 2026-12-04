import type { PaymentStatus } from "../../clinic/graphql";
import type { FinancialReportAppointment } from "../types/finance";

export interface FinancialSummary {
  paid: number;
  pending: number;
  unpaid: number;
  total: number;
}

export const calculateFinancialSummary = (
  appointments: FinancialReportAppointment[],
): FinancialSummary =>
  appointments.reduce<FinancialSummary>(
    (summary, appointment) => {
      const amount = appointment.totalAmount ?? 0;
      summary.total += amount;
      if (appointment.paymentStatus === "PAID") summary.paid += amount;
      if (appointment.paymentStatus === "PENDING") summary.pending += amount;
      if (appointment.paymentStatus === "UNPAID") summary.unpaid += amount;
      return summary;
    },
    { paid: 0, pending: 0, unpaid: 0, total: 0 },
  );

export const formatMoney = (amount: number) =>
  `${new Intl.NumberFormat("mn-MN", { maximumFractionDigits: 0 }).format(amount)} ₮`;

export const formatAppointmentDateTime = (value: string) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("mn-MN", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
};

export const paymentStatusLabel = (
  status: PaymentStatus | null | undefined,
) => {
  if (status === "PAID") return "Төлсөн";
  if (status === "PENDING") return "Хүлээгдэж буй";
  if (status === "UNPAID") return "Төлөөгүй";
  return "Тодорхойгүй";
};
