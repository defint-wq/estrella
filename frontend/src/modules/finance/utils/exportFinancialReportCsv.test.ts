import assert from "node:assert/strict";
import { test } from "node:test";
import { createFinancialReportCsv } from "./exportFinancialReportCsv";

test("finance CSV is UTF-8 BOM prefixed, escapes values, and includes a total row", () => {
  const csv = createFinancialReportCsv([
    {
      _id: "appointment-1",
      startTime: "2026-12-03T02:00:00.000Z",
      endTime: "2026-12-03T02:20:00.000Z",
      patientName: 'Бат "Энх"',
      doctorName: "Эмч",
      services: [{ serviceId: "service-1", name: "Үзлэг", price: 12000 }],
      totalAmount: 12000,
      paymentStatus: "PAID",
    },
  ]);

  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"Бат ""Энх"""'));
  assert.ok(csv.includes('"Нийт дүн"'));
  assert.ok(csv.endsWith('"12000"'));
});
