import type { PaymentStatus } from "../../clinic/graphql";

export type AppointmentStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";

export interface AppointmentServiceLine {
  serviceId: string;
  name: string;
  price: number;
}

export interface Appointment {
  _id: string;
  doctorId?: string;
  startTime: string;      // Бэкенд scalar DateTime -> Фронтенд string (ISO string)
  endTime: string;        // Бэкенд scalar DateTime -> Фронтенд string
  doctorName: string;
  status: AppointmentStatus;
  diagnosis?: string;     // Бэкенд дээрх нэршил нь 'diagnosis' байгаа (reason биш)
  diagnosisCode?: string | null;
  diagnosisName?: string | null;
  examinationNotes?: string;
  symptoms?: string;
  treatment?: string;
  services?: AppointmentServiceLine[] | null;
  totalAmount?: number | null;
  paymentStatus?: PaymentStatus | null;
}

export interface Patient {
  _id: string;
  registrationNumber: string; // Схемд байгаа заавал байх ёстой талбар
  firstName: string;
  lastName: string;
  age: number;
  sex?: "MALE" | "FEMALE";    // Бэкенд дээрх Enum 'SexStatus'
  appointments: Appointment[];
}

export interface PatientRecord {
  _id: string;
  registrationNumber?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  age?: number | null;
  sex?: "MALE" | "FEMALE" | string | null;
  appointments?: Appointment[] | null;
}

export interface PatientAddVariables {
  registrationNumber: string;
  firstName: string;
  lastName: string;
  age: number;
  sex: string;
}

export interface PatientEditVariables extends PatientAddVariables {
  _id: string;
}

export interface AppointmentAddVariables {
  patientId: string;
  startTime: string;
  endTime: string;
  doctorId: string;
  diagnosis?: string;
  serviceIds?: string[];
  totalAmount?: number;
  paymentStatus?: PaymentStatus;
}

export interface AppointmentCompleteVariables {
  appointmentId: string;
  diagnosis: string;
  diagnosisCode?: string;
  diagnosisName?: string;
  examinationNotes?: string;
  symptoms?: string;
  treatment?: string;
}

export interface PageInfo {
  totalPages?: number;
  currentPage?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface DiagnosisCatalogItem {
  code: string;
  name: string;
  label: string;
}

export interface DiagnosisSearchQuery {
  diagnoses: {
    list: DiagnosisCatalogItem[];
    pageInfo: PageInfo;
    totalCount: number;
  };
}

export interface DiagnosisSearchQueryVariables {
  search?: string;
  page?: number;
  perPage?: number;
}

export interface PatientsQuery {
  patients: {
    list: Patient[];
    pageInfo: PageInfo;
    totalCount?: number;
  };
}

export interface PatientsQueryVariables {
  page?: number;
  perPage?: number;
  search?: string | null;
}

export interface AppointmentSearchResult extends Appointment {
  patientName: string;
  registrationNumber: string;
  patientAge?: number | null;
  patientGender?: "MALE" | "FEMALE" | null;
}

export interface AppointmentsQuery {
  appointments: {
    list: AppointmentSearchResult[];
    pageInfo: PageInfo;
    totalCount?: number;
  };
}

export interface AppointmentsQueryVariables {
  page?: number;
  perPage?: number;
  search?: string | null;
  status?: Appointment["status"];
}