import assert from "node:assert/strict";
import { test } from "node:test";
import { GraphQLError } from "graphql";
import { Types } from "mongoose";
import type { IContext } from "../../../connectionResolver.js";
import { financialReportQueries } from "./financialReport.js";

test("financial report applies date, payment, patient, doctor, and service filters", async () => {
  const patientId = new Types.ObjectId();
  const patientSearchFilter: Record<string, unknown>[] = [];
  let appointmentFilter: Record<string, unknown> = {};
  const appointment = {
    _id: new Types.ObjectId(),
    patientId,
    startTime: new Date("2026-12-02T03:00:00.000Z"),
    endTime: new Date("2026-12-02T03:20:00.000Z"),
    doctorName: "Эмч",
    services: [{ serviceId: new Types.ObjectId(), name: "ЭХО", price: 25000 }],
    totalAmount: 25000,
    paymentStatus: "PAID" as const,
  };
  const context = {
    authUser: {
      _id: new Types.ObjectId().toString(),
      username: "reception",
      name: "Reception",
      role: "RECEPTION" as const,
    },
    models: {
      Patients: {
        find: (filter: Record<string, unknown>) => {
          patientSearchFilter.push(filter);
          const isSearch = Array.isArray(filter.$and);
          return {
            select: () => ({
              lean: async () =>
                isSearch
                  ? [{ _id: patientId }]
                  : [{ _id: patientId, firstName: "Энх", lastName: "Бат" }],
            }),
          };
        },
      },
      Appointments: {
        find: (filter: Record<string, unknown>) => {
          appointmentFilter = filter;
          return {
            sort: () => ({ lean: async () => [appointment] }),
          };
        },
      },
    },
  } as unknown as IContext;

  const result = await financialReportQueries.financialReport(
    null,
    {
      startDate: new Date("2026-12-01T00:00:00.000Z"),
      endDate: new Date("2026-12-03T00:00:00.000Z"),
      paymentStatus: "PAID",
      search: "ЭХО",
    },
    context,
  );

  assert.equal(patientSearchFilter.length, 2);
  assert.deepEqual(appointmentFilter.startTime, {
    $gte: new Date("2026-12-01T00:00:00.000Z"),
    $lte: new Date("2026-12-03T00:00:00.000Z"),
  });
  assert.equal(appointmentFilter.paymentStatus, "PAID");
  const searchConditions = appointmentFilter.$or as Array<
    Record<string, unknown>
  >;
  assert.equal((searchConditions[0].doctorName as RegExp).source, "ЭХО");
  assert.equal(
    (searchConditions[1]["services.name"] as RegExp).test("ЭХО"),
    true,
  );
  assert.deepEqual(
    (searchConditions[2].patientId as { $in: Types.ObjectId[] }).$in,
    [patientId],
  );
  assert.equal(result[0].patientName, "Бат Энх");
});

test("financial report is restricted to Admin and Reception", async () => {
  const context = {
    authUser: {
      _id: new Types.ObjectId().toString(),
      username: "doctor",
      name: "Doctor",
      role: "DOCTOR" as const,
    },
    models: {},
  } as unknown as IContext;

  await assert.rejects(
    financialReportQueries.financialReport(null, {}, context),
    (error: unknown) =>
      error instanceof GraphQLError &&
      error.extensions.code === "FORBIDDEN",
  );
});
