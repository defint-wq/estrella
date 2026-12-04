import { GraphQLError } from "graphql";
import mongoose from "mongoose";
import type { Types } from "mongoose";
import type {
  IAppointmentService,
  PaymentStatus,
} from "../../../@types/Appointment.js";
import { IContext } from "../../../connectionResolver.js"; // 👈 .js өргөтгөл нэмэв
import { requireRoles } from "../../auth/session.js";
import {
  AppointmentDoctorUnavailableError,
  AppointmentNotFoundError,
  AppointmentPatientUnavailableError,
  AppointmentScheduleConflictError,
  AppointmentUpdateForbiddenError,
  InvalidAppointmentIntervalError,
  parseAppointmentInterval,
} from "../../utils/appointmentSchedule.js";

interface AppointmentAddArgs {
  patientId: string;
  doctorId: string;
  startTime: Date | string;
  endTime: Date | string;
  diagnosis?: string;
  serviceIds?: string[];
  totalAmount?: number;
  paymentStatus?: PaymentStatus;
}

interface AppointmentEditArgs {
  _id: string;
  patientId: string;
  doctorId: string;
  startTime: Date | string;
  endTime: Date | string;
  diagnosis?: string;
}

interface AvailableService {
  _id: Types.ObjectId;
  name: string;
  price: number;
}

