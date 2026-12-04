import { Search } from "lucide-react";
import { pageInputClass } from "../../app/ui/page";
import type { FinancialReportFilters as Filters } from "../types/finance";

interface FinancialReportFiltersProps {
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
}

export const FinancialReportFilters = ({
  filters,
  onChange,
}: FinancialReportFiltersProps) => (
  <section className="grid gap-4 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-stone-600">
        Эхлэх огноо
      </span>
      <input
        type="date"
        value={filters.startDate}
        onChange={(event) => onChange({ startDate: event.target.value })}
        className={pageInputClass}
      />
    </label>

    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-stone-600">
        Дуусах огноо
      </span>
      <input
        type="date"
        value={filters.endDate}
        onChange={(event) => onChange({ endDate: event.target.value })}
        className={pageInputClass}
      />
    </label>

    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-stone-600">
        Төлбөрийн төлөв
      </span>
      <select
        value={filters.paymentStatus}
        onChange={(event) =>
          onChange({
            paymentStatus:
              event.target.value === "PAID" ||
              event.target.value === "PENDING" ||
              event.target.value === "UNPAID"
                ? event.target.value
                : "ALL",
          })
        }
        className={pageInputClass}
      >
        <option value="ALL">Бүгд</option>
        <option value="PAID">Төлсөн</option>
        <option value="PENDING">Хүлээгдэж буй</option>
        <option value="UNPAID">Төлөөгүй</option>
      </select>
    </label>

    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-stone-600">
        Үйлчлүүлэгч, эмч эсвэл үйлчилгээ хайх
      </span>
      <span className="relative block">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
        />
        <input
          type="search"
          value={filters.search}
          onChange={(event) => onChange({ search: event.target.value })}
          placeholder="Нэр эсвэл үйлчилгээ..."
          className={`${pageInputClass} pl-9`}
        />
      </span>
    </label>
  </section>
);
