import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import { Banknote, Download, Printer } from "lucide-react";
import {
  PageContainer,
  PageContent,
  PageHeader,
  primaryButtonClass,
  secondaryButtonClass,
} from "../app/ui/page";
import { FinancialReportFilters } from "./components/FinancialReportFilters";
import { FinancialReportTable } from "./components/FinancialReportTable";
import { FinancialSummaryCards } from "./components/FinancialSummaryCards";
import { useFinancialReport } from "./hooks/useFinancialReport";
import { downloadFinancialReportCsv } from "./utils/exportFinancialReportCsv";
import { UPDATE_APPOINTMENT_PAYMENT_STATUS } from "./graphql/mutation/updatePaymentStatus";
import type { FinancialReportFilters as Filters } from "./types/finance";
import type { PaymentStatus } from "../clinic/graphql";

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
    refetch,
  } = useFinancialReport(filters);
  const [updatePaymentStatus] = useMutation(
    UPDATE_APPOINTMENT_PAYMENT_STATUS,
  );
  const [paymentStatusOverrides, setPaymentStatusOverrides] = useState<
    Record<string, PaymentStatus>
  >({});
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState<
    string | null
  >(null);
  const [paymentStatusNotice, setPaymentStatusNotice] = useState("");
  const [paymentStatusError, setPaymentStatusError] = useState("");
  const updateFilters = (patch: Partial<Filters>) =>
    setFilters((current) => ({ ...current, ...patch }));

  const reportAppointments = appointments
    .map((appointment) => {
      const paymentStatus = paymentStatusOverrides[appointment._id];
      return paymentStatus
        ? { ...appointment, paymentStatus }
        : appointment;
    })
    .filter(
      (appointment) =>
        filters.paymentStatus === "ALL" ||
        appointment.paymentStatus === filters.paymentStatus,
    );

  const handlePaymentStatusChange = async (
    appointmentId: string,
    paymentStatus: PaymentStatus,
  ) => {
    if (updatingAppointmentId) return;
    const appointment = appointments.find(
      (item) => item._id === appointmentId,
    );
    if (!appointment || appointment.paymentStatus === paymentStatus) return;

    const previousOverride = paymentStatusOverrides[appointmentId];
    setPaymentStatusOverrides((current) => ({
      ...current,
      [appointmentId]: paymentStatus,
    }));
    setUpdatingAppointmentId(appointmentId);
    setPaymentStatusNotice("");
    setPaymentStatusError("");

    try {
      await updatePaymentStatus({
        variables: { appointmentId, paymentStatus },
      });
    } catch (cause) {
      setPaymentStatusOverrides((current) => {
        const next = { ...current };
        if (previousOverride) next[appointmentId] = previousOverride;
        else delete next[appointmentId];
        return next;
      });
      setPaymentStatusError(
        `Төлбөрийн төлөв шинэчилж чадсангүй: ${getErrorMessage(cause)}`,
      );
      setUpdatingAppointmentId(null);
      return;
    }

    try {
      await refetch();
      setPaymentStatusOverrides((current) => {
        const next = { ...current };
        delete next[appointmentId];
        return next;
      });
      setPaymentStatusNotice("Төлбөрийн төлөв шинэчлэгдлээ.");
    } catch (cause) {
      setPaymentStatusError(
        `Төлөв хадгалагдсан боловч тайланг шинэчилж чадсангүй: ${getErrorMessage(cause)}`,
      );
    } finally {
      setUpdatingAppointmentId(null);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        icon={Banknote}
        title="Санхүү"
        description="Үзлэгийн төлбөр, орлогын мэдээллийг шүүх"
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading || !!error}
              onClick={() => downloadFinancialReportCsv(reportAppointments)}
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
      >
        <div className="finance-no-print">
          <FinancialReportFilters filters={filters} onChange={updateFilters} />
        </div>
      </PageHeader>

      <PageContent className="pt-4 lg:pt-5">
        {paymentStatusNotice && (
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {paymentStatusNotice}
          </p>
        )}
        {paymentStatusError && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {paymentStatusError}
          </p>
        )}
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
            <FinancialSummaryCards appointments={reportAppointments} />
            <FinancialReportTable
              appointments={reportAppointments}
              loading={loading}
              updatingAppointmentId={updatingAppointmentId}
              onPaymentStatusChange={(appointmentId, paymentStatus) => {
                void handlePaymentStatusChange(appointmentId, paymentStatus);
              }}
            />
          </div>
        )}
      </PageContent>
    </PageContainer>
  );
};

const getErrorMessage = (cause: unknown) =>
  cause instanceof Error ? cause.message : "Үйлдлийг гүйцэтгэж чадсангүй.";
