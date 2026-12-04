import { GraphQLError } from "graphql";
import type { PaymentStatus } from "../../../@types/Appointment.js";
import type { IContext } from "../../../connectionResolver.js";
import { requireRoles } from "../../auth/session.js";
import {
  createPatientSearchFilter,
  createSearchRegex,
} from "../../utils/search.js";

interface FinancialReportArgs {
  startDate?: Date | string | null;
  endDate?: Date | string | null;
  paymentStatus?: PaymentStatus | null;
  search?: string | null;
}

const parseDate = (value: Date | string | null | undefined, label: string) => {
  if (value == null) return undefined;
  const parsed = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(parsed.getTime())) {
    throw new GraphQLError(`${label} огноо буруу байна.`, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }
  return parsed;
};

export const financialReportQueries = {
  financialReport: async (
    _root: unknown,
    args: FinancialReportArgs,
    context: IContext,
  ) => {
    requireRoles(context.authUser, "ADMIN", "RECEPTION");

    const startDate = parseDate(args.startDate, "Эхлэх");
    const endDate = parseDate(args.endDate, "Дуусах");
    if (startDate && endDate && startDate > endDate) {
      throw new GraphQLError("Эхлэх огноо дуусах огнооноос хойш байж болохгүй.", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }

    const appointmentFilter: Record<string, unknown> = {};
    const dateFilter: { $gte?: Date; $lte?: Date } = {};
    if (startDate) dateFilter.$gte = startDate;
    if (endDate) dateFilter.$lte = endDate;
    if (startDate || endDate) appointmentFilter.startTime = dateFilter;
    if (args.paymentStatus) {
      appointmentFilter.paymentStatus = args.paymentStatus;
    }

    const searchRegex = createSearchRegex(args.search ?? undefined);
    if (searchRegex) {
      try {
        const matchingPatients = await context.models.Patients.find(
          createPatientSearchFilter(args.search ?? undefined),
        )
          .select("_id")
          .lean();
        appointmentFilter.$or = [
          { doctorName: searchRegex },
          { "services.name": searchRegex },
          { patientId: { $in: matchingPatients.map(({ _id }) => _id) } },
        ];
      } catch (error) {
        console.error("Financial report patient search failed:", error);
        throw new GraphQLError("Санхүүгийн тайлан хайхад алдаа гарлаа.", {
          extensions: { code: "INTERNAL_SERVER_ERROR" },
        });
      }
    }

    try {
      const appointments = await context.models.Appointments.find(
        appointmentFilter,
      )
        .sort({ startTime: -1 })
        .lean();
      const patientIds = appointments.map(
        ({ patientId }) => patientId,
      );
      const patients = patientIds.length
        ? await context.models.Patients.find({ _id: { $in: patientIds } })
            .select("firstName lastName")
            .lean()
        : [];
      const patientsById = new Map(
        patients.map((patient) => [patient._id.toString(), patient]),
      );

      return appointments.map((appointment) => {
        const patient = patientsById.get(appointment.patientId.toString());
        return {
          ...appointment,
          patientName: patient
            ? `${patient.lastName} ${patient.firstName}`.trim()
            : "—",
          services: appointment.services ?? [],
          totalAmount: appointment.totalAmount ?? 0,
          paymentStatus: appointment.paymentStatus ?? null,
        };
      });
    } catch (error) {
      console.error("Financial report query failed:", error);
      throw new GraphQLError("Санхүүгийн тайлан авахад алдаа гарлаа.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
  },
};
