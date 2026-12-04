import {
  Banknote,
  CircleAlert,
  Clock3,
  Wallet,
} from "lucide-react";
import type { FinancialReportAppointment } from "../types/finance";
import {
  calculateFinancialSummary,
  formatMoney,
} from "../utils/financeFormat";

export const FinancialSummaryCards = ({
  appointments,
}: {
  appointments: FinancialReportAppointment[];
}) => {
  const summary = calculateFinancialSummary(appointments);
  const cards = [
    {
      label: "Төлөгдсөн орлого",
      value: summary.paid,
      icon: Banknote,
      color: "text-emerald-700 bg-emerald-50",
    },
    {
      label: "Хүлээгдэж буй",
      value: summary.pending,
      icon: Clock3,
      color: "text-amber-700 bg-amber-50",
    },
    {
      label: "Төлөөгүй",
      value: summary.unpaid,
      icon: CircleAlert,
      color: "text-rose-700 bg-rose-50",
    },
    {
      label: "Нийт дүн",
      value: summary.total,
      icon: Wallet,
      color: "text-stone-700 bg-stone-100",
    },
  ];

  return (
    <section
      className="financial-summary-cards grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      aria-label="Санхүүгийн нэгтгэл"
    >
      {cards.map(({ label, value, icon: Icon, color }) => (
        <article
          key={label}
          className="rounded-2xl border border-stone-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-stone-500">{label}</p>
            <span className={`flex size-9 items-center justify-center rounded-xl ${color}`}>
              <Icon size={18} />
            </span>
          </div>
          <p className="mt-3 text-xl font-bold text-stone-900">
            {formatMoney(value)}
          </p>
        </article>
      ))}
    </section>
  );
};
