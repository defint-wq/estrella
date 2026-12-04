import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, CalendarDays, ChevronDown, ChevronUp, Clock, Stethoscope, X,
} from "lucide-react";
import {
  pageCardClass,
  pageInputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "../../app/ui/page";
import type {
  AppointmentAddVariables,
  PatientRecord,
} from "../types/patient";
import type {
  BankSettings,
  ClinicService,
  PaymentStatus,
} from "../../clinic/graphql";

interface AppointmentModalProps {
  patientId: string;
  patients: PatientRecord[];
  doctors: { _id: string; name: string }[];
  services: ClinicService[];
  bankSettings: BankSettings | null;
  currentDoctor: { _id: string; name: string } | null;
  loading: boolean;
  dataLoading: boolean;
  error?: string;
  onSubmit: (variables: AppointmentAddVariables) => void;
  onClose: () => void;
}

const SLOT_MINUTES = 20;

// toISOString() нь UTC огноо өгдөг тул өглөө эрт өчигдрийг харуулдаг байсан.
// Локал огноог гараар үүсгэнэ.
const toLocalDateStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const labelClass =
  "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9b8a73]";

export const AppointmentModal = ({
  patientId,
  patients,
  doctors,
  services,
  bankSettings,
  currentDoctor,
  loading,
  dataLoading,
  error,
  onSubmit,
  onClose,
}: AppointmentModalProps) => {
  const todayStr = toLocalDateStr(new Date());
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedTime, setSelectedTime] = useState("");
  const [doctorId, setDoctorId] = useState(currentDoctor?._id ?? "");
  const [showTimeSlots, setShowTimeSlots] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [step, setStep] = useState<"appointment" | "payment">("appointment");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | "">("");
  const selectedDoctor =
    currentDoctor ?? doctors.find((doctor) => doctor._id === doctorId);
  const selectedServices = services.filter((service) =>
    selectedServiceIds.includes(service._id),
  );
  const totalAmount = selectedServices.reduce(
    (total, service) => total + service.price,
    0,
  );

  // Esc дарахад хаах
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Сонгосон эмчийн цагтай давхцаж байгааг шалгах
  const checkTimeConflict = (timeStr: string) => {
    if (!patients.length || !timeStr) return false;

    const checkStart = new Date(`${selectedDate}T${timeStr}:00`).getTime();
    const checkEnd = checkStart + SLOT_MINUTES * 60 * 1000;

    for (const patient of patients) {
      if (!patient.appointments) continue;
      for (const app of patient.appointments) {
        if (app.status === "CANCELLED") continue;
        if (
          app.doctorId
            ? app.doctorId !== doctorId
            : app.doctorName !== selectedDoctor?.name
        ) continue;

        const appStart = new Date(app.startTime).getTime();
        const appEnd = new Date(app.endTime).getTime();
        if (checkStart < appEnd && checkEnd > appStart) return true;
      }
    }
    return false;
  };

  // 09:00 - 18:00, 20 минут тутамд. Өнгөрсөн цагийг мөн хаана.
  const slots = useMemo(() => {
    const result: { time: string; isBusy: boolean }[] = [];
    const now = Date.now();
    for (let hour = 9; hour < 18; hour++) {
      for (let min = 0; min < 60; min += SLOT_MINUTES) {
        const time = `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
        const isPast = new Date(`${selectedDate}T${time}:00`).getTime() < now;
        result.push({ time, isBusy: isPast || checkTimeConflict(time) });
      }
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, patients, doctorId, selectedDoctor?.name]);

  const getEndTimeDisplay = () => {
    if (!selectedTime) return "--:--";
    const [hour, min] = selectedTime.split(":").map(Number);
    const total = hour * 60 + min + SLOT_MINUTES;
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  };

  const isCurrentTimeSlotBusy = checkTimeConflict(selectedTime);

  const submitAppointment = () => {
    if (!selectedTime) {
      setErrorMsg("Та үзлэгийн цагаа сонгоно уу.");
      return;
    }
    if (isCurrentTimeSlotBusy) {
      setErrorMsg("Сонгосон цагт эмч өөр үзлэгтэй байна.");
      return;
    }
    if (!currentDoctor && !paymentStatus) {
      setErrorMsg("Төлбөрийн төлөв сонгоно уу.");
      return;
    }

    const startISO = new Date(`${selectedDate}T${selectedTime}:00`).toISOString();
    const endISO = new Date(`${selectedDate}T${getEndTimeDisplay()}:00`).toISOString();
    const paymentDetails =
      currentDoctor || !paymentStatus
        ? {}
        : { serviceIds: selectedServiceIds, totalAmount, paymentStatus };
    onSubmit({
      patientId,
      startTime: startISO,
      endTime: endISO,
      doctorId,
      diagnosis: "",
      ...paymentDetails,
    });
  };

  const handleAppointmentStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!doctorId) {
      setErrorMsg("Эмчээ сонгоно уу.");
      return;
    }
    if (!selectedTime) {
      setErrorMsg("Та үзлэгийн цагаа сонгоно уу.");
      return;
    }
    if (isCurrentTimeSlotBusy) {
      setErrorMsg("Сонгосон цагт эмч өөр үзлэгтэй байна.");
      return;
    }
    if (!currentDoctor && selectedServiceIds.length === 0) {
      setErrorMsg("Нэг буюу хэд хэдэн үйлчилгээ сонгоно уу.");
      return;
    }
    if (currentDoctor) {
      submitAppointment();
      return;
    }
    setStep("payment");
  };

  const handlePaymentStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    submitAppointment();
  };

  const canContinue =
    !loading &&
    !dataLoading &&
    !!doctorId &&
    !!selectedTime &&
    !isCurrentTimeSlotBusy &&
    (!!currentDoctor || selectedServiceIds.length > 0);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#2b2a26]/40 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Эмчид цаг товлох"
        onClick={(e) => e.stopPropagation()}
        className={`${pageCardClass} max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-[24px]`}
      >
        {/* Гарчиг */}
        <div className="mb-5 flex items-center justify-between border-b border-[#f0ede8] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[#f5f2ed] text-[#927f64]">
              <CalendarDays size={17} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-stone-900">
                {step === "appointment"
                  ? "Үзлэг ба Үйлчилгээ"
                  : "Төлбөр төлөх хэсэг"}
              </h3>
              <p className="mt-0.5 text-[10px] text-[#9b968d]">
                {step === "appointment"
                  ? `Алхам 1 / 2 · Үзлэг тус бүр ${SLOT_MINUTES} минут`
                  : "Алхам 2 / 2 · Төлбөрийн мэдээлэл"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Хаах"
            className="rounded-lg p-1.5 text-[#aaa49b] transition hover:bg-[#f4f1ec] hover:text-[#554c3e]"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={
            step === "appointment"
              ? handleAppointmentStep
              : handlePaymentStep
          }
          className="space-y-5"
        >
          {step === "appointment" ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Эмч */}
                {currentDoctor ? (
                  <div>
                    <span className={labelClass}>Эмч</span>
                    <div className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm font-semibold text-stone-700">
                      <Stethoscope size={15} className="shrink-0 text-[#a48663]" />
                      {currentDoctor.name}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="appointment-doctor" className={labelClass}>
                      Эмч сонгох
                    </label>
                    <div className="flex items-center gap-2.5">
                      <Stethoscope size={15} className="shrink-0 text-[#a48663]" />
                      <select
                        id="appointment-doctor"
                        required
                        disabled={dataLoading}
                        value={doctorId}
                        onChange={(event) => {
                          setDoctorId(event.target.value);
                          setSelectedTime("");
                        }}
                        className={pageInputClass}
                      >
                        <option value="">
                          {dataLoading
                            ? "Эмчийн жагсаалт уншиж байна..."
                            : "Эмч сонгоно уу"}
                        </option>
                        {doctors.map((doctor) => (
                          <option key={doctor._id} value={doctor._id}>
                            {doctor.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Өдөр */}
                <div>
                  <label htmlFor="appt-date" className={labelClass}>
                    Үзлэгийн өдөр
                  </label>
                  <input
                    id="appt-date"
                    type="date"
                    required
                    min={todayStr}
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setSelectedTime("");
                      setErrorMsg("");
                    }}
                    className={pageInputClass}
                  />
                </div>
              </div>

          {/* Цагийн слот */}
          <div>
            <span className={labelClass}>Боломжит цаг</span>
            <button
              type="button"
              onClick={() => setShowTimeSlots((v) => !v)}
              aria-expanded={showTimeSlots}
              className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-[#FAF8F5] px-4 py-3 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
            >
              <span className="flex items-center gap-2">
                <Clock size={15} className="text-[#a48663]" />
                {selectedTime ? `Сонгосон цаг: ${selectedTime}` : "Цагаа сонгох"}
              </span>
              {showTimeSlots ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>

            {showTimeSlots && (
              <div className="mt-2 grid max-h-52 grid-cols-4 gap-2 overflow-y-auto rounded-xl border border-stone-200 bg-stone-50 p-3">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={slot.isBusy || !doctorId}
                    onClick={() => {
                      setSelectedTime(slot.time);
                      setShowTimeSlots(false);
                      setErrorMsg("");
                    }}
                    className={`rounded-lg py-2 text-center text-[11px] font-medium transition ${
                      slot.isBusy
                        ? "cursor-not-allowed bg-[#f1eee9] text-[#bdb7ae] line-through"
                        : slot.time === selectedTime
                        ? "bg-stone-900 text-white shadow-sm"
                        : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Эхлэх / дуусах */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className={labelClass}>Үзлэг эхлэх</span>
              <div
                className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold text-stone-900 ${
                  isCurrentTimeSlotBusy ? "border-rose-300 bg-rose-50/50" : "border-stone-200 bg-[#FAF8F5]"
                }`}
              >
                <Clock size={14} className="text-[#a8a197]" />
                {selectedTime || "--:--"}
              </div>
            </div>
            <div>
              <span className={labelClass}>Үзлэг дуусах</span>
              <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm font-semibold text-stone-500">
                <Clock size={14} className="text-[#a8a197]" />
                {getEndTimeDisplay()}
              </div>
            </div>
          </div>

          {!currentDoctor && (
            <>
              <section>
                <h4 className={labelClass}>Үйлчилгээ сонгох</h4>
                {services.length ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {services.map((service) => (
                      <label
                        key={service._id}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-sm text-stone-700"
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={selectedServiceIds.includes(service._id)}
                            onChange={(event) => {
                              setSelectedServiceIds((selected) =>
                                event.target.checked
                                  ? [...selected, service._id]
                                  : selected.filter(
                                      (id) => id !== service._id,
                                    ),
                              );
                              setErrorMsg("");
                            }}
                            className="size-4 accent-stone-900"
                          />
                          {service.name}
                        </span>
                        <span className="shrink-0 font-semibold text-stone-900">
                          {new Intl.NumberFormat("mn-MN").format(service.price)} ₮
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-800">
                    Идэвхтэй үйлчилгээ бүртгэгдээгүй байна. Админ үйлчилгээ нэмнэ үү.
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#f3f0ea] px-4 py-3">
                  <span className="text-sm font-semibold text-stone-700">
                    Нийт төлбөр
                  </span>
                  <span className="text-base font-bold text-stone-900">
                    {new Intl.NumberFormat("mn-MN").format(totalAmount)} ₮
                  </span>
                </div>
              </section>

            </>
          )}
            </>
          ) : (
            <section className="space-y-4">
              <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-4">
                <h4 className={labelClass}>Цаг захиалгын мэдээлэл</h4>
                <dl className="space-y-2 text-sm text-stone-600">
                  <div className="flex justify-between gap-3">
                    <dt>Эмч</dt>
                    <dd className="text-right font-semibold text-stone-800">
                      {selectedDoctor?.name ?? currentDoctor?.name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Үзлэгийн өдөр</dt>
                    <dd className="text-right font-semibold text-stone-800">
                      {selectedDate}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Үзлэгийн цаг</dt>
                    <dd className="text-right font-semibold text-stone-800">
                      {selectedTime} – {getEndTimeDisplay()}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-4">
                <h4 className={labelClass}>Сонгосон үйлчилгээ</h4>
                <ul className="space-y-2 text-sm text-stone-700">
                  {selectedServices.map((service) => (
                    <li
                      key={service._id}
                      className="flex justify-between gap-3"
                    >
                      <span>{service.name}</span>
                      <span className="shrink-0 font-semibold text-stone-900">
                        {new Intl.NumberFormat("mn-MN").format(service.price)} ₮
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-3">
                  <span className="text-sm font-semibold text-stone-700">
                    Нийт төлбөр
                  </span>
                  <span className="text-base font-bold text-stone-900">
                    {new Intl.NumberFormat("mn-MN").format(totalAmount)} ₮
                  </span>
                </div>
              </div>

              <section className="rounded-xl border border-[#e7e1d7] bg-[#f8f6f1] p-4">
                <h4 className="text-sm font-bold text-stone-800">
                  Төлбөр шилжүүлэх данс
                </h4>
                {bankSettings ? (
                  <dl className="mt-2 space-y-1.5 text-xs text-stone-600">
                    <div className="flex justify-between gap-3">
                      <dt>Банк</dt>
                      <dd className="text-right font-semibold text-stone-800">
                        {bankSettings.bankName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Дансны дугаар</dt>
                      <dd className="text-right font-semibold text-stone-800">
                        {bankSettings.accountNumber}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Данс эзэмшигч</dt>
                      <dd className="text-right font-semibold text-stone-800">
                        {bankSettings.accountHolderName}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-2 text-xs text-amber-800">
                    Дансны мэдээлэл тохируулаагүй байна.
                  </p>
                )}
              </section>

              <div>
                <label htmlFor="appointment-payment-status" className={labelClass}>
                  Төлбөрийн төлөв
                </label>
                <select
                  id="appointment-payment-status"
                  required
                  value={paymentStatus}
                  onChange={(event) => {
                    const value = event.target.value;
                    setPaymentStatus(
                      value === "PAID" ||
                        value === "UNPAID" ||
                        value === "PENDING"
                        ? value
                        : "",
                    );
                    setErrorMsg("");
                  }}
                  className={pageInputClass}
                >
                  <option value="">Төлбөрийн төлөв сонгоно уу</option>
                  <option value="PAID">Төлсөн</option>
                  <option value="UNPAID">Төлөөгүй</option>
                  <option value="PENDING">Хүлээгдэж буй</option>
                </select>
              </div>
            </section>
          )}

          {isCurrentTimeSlotBusy && (
            <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[11px] font-medium text-rose-700">
              <AlertTriangle size={15} className="shrink-0" />
              {selectedDoctor?.name} эмч энэ цагт өөр үзлэгтэй байна.
            </div>
          )}
          {(errorMsg || error) && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[11px] font-medium text-rose-700">
              {errorMsg || error}
            </div>
          )}

          {/* Үйлдэл */}
          <div className="flex gap-3 border-t border-[#f0ede8] pt-5">
            {step === "payment" ? (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setStep("appointment");
                    setShowTimeSlots(false);
                    setErrorMsg("");
                  }}
                  className={`${secondaryButtonClass} flex-1`}
                >
                  Буцах
                </button>
                <button
                  type="submit"
                  disabled={loading || !paymentStatus}
                  className={`${primaryButtonClass} flex-1`}
                >
                  {loading ? "Бүртгэж байна..." : "Цаг товлох"}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className={`${secondaryButtonClass} flex-1`}
                >
                  Цуцлах
                </button>
                <button
                  type="submit"
                  disabled={!canContinue}
                  className={`${primaryButtonClass} flex-1`}
                >
                  {currentDoctor && loading
                    ? "Бүртгэж байна..."
                    : currentDoctor
                      ? "Цаг товлох"
                      : "Үргэлжлүүлэх"}
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};