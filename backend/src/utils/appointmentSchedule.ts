import { Types } from "mongoose";

export class InvalidAppointmentIntervalError extends Error {
  constructor() {
    super("Уулзалтын эхлэх, дуусах цаг буруу байна.");
    this.name = "InvalidAppointmentIntervalError";
  }
}

export class AppointmentScheduleConflictError extends Error {
  constructor() {
    super("Энэ цаг дээр давхцсан захиалга байна.");
    this.name = "AppointmentScheduleConflictError";
  }
}

export class AppointmentDoctorUnavailableError extends Error {
  constructor() {
    super("Сонгосон эмч олдсонгүй.");
    this.name = "AppointmentDoctorUnavailableError";
  }
}

export class AppointmentNotFoundError extends Error {
  constructor() {
    super("Ийм ID-тай уулзалт олдсонгүй.");
    this.name = "AppointmentNotFoundError";
  }
}

export class AppointmentPatientUnavailableError extends Error {
  constructor() {
    super("Өвчтөн олдсонгүй.");
    this.name = "AppointmentPatientUnavailableError";
  }
}

export class AppointmentUpdateForbiddenError extends Error {
  constructor() {
    super("You are not authorized to update this appointment.");
    this.name = "AppointmentUpdateForbiddenError";
  }
}

export interface AppointmentInterval {
  startTime: Date;
  endTime: Date;
}

export const parseAppointmentInterval = (
  startValue: Date | string,
  endValue: Date | string,
): AppointmentInterval => {
  const startTime =
    startValue instanceof Date ? new Date(startValue.getTime()) : new Date(startValue);
  const endTime =
    endValue instanceof Date ? new Date(endValue.getTime()) : new Date(endValue);

  if (
    !Number.isFinite(startTime.getTime()) ||
    !Number.isFinite(endTime.getTime()) ||
    startTime >= endTime
  ) {
    throw new InvalidAppointmentIntervalError();
  }

  return { startTime, endTime };
};

export const buildAppointmentConflictFilter = ({
  doctorId,
  doctorName,
  startTime,
  endTime,
  excludeAppointmentId,
}: AppointmentInterval & {
  doctorId: Types.ObjectId | string;
  doctorName: string;
  excludeAppointmentId?: Types.ObjectId | string;
}) => ({
  status: { $ne: "CANCELLED" as const },
  $and: [
    {
      $or: [
        { doctorId },
        { doctorId: null, doctorName },
      ],
    },
    { startTime: { $lt: endTime } },
    { endTime: { $gt: startTime } },
    ...(excludeAppointmentId
      ? [{ _id: { $ne: excludeAppointmentId } }]
      : []),
  ],
});
