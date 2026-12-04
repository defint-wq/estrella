import mongoose, { Model } from "mongoose";
import type { ClientSession, Types } from "mongoose";
import type {
  IAppointment,
  IAppointmentDocument,
} from "../../../@types/Appointment.js";
import type { IModels } from "../../../connectionResolver.js";
import { appointmentSchema } from "../definition/appointment.js";
import {
  AppointmentDoctorUnavailableError,
  AppointmentNotFoundError,
  AppointmentPatientUnavailableError,
  AppointmentScheduleConflictError,
  AppointmentUpdateForbiddenError,
  buildAppointmentConflictFilter,
  parseAppointmentInterval,
} from "../../utils/appointmentSchedule.js";

type AppointmentReschedule = Pick<
  IAppointment,
  "patientId" | "doctorId" | "startTime" | "endTime" | "doctorName"
> &
  Partial<Pick<IAppointment, "diagnosis">>;

export interface IAppointmentModel extends Model<IAppointmentDocument> {
  createAppointment(doc: IAppointment): Promise<IAppointmentDocument>;
  updateAppointment(
    _id: string,
    doc: AppointmentReschedule,
    expectedDoctorId?: string,
  ): Promise<IAppointmentDocument | null>;
  removeAppointment(_id: string): Promise<string>;
}

export const loadAppointmentClass = (model: IModels) => {
  // The transactional write forces concurrent bookings for one doctor to retry.
  const acquireScheduleLocks = async (
    doctorIds: Array<Types.ObjectId | string>,
    targetDoctorId: Types.ObjectId | string,
    session: ClientSession,
  ) => {
    const targetId = targetDoctorId.toString();
    const uniqueDoctorIds = [...new Set(doctorIds.map((id) => id.toString()))]
      .sort();

    for (const id of uniqueDoctorIds) {
      const isTargetDoctor = id === targetId;
      const result = await model.Employees.updateOne(
        {
          _id: new mongoose.Types.ObjectId(id),
          ...(isTargetDoctor ? { role: "DOCTOR" } : {}),
        },
        { $inc: { scheduleRevision: 1 } },
        { session, timestamps: false },
      );
      if (isTargetDoctor && result.matchedCount !== 1) {
        throw new AppointmentDoctorUnavailableError();
      }
    }
  };

  const assertNoConflict = async (
    doctorId: Types.ObjectId | string,
    doctorName: string,
    startTime: Date,
    endTime: Date,
    session: ClientSession,
    excludeAppointmentId?: Types.ObjectId | string,
  ) => {
    const conflict = await model.Appointments.findOne(
      buildAppointmentConflictFilter({
        doctorId,
        doctorName,
        startTime,
        endTime,
        excludeAppointmentId,
      }),
    )
      .select("_id")
      .session(session)
      .lean();

    if (conflict) throw new AppointmentScheduleConflictError();
  };

  class Appointment {
    // 1. Уулзалт үүсгэх ба өвчтөний түүх рүү холбох
    public static async createAppointment(doc: IAppointment) {
      const { startTime, endTime } = parseAppointmentInterval(
        doc.startTime,
        doc.endTime,
      );
      const session = await mongoose.startSession();
      let createdAppointment: IAppointmentDocument | null = null;
      try {
        await session.withTransaction(async () => {
          await acquireScheduleLocks([doc.doctorId], doc.doctorId, session);
          await assertNoConflict(
            doc.doctorId,
            doc.doctorName,
            startTime,
            endTime,
            session,
          );
          const [appointment] = await model.Appointments.create(
            [{ ...doc, startTime, endTime }],
            { session },
          );
          const patientUpdate = await model.Patients.updateOne(
            { _id: doc.patientId },
            { $addToSet: { appointments: appointment._id } },
            { session },
          );
          if (patientUpdate.matchedCount !== 1) {
            throw new AppointmentPatientUnavailableError();
          }
          createdAppointment = appointment;
        });
        if (!createdAppointment) {
          throw new Error("Appointment transaction completed without a result");
        }
        return createdAppointment;
      } finally {
        await session.endSession();
      }
    }

    // 2. Уулзалт засах
    public static async updateAppointment(
      _id: string,
      doc: AppointmentReschedule,
      expectedDoctorId?: string,
    ) {
      const { startTime, endTime } = parseAppointmentInterval(
        doc.startTime,
        doc.endTime,
      );
      const session = await mongoose.startSession();
      let updatedAppointment: IAppointmentDocument | null = null;
      try {
        await session.withTransaction(async () => {
          const currentAppointment = await model.Appointments.findById(_id)
            .session(session);
          if (!currentAppointment) throw new AppointmentNotFoundError();
          if (
            expectedDoctorId &&
            currentAppointment.doctorId?.toString() !== expectedDoctorId
          ) {
            throw new AppointmentUpdateForbiddenError();
          }

          await acquireScheduleLocks(
            currentAppointment.doctorId
              ? [currentAppointment.doctorId, doc.doctorId]
              : [doc.doctorId],
            doc.doctorId,
            session,
          );

          if (currentAppointment.status !== "CANCELLED") {
            await assertNoConflict(
              doc.doctorId,
              doc.doctorName,
              startTime,
              endTime,
              session,
              _id,
            );
          }

          if (
            currentAppointment.patientId.toString() !== doc.patientId.toString()
          ) {
            const patientUpdate = await model.Patients.updateOne(
              { _id: doc.patientId },
              { $addToSet: { appointments: currentAppointment._id } },
              { session },
            );
            if (patientUpdate.matchedCount !== 1) {
              throw new AppointmentPatientUnavailableError();
            }
            await model.Patients.updateOne(
              { _id: currentAppointment.patientId },
              { $pull: { appointments: currentAppointment._id } },
              { session },
            );
          }

          updatedAppointment = await model.Appointments.findOneAndUpdate(
            {
              _id,
              ...(expectedDoctorId
                ? { doctorId: expectedDoctorId }
                : {}),
            },
            { $set: { ...doc, startTime, endTime } },
            { new: true, session, runValidators: true },
          );
          if (!updatedAppointment) throw new AppointmentNotFoundError();
        });
        return updatedAppointment;
      } finally {
        await session.endSession();
      }
    }

    // 3. Уулзалт устгах ба өвчтөний түүхээс хасах
    public static async removeAppointment(_id: string) {
      const session = await mongoose.startSession();
      session.startTransaction();
      try {
        const appointment =
          await model.Appointments.findById(_id).session(session);
        if (!appointment) throw new Error("Appointment not found");

        await model.Patients.findByIdAndUpdate(
          appointment.patientId,
          {
            $pull: { appointments: _id },
          },
          { session },
        );

        await model.Appointments.deleteOne({ _id }, { session });

        await session.commitTransaction();
        return "Deleted successfully!!!";
      } catch (error) {
        await session.abortTransaction();
        throw error;
      } finally {
        session.endSession();
      }
    }
  }

  appointmentSchema.loadClass(Appointment);
  return mongoose.model<IAppointmentDocument, IAppointmentModel>(
    "Appointments",
    appointmentSchema,
  );
};
