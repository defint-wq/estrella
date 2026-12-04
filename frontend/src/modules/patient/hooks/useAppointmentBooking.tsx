import { useMutation, useQuery } from "@apollo/client/react";
import { APPOINTMENT_ADD } from "../graphql/mutation/appointmentAdd";
import { GET_DOCTORS } from "../graphql/query/doctors";
import { GET_PATIENTS } from "../graphql/query/patient";
import {
  GET_BANK_SETTINGS,
  GET_CLINIC_SERVICES,
  type BankSettings,
  type ClinicService,
} from "../../clinic/graphql";
import type {
  AppointmentAddVariables,
  PatientsQuery,
} from "../types/patient";

interface DoctorsQuery {
  employees: Array<{ _id: string; name: string }>;
}

interface ServicesQuery {
  services: ClinicService[];
}

interface BankSettingsQuery {
  bankSettings: BankSettings | null;
}

interface DoctorIdentity {
  _id: string;
  name: string;
}

export const useAppointmentBooking = (
  enabled: boolean,
  currentDoctor: DoctorIdentity | null,
) => {
  const {
    data: patientsData,
    loading: patientsLoading,
    error: patientsError,
  } = useQuery<PatientsQuery>(GET_PATIENTS, {
    variables: { page: 1, perPage: 100 },
    skip: !enabled,
  });
  const {
    data: doctorsData,
    loading: doctorsLoading,
    error: doctorsError,
  } = useQuery<DoctorsQuery>(GET_DOCTORS, {
    variables: { role: "DOCTOR" },
    skip: !enabled || currentDoctor !== null,
  });
  const {
    data: servicesData,
    loading: servicesLoading,
    error: servicesError,
  } = useQuery<ServicesQuery>(GET_CLINIC_SERVICES, {
    variables: { activeOnly: true },
    skip: !enabled || currentDoctor !== null,
  });
  const {
    data: bankSettingsData,
    loading: bankSettingsLoading,
    error: bankSettingsError,
  } = useQuery<BankSettingsQuery>(GET_BANK_SETTINGS, {
    skip: !enabled || currentDoctor !== null,
  });
  const [mutate, { loading: saving, error: mutationError }] = useMutation(
    APPOINTMENT_ADD,
    { refetchQueries: ["GetPatients", "GetAppointments"] },
  );

  const doctors = currentDoctor
    ? [currentDoctor]
    : doctorsData?.employees ?? [];

  const isTimeSlotBusy = (
    date: string,
    time: string,
    doctorId: string,
  ): boolean => {
    const doctor = doctors.find((item) => item._id === doctorId);
    if (!doctor || !time) return false;

    const start = new Date(`${date}T${time}:00`).getTime();
    const end = start + 20 * 60 * 1000;
    for (const patient of patientsData?.patients.list ?? []) {
      for (const appointment of patient.appointments ?? []) {
        if (appointment.status === "CANCELLED") continue;
        if (
          appointment.doctorId
            ? appointment.doctorId !== doctorId
            : appointment.doctorName !== doctor.name
        ) {
          continue;
        }

        const appointmentStart = new Date(appointment.startTime).getTime();
        const appointmentEnd = new Date(appointment.endTime).getTime();
        if (start < appointmentEnd && end > appointmentStart) return true;
      }
    }
    return false;
  };

  return {
    doctors,
    services: servicesData?.services ?? [],
    bankSettings: bankSettingsData?.bankSettings ?? null,
    patients: patientsData?.patients.list ?? [],
    loading:
      patientsLoading ||
      doctorsLoading ||
      servicesLoading ||
      bankSettingsLoading,
    error:
      patientsError ??
      doctorsError ??
      servicesError ??
      bankSettingsError ??
      mutationError,
    saving,
    isTimeSlotBusy,
    addAppointment: (variables: AppointmentAddVariables) =>
      mutate({ variables }),
  };
};
