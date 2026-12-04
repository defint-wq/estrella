import type { FinancialReportAppointment } from "../types/finance";
import {
  calculateFinancialSummary,
  formatAppointmentDateTime,
  formatMoney,
  paymentStatusLabel,
} from "../utils/financeFormat";

const paymentStatusClass = (status: string | null | undefined) => {
  if (status === "PAID") return "bg-emerald-50 text-emerald-700";
  if (status === "PENDING") return "bg-amber-50 text-amber-700";
  if (status === "UNPAID") return "bg-rose-50 text-rose-700";
  return "bg-stone-100 text-stone-600";
};

interface FinancialReportTableProps {
  appointments: FinancialReportAppointment[];
  loading: boolean;
}

export const FinancialReportTable = ({
  appointments,
  loading,
}: FinancialReportTableProps) => {
  const total = calculateFinancialSummary(appointments).total;

  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] border-collapse text-left text-sm">
          <thead className="bg-stone-50 text-xs font-semibold text-stone-600">
            <tr>
              <th className="px-4 py-3">Огноо, цаг</th>
              <th className="px-4 py-3">Үйлчлүүлэгч</th>
              <th className="px-4 py-3">Эмч</th>
              <th className="px-4 py-3">Үйлчилгээ</th>
              <th className="px-4 py-3">Төлбөрийн төлөв</th>
              <th className="px-4 py-3 text-right">Нийт дүн</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {appointments.map((appointment) => (
              <tr key={appointment._id} className="align-top text-stone-700">
                <td className="whitespace-nowrap px-4 py-3">
                  {formatAppointmentDateTime(appointment.startTime)}
                </td>
                <td className="px-4 py-3 font-medium text-stone-900">
                  {appointment.patientName}
                </td>
                <td className="px-4 py-3">{appointment.doctorName}</td>
                <td className="px-4 py-3">
                  {appointment.services.map((service) => service.name).join(", ") || "—"}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${paymentStatusClass(appointment.paymentStatus)}`}
                  >
                    {paymentStatusLabel(appointment.paymentStatus)}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-stone-900">
                  {formatMoney(appointment.totalAmount ?? 0)}
                </td>
              </tr>
            ))}
            {!loading && appointments.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-stone-500">
                  Шүүлтэд тохирох санхүүгийн бүртгэл алга.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot className="border-t-2 border-stone-200 bg-stone-50">
            <tr className="font-bold text-stone-900">
              <td colSpan={5} className="px-4 py-3 text-right">
                Нийт дүн
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                {formatMoney(total)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
};
