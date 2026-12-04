import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useLazyQuery } from "@apollo/client/react";
import { FileText, Printer, X } from "lucide-react";
import bodhiMedLogo from "../assets/bodhi-med-logo.png";
import type {
  Appointment,
  AppointmentCompleteVariables,
} from "../modules/patient/types/patient";
import {
  pageCardClass,
  pageTextAreaClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "../modules/app/ui/page";
import { GET_DIAGNOSES } from "../modules/patient/graphql/query/diagnoses";
import { formatDiagnosisLabel, getDiagnosisParts } from "../modules/patient/utils/diagnosis";
import { formatStaffName } from "../modules/app/ui/formatStaffName";

interface ConsultationFormProps {
  appointment: Appointment;
  patientName: string;
  registrationNumber: string;
  patientAge?: number | null;
  patientGender?: "MALE" | "FEMALE" | null;
  canEdit: boolean;
  saving: boolean;
  error?: string;
  onSave: (variables: AppointmentCompleteVariables) => Promise<void>;
  onClose: () => void;
  onSaved?: () => void;
}

const pad = (value: number) => String(value).padStart(2, "0");

const formatDate = (value: string) => {
  const date = new Date(value);
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
};

const formatTime = (value: string) => {
  const date = new Date(value);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const ConsultationForm = ({
  appointment,
  patientName,
  registrationNumber,
  patientAge,
  patientGender,
  canEdit,
  saving,
  error = "",
  onSave,
  onClose,
  onSaved,
}: ConsultationFormProps) => {
  const [examinationNotes, setExaminationNotes] = useState(appointment.examinationNotes ?? "");
  const [symptoms, setSymptoms] = useState(appointment.symptoms ?? "");
  const [treatment, setTreatment] = useState(appointment.treatment ?? "");
  const initialDiagnosis = getDiagnosisParts(
    appointment.diagnosisCode,
    appointment.diagnosisName,
    appointment.diagnosis,
  );
  const [diagnosisCode, setDiagnosisCode] = useState(initialDiagnosis.code);
  const [diagnosisName, setDiagnosisName] = useState(initialDiagnosis.name);
  const [diagnosisSearch, setDiagnosisSearch] = useState("");
  const [saved, setSaved] = useState(appointment.status === "COMPLETED");
  const [validationError, setValidationError] = useState("");
  const isReadOnly = appointment.status === "CANCELLED" || !canEdit;
  const [loadDiagnoses, {
    data: diagnosisSearchData,
    loading: diagnosisSearchLoading,
    error: diagnosisSearchError,
  }] = useLazyQuery(GET_DIAGNOSES, { fetchPolicy: "network-only" });
  const contextSearch = [
    symptoms,
    examinationNotes,
    treatment,
    ...(appointment.services ?? []).map((service) => service.name),
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, 100);
  const diagnosisLookup = diagnosisSearch.trim() || contextSearch;
  const diagnosisLabel = formatDiagnosisLabel(
    diagnosisCode,
    diagnosisName,
    diagnosisName,
  );
  const diagnosisOptions = diagnosisSearchData?.diagnoses.list ?? [];

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadDiagnoses({
        variables: {
          search: diagnosisLookup || undefined,
          page: 1,
          perPage: 12,
        },
      });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [diagnosisLookup, loadDiagnoses]);

  const markChanged = () => {
    setSaved(false);
    setValidationError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReadOnly) return;
    if (!diagnosisName.trim()) {
      setValidationError("Оношоо оруулна уу.");
      return;
    }

    setValidationError("");
    try {
      await onSave({
        appointmentId: appointment._id,
        diagnosis: diagnosisLabel,
        diagnosisCode: diagnosisCode || undefined,
        diagnosisName: diagnosisName.trim(),
        examinationNotes: examinationNotes.trim(),
        symptoms: symptoms.trim(),
        treatment: treatment.trim(),
      });
      setSaved(true);
      onSaved?.();
    } catch {
      // The parent surfaces the mutation error through the error prop.
    }
  };

  const printReport = () => window.print();

  return createPortal(
    <>
      <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#29261f]/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
        <section
          aria-labelledby="consultation-title"
          aria-modal="true"
          className={`${pageCardClass} max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] sm:rounded-[24px]`}
          role="dialog"
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-stone-200 bg-white/95 px-6 py-5 backdrop-blur-md">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f1ece3] text-[#89785f]">
                <FileText size={18} />
              </div>
              <div>
                <h2 id="consultation-title" className="text-2xl font-bold text-stone-900">
                  Үзлэгийн тэмдэглэл
                </h2>
                <p className="mt-1 text-xs text-[#89847b]">
                  {patientName} · {formatDate(appointment.startTime)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Хаах"
              className="rounded-lg p-2 text-[#89847b] transition hover:bg-[#f1eee8] hover:text-[#45413b]"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
            <div className="grid gap-3 rounded-xl border border-[#ece8e1] bg-white p-4 text-sm sm:grid-cols-2">
              <p>
                <span className="text-[#89847b]">Үйлчлүүлэгч: </span>
                <span className="font-medium text-[#45413b]">{patientName || "—"}</span>
              </p>
              <p>
                <span className="text-[#89847b]">Регистр: </span>
                <span className="font-medium text-[#45413b]">{registrationNumber || "—"}</span>
              </p>
              <p>
                <span className="text-[#89847b]">Эмч: </span>
                <span className="font-medium text-[#45413b]">
                  {formatStaffName(appointment.doctorName)}
                </span>
              </p>
              <p>
                <span className="text-[#89847b]">Цаг: </span>
                <span className="font-medium text-[#45413b]">
                  {formatTime(appointment.startTime)}–{formatTime(appointment.endTime)}
                </span>
              </p>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#514a40]">Зовиур, шинж тэмдэг</span>
              <textarea
                value={symptoms}
                onChange={(event) => {
                  setSymptoms(event.target.value);
                  markChanged();
                }}
                disabled={isReadOnly}
                rows={3}
                className={pageTextAreaClass}
                placeholder="Үйлчлүүлэгчийн зовиур, илэрсэн шинж тэмдгийг тэмдэглэнэ үү."
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#514a40]">Үзлэг, эмчийн тэмдэглэл</span>
              <textarea
                value={examinationNotes}
                onChange={(event) => {
                  setExaminationNotes(event.target.value);
                  markChanged();
                }}
                disabled={isReadOnly}
                rows={4}
                className={pageTextAreaClass}
                placeholder="Үзлэгийн үр дүн, ажиглалтыг тэмдэглэнэ үү."
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-[#514a40]">Эмчилгээ, зөвлөгөө</span>
              <textarea
                value={treatment}
                onChange={(event) => {
                  setTreatment(event.target.value);
                  markChanged();
                }}
                disabled={isReadOnly}
                rows={3}
                className={pageTextAreaClass}
                placeholder="Эмчилгээ, зөвлөгөө болон дараагийн алхмыг тэмдэглэнэ үү."
              />
            </label>

            <section className="space-y-2.5">
              <label htmlFor="diagnosis-search" className="block space-y-1.5">
                <span className="text-sm font-semibold text-[#514a40]">Онош хайх, санал</span>
                <input
                  id="diagnosis-search"
                  type="search"
                  value={diagnosisSearch}
                  maxLength={100}
                  onChange={(event) => {
                    setDiagnosisSearch(event.target.value);
                    markChanged();
                  }}
                  disabled={isReadOnly}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-sm text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-[#b49a73] focus:ring-2 focus:ring-[#b49a73]/20 disabled:bg-stone-100"
                  placeholder="Код, нэр эсвэл тэмдэглэлээр хайх"
                />
              </label>

              {diagnosisSearchLoading && (
                <p className="text-xs text-[#89847b]">Онош хайж байна...</p>
              )}
              {diagnosisSearchError && (
                <p role="alert" className="text-xs text-rose-700">
                  Онош хайхад алдаа гарлаа: {diagnosisSearchError.message}
                </p>
              )}
              {!diagnosisSearchLoading && diagnosisOptions.length > 0 && (
                <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-[#ece8e1] bg-white p-2">
                  <p className="px-2 py-1 text-[11px] font-medium text-[#89847b]">
                    {diagnosisSearch.trim()
                      ? "Хайлтын үр дүн"
                      : "Зовиур, тэмдэглэл, үйлчилгээтэй холбоотой санал"}
                  </p>
                  {diagnosisOptions.map((option) => (
                    <button
                      key={option.code}
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => {
                        setDiagnosisCode(option.code);
                        setDiagnosisName(option.name);
                        setDiagnosisSearch("");
                        markChanged();
                      }}
                      className="w-full rounded-lg px-2.5 py-2 text-left text-sm text-[#45413b] transition hover:bg-[#f5f2ec] disabled:cursor-default"
                    >
                      <span className="font-semibold">{option.code}</span>
                      <span className="text-[#89847b]"> — </span>
                      <span>{option.name}</span>
                    </button>
                  ))}
                </div>
              )}
              {!diagnosisSearchLoading &&
                !diagnosisSearchError &&
                diagnosisLookup &&
                diagnosisOptions.length === 0 && (
                  <p className="text-xs text-[#89847b]">Тохирох онош олдсонгүй.</p>
                )}

              {diagnosisCode && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#ece8e1] bg-[#f7f5f1] px-3.5 py-2.5 text-sm">
                  <span className="font-semibold text-[#514a40]">{diagnosisLabel}</span>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => {
                        setDiagnosisCode("");
                        markChanged();
                      }}
                      className="shrink-0 text-xs font-medium text-[#89785f] underline"
                    >
                      Код арилгах
                    </button>
                  )}
                </div>
              )}

              <label className="block space-y-1.5">
                <span className="text-sm font-semibold text-[#514a40]">Оношийн нэр, тайлбар</span>
                <textarea
                  value={diagnosisName}
                  maxLength={500}
                  onChange={(event) => {
                    setDiagnosisName(event.target.value);
                    markChanged();
                  }}
                  disabled={isReadOnly}
                  rows={2}
                  required={!isReadOnly}
                  className={pageTextAreaClass}
                  placeholder="Санал сонгох эсвэл оношоо бичнэ үү."
                />
              </label>
            </section>

            {(validationError || error) && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {validationError || error}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-[#f0ede8] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className={secondaryButtonClass}
              >
                Хаах
              </button>
              {saved && (
                <button
                  type="button"
                  onClick={printReport}
                  className={secondaryButtonClass}
                >
                  <Printer size={16} /> PDF / Хэвлэх
                </button>
              )}
              {!isReadOnly && (
                <button
                  type="submit"
                  disabled={saving}
                  className={primaryButtonClass}
                >
                  {saving ? "Хадгалж байна..." : "Хадгалах"}
                </button>
              )}
            </div>
            {saved && (
              <p className="text-right text-xs text-[#89847b]">
                PDF дээр URL харагдвал Print / Save as PDF цонхноос “Headers and footers”-г унтраана уу.
              </p>
            )}
          </form>
        </section>
      </div>

      <article
        id="consultation-print"
        className="print-report am20-report"
        aria-hidden="true"
      >
        <header className="am20-header">
          <img
            src={bodhiMedLogo}
            alt="Bodhi Med"
            className="am20-logo"
          />
          <div className="am20-header-copy">
            <h1>АМБУЛАТОРИОР ЭМЧЛҮҮЛЭГЧДИЙН КАРТ</h1>
            <p className="am20-form-code">Эрүүл мэндийн бүртгэлийн маягт AM-20</p>
          </div>
        </header>

        <section className="am20-patient-info">
          <p>
            <strong>Овог, нэр:</strong> {patientName || "—"}
          </p>
          <p>
            <strong>Нас:</strong> {patientAge ?? "—"}
          </p>
          <p>
            <strong>Хүйс:</strong>{" "}
            {patientGender === "MALE"
              ? "Эрэгтэй"
              : patientGender === "FEMALE"
                ? "Эмэгтэй"
                : "—"}
          </p>
          <p>
            <strong>Регистрийн дугаар:</strong>{" "}
            {registrationNumber || "—"}
          </p>
        </section>

        <table className="am20-visit-table">
          <thead>
            <tr>
              <th scope="col">Сар, Өдөр</th>
              <th scope="col">Эмчийн үзлэг</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="am20-visit-meta">
                <p>
                  <strong>Эмнэлэг:</strong> Бодь Мед
                </p>
                <p>
                  <strong>Тасаг:</strong> Эмэгтэйчүүд
                </p>
                <p>
                  <strong>Эмч:</strong>{" "}
                  {formatStaffName(appointment.doctorName)}
                </p>
                <p>
                  <strong>Огноо:</strong> {formatDate(appointment.startTime)}
                </p>
                <p>
                  <strong>Цаг:</strong> {formatTime(appointment.startTime)}
                </p>
              </td>
              <td className="am20-examination">
                <p>
                  <strong>Зовиур, өвчний түүх:</strong>
                  <br />
                  {symptoms || "—"}
                </p>
                <p>
                  <strong>Эмчийн үзлэг:</strong>
                  <br />
                  {examinationNotes || "—"}
                </p>
                <p>
                  <strong>Онош:</strong>
                  <br />
                  {diagnosisLabel || "—"}
                </p>
                <p>
                  <strong>Зөвлөгөө:</strong>
                  <br />
                  {treatment || "—"}
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </article>
    </>,
    document.body,
  );
};
