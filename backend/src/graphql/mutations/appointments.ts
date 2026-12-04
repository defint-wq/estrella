import { GraphQLError } from "graphql";
import mongoose from "mongoose";
import type { Types } from "mongoose";
import type {
  IAppointmentService,
  PaymentStatus,
} from "../../../@types/Appointment.js";
import { IContext } from "../../../connectionResolver.js"; // 👈 .js өргөтгөл нэмэв
import { requireRoles } from "../../auth/session.js";

interface AppointmentAddArgs {
  patientId: string;
  doctorId: string;
  startTime: string;
  endTime: string;
  diagnosis?: string;
  serviceIds?: string[];
  totalAmount?: number;
  paymentStatus?: PaymentStatus;
}

interface AvailableService {
  _id: Types.ObjectId;
  name: string;
  price: number;
}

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

    const start = new Date(startTime);
    const end = new Date(endTime);
    const today = new Date();

    if (start < today || end < today) {
      throw new GraphQLError(
        "Уулзалтын огноо өнгөрсөн цаг хугацаа байж болохгүй!",
        {
          extensions: { code: "BAD_USER_INPUT" },
        },
      );
    }

    if (start >= end) {
      throw new GraphQLError(
        "Уулзалтын эхлэх цаг дуусах цагаас өмнө байх ёстой!",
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

      const newAppointment = await context.models.Appointments.create({
        patientId,
        doctorId: assignedDoctorId,
        startTime,
        endTime,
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

      await context.models.Patients.findByIdAndUpdate(patientId, {
        $push: { appointments: newAppointment._id },
      });

      return newAppointment;
    } catch (error: unknown) {
      if (error instanceof GraphQLError) throw error;

      console.error("Appointment үүсгэхэд алдаа гарлаа:", error);
      throw new GraphQLError("Уулзалт хадгалахад дотоод алдаа гарлаа.", {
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