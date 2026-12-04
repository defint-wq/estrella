import assert from "node:assert/strict";
import { test } from "node:test";
import { Types } from "mongoose";
import { GraphQLError } from "graphql";
import {
  resolveAppointmentDoctorId,
  normalizeAppointmentDiagnosis,
  snapshotAppointmentServices,
  validateAppointmentPaymentDetails,
  validateSubmittedAppointmentTotal,
} from "./appointments.js";

test("a doctor may only book under their authenticated doctor ID", () => {
  const doctorId = new Types.ObjectId().toString();
  const otherDoctorId = new Types.ObjectId().toString();
  const user = {
    _id: doctorId,
    username: "doctor",
    name: "Current Doctor",
    role: "DOCTOR" as const,
  };

  assert.equal(resolveAppointmentDoctorId(user, doctorId), doctorId);

  let error: unknown;
  try {
    resolveAppointmentDoctorId(user, otherDoctorId);
  } catch (cause) {
    error = cause;
  }
  assert.ok(error instanceof GraphQLError);
  assert.equal(error.extensions.code, "FORBIDDEN");
  const http = error.extensions.http;
  assert.ok(typeof http === "object" && http !== null && "status" in http);
  assert.equal(http.status, 403);
});

test("appointment totals are calculated from server-selected service prices", () => {
  const firstServiceId = new Types.ObjectId();
  const secondServiceId = new Types.ObjectId();
  const result = snapshotAppointmentServices(
    [firstServiceId.toString(), secondServiceId.toString()],
    [
      { _id: firstServiceId, name: "Үзлэг", price: 25000 },
      { _id: secondServiceId, name: "ЭХО оношилгоо", price: 40000 },
    ],
  );

  assert.equal(result.totalAmount, 65000);
  assert.deepEqual(
    result.services.map(({ name }) => name),
    ["Үзлэг", "ЭХО оношилгоо"],
  );
});

test("appointment booking rejects unavailable service IDs", () => {
  const serviceId = new Types.ObjectId().toString();

  assert.throws(
    () => snapshotAppointmentServices([serviceId], []),
    (error: unknown) =>
      error instanceof GraphQLError &&
      error.extensions.code === "BAD_USER_INPUT",
  );
});

test("reception appointment booking requires services and a payment status", () => {
  assert.throws(
    () =>
      validateAppointmentPaymentDetails(
        "RECEPTION",
        ["service-id"],
        25000,
        undefined,
      ),
    (error: unknown) =>
      error instanceof GraphQLError &&
      error.extensions.code === "BAD_USER_INPUT",
  );
  assert.doesNotThrow(() =>
    validateAppointmentPaymentDetails(
      "RECEPTION",
      ["service-id"],
      25000,
      "UNPAID",
    ),
  );
});

test("appointment booking rejects a client total that differs from database prices", () => {
  assert.throws(
    () => validateSubmittedAppointmentTotal(24000, 25000),
    (error: unknown) =>
      error instanceof GraphQLError &&
      error.extensions.code === "BAD_USER_INPUT",
  );
  assert.doesNotThrow(() => validateSubmittedAppointmentTotal(25000, 25000));
});

test("appointment completion stores diagnosis code, name, and combined label", () => {
  assert.deepEqual(
    normalizeAppointmentDiagnosis(
      "Z01.4 — Эмэгтэйчүүдийн ерөнхий үзлэг",
      "Z01.4",
      "Эмэгтэйчүүдийн ерөнхий үзлэг",
    ),
    {
      diagnosis: "Z01.4 — Эмэгтэйчүүдийн ерөнхий үзлэг",
      diagnosisCode: "Z01.4",
      diagnosisName: "Эмэгтэйчүүдийн ерөнхий үзлэг",
    },
  );
});

test("appointment completion keeps legacy free-text diagnoses and extracts an entered code", () => {
  assert.deepEqual(normalizeAppointmentDiagnosis("Зөвлөгөө, хяналт"), {
    diagnosis: "Зөвлөгөө, хяналт",
    diagnosisCode: undefined,
    diagnosisName: "Зөвлөгөө, хяналт",
  });
  assert.deepEqual(normalizeAppointmentDiagnosis("N87 — Умайн хүзүүний дисплази"), {
    diagnosis: "N87 — Умайн хүзүүний дисплази",
    diagnosisCode: "N87",
    diagnosisName: "Умайн хүзүүний дисплази",
  });
});
