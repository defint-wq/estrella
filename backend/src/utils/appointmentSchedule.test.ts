import assert from "node:assert/strict";
import { test } from "node:test";
import { Types } from "mongoose";
import {
  buildAppointmentConflictFilter,
  InvalidAppointmentIntervalError,
  parseAppointmentInterval,
} from "./appointmentSchedule.js";

test("parses Date and timezone-aware ISO appointment times", () => {
  const interval = parseAppointmentInterval(
    "2026-12-10T09:00:00+08:00",
    new Date("2026-12-10T09:20:00+08:00"),
  );

  assert.equal(interval.startTime.toISOString(), "2026-12-10T01:00:00.000Z");
  assert.equal(interval.endTime.toISOString(), "2026-12-10T01:20:00.000Z");
});

test("rejects invalid or non-positive appointment intervals", () => {
  assert.throws(
    () => parseAppointmentInterval("not-a-date", "2026-12-10T10:00:00Z"),
    InvalidAppointmentIntervalError,
  );
  assert.throws(
    () =>
      parseAppointmentInterval(
        "2026-12-10T10:00:00Z",
        "2026-12-10T10:00:00Z",
      ),
    InvalidAppointmentIntervalError,
  );
});

test("builds an overlap query with the strict interval and self-exclusion filters", () => {
  const doctorId = new Types.ObjectId();
  const appointmentId = new Types.ObjectId();
  const startTime = new Date("2026-12-10T01:00:00Z");
  const endTime = new Date("2026-12-10T01:20:00Z");

  assert.deepEqual(
    buildAppointmentConflictFilter({
      doctorId,
      doctorName: "Эмч",
      startTime,
      endTime,
      excludeAppointmentId: appointmentId,
    }),
    {
      status: { $ne: "CANCELLED" },
      $and: [
        {
          $or: [
            { doctorId },
            { doctorId: null, doctorName: "Эмч" },
          ],
        },
        { startTime: { $lt: endTime } },
        { endTime: { $gt: startTime } },
        { _id: { $ne: appointmentId } },
      ],
    },
  );
});
