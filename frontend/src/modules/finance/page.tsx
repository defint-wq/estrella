import { useState } from "react";
import { Download, Printer } from "lucide-react";
import {
  PageContainer,
  PageContent,
  PageTitle,
  primaryButtonClass,
  secondaryButtonClass,
} from "../app/ui/page";
import { FinancialReportFilters } from "./components/FinancialReportFilters";
import { FinancialReportTable } from "./components/FinancialReportTable";
import { FinancialSummaryCards } from "./components/FinancialSummaryCards";
import { useFinancialReport } from "./hooks/useFinancialReport";
import { downloadFinancialReportCsv } from "./utils/exportFinancialReportCsv";
import type { FinancialReportFilters as Filters } from "./types/finance";

export const FinanceReportPage = () => {
  const [filters, setFilters] = useState<Filters>({
    startDate: "",
    endDate: "",
    paymentStatus: "ALL",
    search: "",
  });
  const {
    appointments,
    loading,
    error,
    invalidDateRange,
  } = useFinancialReport(filters);
  const updateFilters = (patch: Partial<Filters>) =>
    setFilters((current) => ({ ...current, ...patch }));

  return (
    <PageContainer>
      <PageContent>
        <PageTitle
          title="Санхүүгийн тайлан"
          description="Үзлэгийн төлбөр, орлогын мэдээллийг шүүх"
          action={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={loading || !!error}
                onClick={() => downloadFinancialReportCsv(appointments)}
                className={secondaryButtonClass}
              >
                <Download size={16} />
                CSV татах
              </button>
              <button
                type="button"
                disabled={loading || invalidDateRange || !!error}
                onClick={() => window.print()}
                className={primaryButtonClass}
              >
                <Printer size={16} />
                Хэвлэх
              </button>
            </div>
          }
        />

        <div className="finance-no-print">
          <FinancialReportFilters filters={filters} onChange={updateFilters} />
        </div>

        {invalidDateRange && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            Эхлэх огноо дуусах огнооноос хойш байж болохгүй.
          </p>
        )}
        {error && !invalidDateRange && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            Санхүүгийн тайлан ачаалж чадсангүй: {error}
          </p>
        )}
        {loading && (
          <p role="status" className="text-sm text-stone-500">
            Санхүүгийн тайлан ачаалж байна...
          </p>
        )}

        {!invalidDateRange && !error && !loading && (
          <div
            id="finance-report-print"
            className="finance-report-print space-y-5"
          >
            <header className="finance-print-heading hidden">
              <h1 className="text-xl font-bold text-stone-900">
                Санхүүгийн тайлан
              </h1>
              <p className="mt-1 text-sm text-stone-600">Bodhi Med</p>
            </header>
            <FinancialSummaryCards appointments={appointments} />
            <FinancialReportTable
              appointments={appointments}
              loading={loading}
            />
          </div>
        )}
      </PageContent>
    </PageContainer>
  );
};