const parseAppointmentIntervalInput = (
  startTime: Date | string,
  endTime: Date | string,
) => {
  try {
    return parseAppointmentInterval(startTime, endTime);
  } catch (error) {
    if (error instanceof InvalidAppointmentIntervalError) {
      throw new GraphQLError(error.message, {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    throw error;
  }
};

const mapAppointmentSchedulingError = (error: unknown): GraphQLError | null => {
  if (error instanceof AppointmentScheduleConflictError) {
    return new GraphQLError(error.message, {
      extensions: { code: "APPOINTMENT_CONFLICT" },
    });
  }
  if (error instanceof AppointmentDoctorUnavailableError) {
    return new GraphQLError(error.message, {
      extensions: { code: "NOT_FOUND" },
    });
  }
  if (error instanceof AppointmentNotFoundError) {
    return new GraphQLError(error.message, {
      extensions: { code: "NOT_FOUND" },
    });
  }
  if (error instanceof AppointmentPatientUnavailableError) {
    return new GraphQLError(error.message, {
      extensions: { code: "NOT_FOUND" },
    });
  }
  if (error instanceof AppointmentUpdateForbiddenError) {
    return new GraphQLError(error.message, {
      extensions: { code: "FORBIDDEN" },
    });
  }
  return null;
};

export const snapshotAppointmentServices = (
  serviceIds: string[],
  availableServices: AvailableService[],
) => {
  const servicesById = new Map(
    availableServices.map((service) => [service._id.toString(), service]),
  );
  const services: IAppointmentService[] = serviceIds.map((serviceId) => {
    const service = servicesById.get(serviceId);
    if (
      !service ||
      !Number.isFinite(service.price) ||
      service.price < 0
    ) {
      throw new GraphQLError(
        "Сонгосон үйлчилгээ идэвхгүй, олдсонгүй эсвэл үнэ буруу байна.",
        { extensions: { code: "BAD_USER_INPUT" } },
      );
    }
    return {
      serviceId: service._id,
      name: service.name,
      price: service.price,
    };
  });
  return {
    services,
    totalAmount: services.reduce((total, service) => total + service.price, 0),
  };
};

export const validateAppointmentPaymentDetails = (
  role: string | undefined,
  serviceIds: string[] | undefined,
  totalAmount: number | undefined,
  paymentStatus: PaymentStatus | undefined,
) => {
  const requiresPaymentDetails = role === "ADMIN" || role === "RECEPTION";
  if (
    requiresPaymentDetails &&
    (!serviceIds?.length ||
      totalAmount === undefined ||
      !Number.isFinite(totalAmount) ||
      totalAmount < 0 ||
      !paymentStatus ||
      !["PAID", "UNPAID", "PENDING"].includes(paymentStatus))
  ) {
    throw new GraphQLError(
      "Үйлчилгээ болон төлбөрийн төлөвийг сонгоно уу.",
      { extensions: { code: "BAD_USER_INPUT" } },
    );
  }
  if (
    role === "DOCTOR" &&
    (serviceIds?.length || totalAmount !== undefined || paymentStatus)
  ) {
    throw new GraphQLError(
      "Эмч төлбөрийн мэдээлэл бүртгэх эрхгүй.",
      { extensions: { code: "FORBIDDEN" } },
    );
  }
};

export const validateSubmittedAppointmentTotal = (
  submittedTotalAmount: number | undefined,
  calculatedTotalAmount: number,
) => {
  if (
    submittedTotalAmount === undefined ||
    !Number.isFinite(submittedTotalAmount) ||
    submittedTotalAmount < 0 ||
    Math.abs(submittedTotalAmount - calculatedTotalAmount) > 0.01
  ) {
    throw new GraphQLError(
      "Үйлчилгээний үнэ өөрчлөгдсөн байна. Дахин шалгаад товлоно уу.",
      { extensions: { code: "BAD_USER_INPUT" } },
    );
  }
};

export const normalizeAppointmentDiagnosis = (
  diagnosis: string,
  diagnosisCode?: string,
  diagnosisName?: string,
) => {
  const trimmedDiagnosis = diagnosis.trim();
  const parsed = trimmedDiagnosis.match(
    /^([A-Z]\d{2}(?:\.\d{1,2})?)\s*[—–-]\s*(.+)$/iu,
  );
  const code = diagnosisCode?.trim().toUpperCase() || parsed?.[1]?.toUpperCase();
  const name = diagnosisName?.trim() || parsed?.[2]?.trim() || trimmedDiagnosis;

  if (
    !name ||
    (code && !/^[A-Z]\d{2}(?:\.\d{1,2})?$/.test(code)) ||
    name.length > 500
  ) {
    throw new GraphQLError("Оношийн код эсвэл нэр буруу байна.", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  return {
    diagnosis: code ? `${code} — ${name}` : name,
    diagnosisCode: code,
    diagnosisName: name,
  };
};

export const resolveAppointmentDoctorId = (
  authUser: IContext["authUser"],
  requestedDoctorId: string,
) => {
  if (!authUser) {
    throw new GraphQLError("Authentication required.", {
      extensions: { code: "UNAUTHENTICATED" },
    });
  }
  if (authUser.role !== "DOCTOR") return requestedDoctorId;

  const requestedIdMatchesUser =
    mongoose.Types.ObjectId.isValid(requestedDoctorId) &&
    mongoose.Types.ObjectId.isValid(authUser._id) &&
    new mongoose.Types.ObjectId(requestedDoctorId).equals(
      new mongoose.Types.ObjectId(authUser._id),
    );
  if (!requestedIdMatchesUser) {
    throw new GraphQLError("Doctors may only book appointments under their own account.", {
      extensions: {
        code: "FORBIDDEN",
        http: { status: 403 },
      },
    });
  }
  return authUser._id;
};

export const appointmentMutations = {
  appointmentAdd: async (
    _parent: unknown,
    {
      patientId,
      doctorId,
      startTime,
      endTime,
      diagnosis,
      serviceIds,
      totalAmount: submittedTotalAmount,
      paymentStatus,
    }: AppointmentAddArgs,
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN", "RECEPTION", "DOCTOR");
    const assignedDoctorId = resolveAppointmentDoctorId(
      context.authUser,
      doctorId,
    );
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      throw new GraphQLError("Ирүүлсэн өвчтөний ID-ийн формат буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    if (!mongoose.Types.ObjectId.isValid(assignedDoctorId)) {
      throw new GraphQLError("Эмчийн ID буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }

    const requiresPaymentDetails =
      context.authUser?.role === "ADMIN" ||
      context.authUser?.role === "RECEPTION";
    validateAppointmentPaymentDetails(
      context.authUser?.role,
      serviceIds,
      submittedTotalAmount,
      paymentStatus,
    );
    const submittedServiceIds = serviceIds ?? [];
    if (
      submittedServiceIds.some(
        (id) => !mongoose.Types.ObjectId.isValid(id),
      )
    ) {
      throw new GraphQLError("Сонгосон үйлчилгээний мэдээлэл буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    const selectedServiceIds = submittedServiceIds.map((id) =>
      new mongoose.Types.ObjectId(id).toString(),
    );
    if (new Set(selectedServiceIds).size !== selectedServiceIds.length) {
      throw new GraphQLError("Үйлчилгээ давхар сонгогдсон байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }

    const { startTime: start, endTime: end } = parseAppointmentIntervalInput(
      startTime,
      endTime,
    );
    const today = new Date();

    if (start < today) {
      throw new GraphQLError(
        "Уулзалтын огноо өнгөрсөн цаг хугацаа байж болохгүй!",
        {
          extensions: { code: "BAD_USER_INPUT" },
        },
      );
    }

    try {
      const patientExists = await context.models.Patients.findById(patientId);
      if (!patientExists) {
        throw new GraphQLError(
          "Уулзалт товлох гэж буй өвчтөн системд бүртгэгдээгүй байна.",
          {
            extensions: { code: "NOT_FOUND" },
          },
        );
      }
      const doctor = await context.models.Employees.findOne({
        _id: assignedDoctorId,
        role: "DOCTOR",
      });
      if (!doctor) {
        throw new GraphQLError("Сонгосон эмч олдсонгүй.", {
          extensions: { code: "NOT_FOUND" },
        });
      }

      const selectedServices = selectedServiceIds.length
        ? await context.models.Services.find({
            _id: { $in: selectedServiceIds },
            isActive: true,
          })
        : [];
      const {
        services: serviceSnapshots,
        totalAmount,
      } = snapshotAppointmentServices(selectedServiceIds, selectedServices);
      if (requiresPaymentDetails) {
        validateSubmittedAppointmentTotal(submittedTotalAmount, totalAmount);
      }

      const newAppointment = await context.models.Appointments.createAppointment({
        patientId,
        doctorId: assignedDoctorId,
        startTime: start,
        endTime: end,
        status: "SCHEDULED",
        doctorName:
          context.authUser?.role === "DOCTOR"
            ? context.authUser.name
            : doctor.name,
        diagnosis,
        services: serviceSnapshots,
        totalAmount,
        paymentStatus: paymentStatus ?? "PENDING",
      });

      return newAppointment;
    } catch (error: unknown) {
      if (error instanceof GraphQLError) throw error;
      const schedulingError = mapAppointmentSchedulingError(error);
      if (schedulingError) throw schedulingError;

      console.error("Appointment үүсгэхэд алдаа гарлаа:", error);
      throw new GraphQLError("Уулзалт хадгалахад дотоод алдаа гарлаа.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
  },

  appointmentEdit: async (
    _parent: unknown,
    {
      _id,
      patientId,
      doctorId,
      startTime,
      endTime,
      diagnosis,
    }: AppointmentEditArgs,
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN", "RECEPTION", "DOCTOR");
    if (!mongoose.Types.ObjectId.isValid(_id)) {
      throw new GraphQLError("Ирүүлсэн уулзалтын ID-ийн формат буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    if (!mongoose.Types.ObjectId.isValid(patientId)) {
      throw new GraphQLError("Ирүүлсэн өвчтөний ID-ийн формат буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }

    const assignedDoctorId = resolveAppointmentDoctorId(
      context.authUser,
      doctorId,
    );
    if (!mongoose.Types.ObjectId.isValid(assignedDoctorId)) {
      throw new GraphQLError("Эмчийн ID буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    const { startTime: start, endTime: end } = parseAppointmentIntervalInput(
      startTime,
      endTime,
    );
    if (start < new Date()) {
      throw new GraphQLError(
        "Уулзалтын огноо өнгөрсөн цаг хугацаа байж болохгүй!",
        { extensions: { code: "BAD_USER_INPUT" } },
      );
    }

    try {
      const [patient, doctor] = await Promise.all([
        context.models.Patients.findById(patientId).select("_id"),
        context.models.Employees.findOne({
          _id: assignedDoctorId,
          role: "DOCTOR",
        }),
      ]);
      if (!patient) {
        throw new GraphQLError("Өвчтөн олдсонгүй.", {
          extensions: { code: "NOT_FOUND" },
        });
      }
      if (!doctor) {
        throw new GraphQLError("Сонгосон эмч олдсонгүй.", {
          extensions: { code: "NOT_FOUND" },
        });
      }

      const updatedAppointment =
        await context.models.Appointments.updateAppointment(
          _id,
          {
            patientId,
            doctorId: assignedDoctorId,
            startTime: start,
            endTime: end,
            doctorName:
              context.authUser?.role === "DOCTOR"
                ? context.authUser.name
                : doctor.name,
            ...(diagnosis !== undefined ? { diagnosis } : {}),
          },
          context.authUser?.role === "DOCTOR"
            ? context.authUser._id
            : undefined,
        );
      if (!updatedAppointment) {
        throw new GraphQLError("Ийм ID-тай уулзалт олдсонгүй.", {
          extensions: { code: "NOT_FOUND" },
        });
      }
      return updatedAppointment;
    } catch (error: unknown) {
      if (error instanceof GraphQLError) throw error;
      const schedulingError = mapAppointmentSchedulingError(error);
      if (schedulingError) throw schedulingError;

      console.error("Уулзалт шинэчлэхэд алдаа гарлаа:", error);
      throw new GraphQLError("Уулзалт хадгалахад дотоод алдаа гарлаа.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
  },

  appointmentPaymentStatusUpdate: async (
    _parent: unknown,
    {
      appointmentId,
      paymentStatus,
    }: { appointmentId: string; paymentStatus: PaymentStatus },
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN", "RECEPTION");
    if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
      throw new GraphQLError("Ирүүлсэн уулзалтын ID-ийн формат буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }

    try {
      const updatedAppointment =
        await context.models.Appointments.findByIdAndUpdate(
          appointmentId,
          { $set: { paymentStatus } },
          { new: true },
        );
      if (!updatedAppointment) {
        throw new GraphQLError("Ийм ID-тай уулзалт олдсонгүй.", {
          extensions: { code: "NOT_FOUND" },
        });
      }
      return updatedAppointment;
    } catch (error: unknown) {
      if (error instanceof GraphQLError) throw error;

      console.error("Төлбөрийн төлөв шинэчлэхэд алдаа гарлаа:", error);
      throw new GraphQLError("Төлбөрийн төлөв шинэчлэхэд алдаа гарлаа.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
  },

  appointmentComplete: async (
    _parent: unknown,
    {
      appointmentId,
      diagnosis,
      diagnosisCode,
      diagnosisName,
      examinationNotes,
      symptoms,
      treatment,
    }: {
      appointmentId: string;
      diagnosis: string;
      diagnosisCode?: string;
      diagnosisName?: string;
      examinationNotes?: string;
      symptoms?: string;
      treatment?: string;
    },
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN", "DOCTOR");
    if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
      throw new GraphQLError("Ирүүлсэн уулзалтын ID-ийн формат буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }

    try {
      const currentAppointment = await context.models.Appointments.findById(
        appointmentId,
      );
      if (
        context.authUser?.role === "DOCTOR" &&
        currentAppointment?.doctorId.toString() !== context.authUser._id
      ) {
        throw new GraphQLError("You are not authorized to perform this action.", {
          extensions: { code: "FORBIDDEN" },
        });
      }
      const diagnosisDetails = normalizeAppointmentDiagnosis(
        diagnosis,
        diagnosisCode,
        diagnosisName,
      );
      const updates: {
        status: string;
        diagnosis: string;
        diagnosisCode: string | null;
        diagnosisName: string;
        examinationNotes?: string;
        symptoms?: string;
        treatment?: string;
      } = {
        status: "COMPLETED",
        ...diagnosisDetails,
        diagnosisCode: diagnosisDetails.diagnosisCode ?? null,
      };
      if (examinationNotes !== undefined) updates.examinationNotes = examinationNotes.trim();
      if (symptoms !== undefined) updates.symptoms = symptoms.trim();
      if (treatment !== undefined) updates.treatment = treatment.trim();

      const updatedAppointment = await context.models.Appointments.findByIdAndUpdate(
        appointmentId,
        { $set: updates },
        { new: true },
      );

      if (!updatedAppointment) {
        throw new GraphQLError("Ийм ID-тай уулзалт олдсонгүй.", {
          extensions: { code: "NOT_FOUND" },
        });
      }

      return updatedAppointment;
    } catch (error: unknown) {
      if (error instanceof GraphQLError) throw error;

      console.error("Үзлэг дуусгахад алдаа гарлаа:", error);
      throw new GraphQLError("Үзлэг хадгалахад дотоод алдаа гарлаа.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
  },

  appointmentCancel: async (
    _parent: unknown,
    { appointmentId }: { appointmentId: string },
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN", "RECEPTION", "DOCTOR");
    if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
      throw new GraphQLError("Ирүүлсэн уулзалтын ID-ийн формат буруу байна.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }

    try {
      const currentAppointment = await context.models.Appointments.findById(
        appointmentId,
      );
      if (
        context.authUser?.role === "DOCTOR" &&
        currentAppointment?.doctorId.toString() !== context.authUser._id
      ) {
        throw new GraphQLError("You are not authorized to perform this action.", {
          extensions: { code: "FORBIDDEN" },
        });
      }
      const updatedAppointment =
        await context.models.Appointments.findByIdAndUpdate(
          appointmentId,
          { $set: { status: "CANCELLED" } },
          { new: true },
        );

      if (!updatedAppointment) {
        throw new GraphQLError("Ийм ID-тай уулзалт олдсонгүй.", {
          extensions: { code: "NOT_FOUND" },
        });
      }

      return updatedAppointment;
    } catch (error: unknown) {
      if (error instanceof GraphQLError) throw error;

      console.error("Уулзалт цуцлахад алдаа гарлаа:", error);
      throw new GraphQLError("Уулзалт цуцлахад дотоод алдаа гарлаа.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
  },
};