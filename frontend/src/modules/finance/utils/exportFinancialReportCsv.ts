import type { FinancialReportAppointment } from "../types/finance";
import {
  calculateFinancialSummary,
  formatAppointmentDateTime,
  paymentStatusLabel,
} from "./financeFormat";

const escapeCsvCell = (value: string) => `"${value.replaceAll('"', '""')}"`;

export const createFinancialReportCsv = (
  appointments: FinancialReportAppointment[],
) => {
  const rows = [
    ["Огноо, цаг", "Үйлчлүүлэгч", "Эмч", "Үйлчилгээ", "Төлбөрийн төлөв", "Нийт дүн"],
    ...appointments.map((appointment) => [
      formatAppointmentDateTime(appointment.startTime),
      appointment.patientName,
      appointment.doctorName,
      appointment.services.map((service) => service.name).join(", ") || "—",
      paymentStatusLabel(appointment.paymentStatus),
      String(appointment.totalAmount ?? 0),
    ]),
  ];
  const total = calculateFinancialSummary(appointments).total;
  rows.push(["", "", "", "Нийт дүн", "", String(total)]);

  return `\uFEFF${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}`;
};

export const downloadFinancialReportCsv = (
  appointments: FinancialReportAppointment[],
) => {
  const csv = createFinancialReportCsv(appointments);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sanhuugiin-tailan.csv";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
};
