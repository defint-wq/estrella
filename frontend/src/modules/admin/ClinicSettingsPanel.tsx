import { useState, type FormEvent } from "react";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useMutation, useQuery } from "@apollo/client/react";
import {
  ADD_CLINIC_SERVICE,
  GET_BANK_SETTINGS,
  GET_CLINIC_SERVICES,
  REMOVE_CLINIC_SERVICE,
  UPDATE_BANK_SETTINGS,
  UPDATE_CLINIC_SERVICE,
  type BankSettings,
  type ClinicService,
} from "../clinic/graphql";
import {
  dangerButtonClass,
  pageCardClass,
  pageInputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "../app/ui/page";

interface ServicesQuery {
  services: ClinicService[];
}

interface BankSettingsQuery {
  bankSettings: BankSettings | null;
}

const getErrorMessage = (cause: unknown) =>
  cause instanceof Error ? cause.message : "Үйлдлийг гүйцэтгэж чадсангүй.";

const formatPrice = (price: number) =>
  `${new Intl.NumberFormat("mn-MN").format(price)} ₮`;

export const ClinicSettingsPanel = () => {
  const serviceQuery = useQuery<ServicesQuery>(GET_CLINIC_SERVICES, {
    variables: { activeOnly: false },
  });
  const bankQuery = useQuery<BankSettingsQuery>(GET_BANK_SETTINGS);
  const [addService, { loading: addingService }] = useMutation(
    ADD_CLINIC_SERVICE,
    { refetchQueries: ["GetClinicServices"] },
  );
  const [updateService, { loading: updatingService }] = useMutation(
    UPDATE_CLINIC_SERVICE,
    { refetchQueries: ["GetClinicServices"] },
  );
  const [removeService, { loading: removingService }] = useMutation(
    REMOVE_CLINIC_SERVICE,
    { refetchQueries: ["GetClinicServices"] },
  );
  const [updateBankSettings, { loading: savingBankSettings }] = useMutation(
    UPDATE_BANK_SETTINGS,
    { refetchQueries: ["GetBankSettings"] },
  );
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceName, setServiceName] = useState("");
  const [servicePrice, setServicePrice] = useState("");
  const [serviceActive, setServiceActive] = useState(true);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const resetServiceForm = () => {
    setEditingServiceId(null);
    setServiceName("");
    setServicePrice("");
    setServiceActive(true);
  };

  const handleServiceSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError("");
    setNotice("");
    const price = Number(servicePrice);
    if (!serviceName.trim() || !Number.isFinite(price) || price < 0) {
      setActionError("Үйлчилгээний нэр болон үнийг зөв оруулна уу.");
      return;
    }

    try {
      if (editingServiceId) {
        await updateService({
          variables: {
            _id: editingServiceId,
            name: serviceName.trim(),
            price,
            isActive: serviceActive,
          },
        });
        setNotice("Үйлчилгээний мэдээлэл шинэчлэгдлээ.");
      } else {
        await addService({
          variables: { name: serviceName.trim(), price },
        });
        setNotice("Үйлчилгээ нэмэгдлээ.");
      }
      resetServiceForm();
    } catch (cause) {
      setActionError(getErrorMessage(cause));
    }
  };

  const handleEditService = (service: ClinicService) => {
    setEditingServiceId(service._id);
    setServiceName(service.name);
    setServicePrice(String(service.price));
    setServiceActive(service.isActive);
    setNotice("");
    setActionError("");
  };

  const handleRemoveService = async (service: ClinicService) => {
    if (!window.confirm(`"${service.name}" үйлчилгээг устгах уу?`)) return;
    setActionError("");
    setNotice("");
    try {
      await removeService({ variables: { _id: service._id } });
      if (editingServiceId === service._id) resetServiceForm();
      setNotice("Үйлчилгээ устгагдлаа.");
    } catch (cause) {
      setActionError(getErrorMessage(cause));
    }
  };

  const handleBankSettingsSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setActionError("");
    setNotice("");
    const formData = new FormData(event.currentTarget);
    try {
      await updateBankSettings({
        variables: {
          bankName: String(formData.get("bankName") ?? "").trim(),
          accountNumber: String(formData.get("accountNumber") ?? "").trim(),
          accountHolderName: String(
            formData.get("accountHolderName") ?? "",
          ).trim(),
        },
      });
      setNotice("Дансны тохиргоо хадгалагдлаа.");
    } catch (cause) {
      setActionError(getErrorMessage(cause));
    }
  };

  const isServiceSaving = addingService || updatingService;

  return (
    <section className="space-y-6">
      <div>
        <h2 className="mb-4 text-xl font-bold text-stone-900">
          Эмнэлгийн үйлчилгээ ба төлбөр
        </h2>
        {actionError && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {actionError}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            {notice}
          </p>
        )}
      </div>

      <section className={`${pageCardClass} p-6`}>
        <h3 className="text-lg font-bold text-stone-900">Үйлчилгээ нэмэх</h3>
        <form
          onSubmit={(event) => void handleServiceSubmit(event)}
          className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem_auto]"
        >
          <label className="text-xs font-semibold text-[#6c6255]">
            Үйлчилгээний нэр
            <input
              className={pageInputClass}
              value={serviceName}
              onChange={(event) => setServiceName(event.target.value)}
              placeholder="ЭХО оношилгоо"
              required
            />
          </label>
          <label className="text-xs font-semibold text-[#6c6255]">
            Үнэ (₮)
            <input
              type="number"
              min="0"
              step="1"
              className={pageInputClass}
              value={servicePrice}
              onChange={(event) => setServicePrice(event.target.value)}
              required
            />
          </label>
          {editingServiceId && (
            <label className="flex items-center gap-2 self-end pb-3 text-sm text-stone-700 sm:col-span-3">
              <input
                type="checkbox"
                checked={serviceActive}
                onChange={(event) => setServiceActive(event.target.checked)}
              />
              Идэвхтэй үйлчилгээ
            </label>
          )}
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={isServiceSaving}
              className={`${primaryButtonClass} h-11 whitespace-nowrap`}
            >
              {editingServiceId ? <Save size={16} /> : <Plus size={16} />}
              {isServiceSaving
                ? "Хадгалж байна..."
                : editingServiceId
                  ? "Шинэчлэх"
                  : "Үйлчилгээ нэмэх"}
            </button>
            {editingServiceId && (
              <button
                type="button"
                onClick={resetServiceForm}
                className={`${secondaryButtonClass} h-11 px-3`}
                aria-label="Засвар цуцлах"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </form>

        {serviceQuery.loading ? (
          <p className="mt-5 text-sm text-stone-500">Үйлчилгээг уншиж байна...</p>
        ) : serviceQuery.error ? (
          <p role="alert" className="mt-5 text-sm text-rose-700">
            Үйлчилгээ ачаалж чадсангүй: {serviceQuery.error.message}
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-stone-100">
            {(serviceQuery.data?.services ?? []).map((service) => (
              <li
                key={service._id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-semibold text-stone-800">{service.name}</p>
                  <p className="mt-1 text-sm text-stone-500">
                    {formatPrice(service.price)}
                    {!service.isActive && (
                      <span className="ml-2 text-amber-700">Идэвхгүй</span>
                    )}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEditService(service)}
                    className={`${secondaryButtonClass} size-9 p-0`}
                    aria-label={`${service.name} засах`}
                  >
                    <Pencil size={28} strokeWidth={2.5} />
                  </button>
                  <button
                    type="button"
                    disabled={removingService}
                    onClick={() => void handleRemoveService(service)}
                    className={`${dangerButtonClass} size-9 p-0`}
                    aria-label={`${service.name} устгах`}
                  >
                    <Trash2 size={28} strokeWidth={2.5} />
                  </button>
                </div>
              </li>
            ))}
            {!serviceQuery.data?.services.length && (
              <li className="py-4 text-sm text-stone-500">
                Одоогоор үйлчилгээ бүртгээгүй байна.
              </li>
            )}
          </ul>
        )}
      </section>

      <section className={`${pageCardClass} p-6`}>
        <h3 className="text-lg font-bold text-stone-900">Дансны тохиргоо</h3>
        {bankQuery.error && (
          <p role="alert" className="mt-3 text-sm text-rose-700">
            Дансны мэдээлэл ачаалж чадсангүй: {bankQuery.error.message}
          </p>
        )}
        {bankQuery.loading ? (
          <p className="mt-3 text-sm text-stone-500">Дансны мэдээлэл уншиж байна...</p>
        ) : (
          <form
            onSubmit={(event) => void handleBankSettingsSubmit(event)}
            className="mt-4 grid gap-4 sm:grid-cols-3"
          >
          <label className="text-xs font-semibold text-[#6c6255]">
            Банкны нэр
            <input
              name="bankName"
              className={pageInputClass}
              defaultValue={bankQuery.data?.bankSettings?.bankName ?? ""}
              required
            />
          </label>
          <label className="text-xs font-semibold text-[#6c6255]">
            Дансны дугаар
            <input
              name="accountNumber"
              className={pageInputClass}
              defaultValue={
                bankQuery.data?.bankSettings?.accountNumber ?? ""
              }
              required
            />
          </label>
          <label className="text-xs font-semibold text-[#6c6255]">
            Данс эзэмшигчийн нэр
            <input
              name="accountHolderName"
              className={pageInputClass}
              defaultValue={
                bankQuery.data?.bankSettings?.accountHolderName ?? ""
              }
              required
            />
          </label>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={savingBankSettings || bankQuery.loading}
              className={primaryButtonClass}
            >
              <Save size={16} />
              {savingBankSettings ? "Хадгалж байна..." : "Данс хадгалах"}
            </button>
          </div>
          </form>
        )}
      </section>
    </section>
  );
};
