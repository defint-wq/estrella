import assert from "node:assert/strict";
import { test } from "node:test";
import { formatStaffName } from "./formatStaffName";

test("abbreviates the first name part and preserves the remaining name", () => {
  assert.equal(formatStaffName("Хоожин Мөнхцэцэг"), "Х. Мөнхцэцэг");
  assert.equal(formatStaffName("  Энхбат   Баттамир "), "Э. Баттамир");
});

test("preserves already abbreviated and single-part names", () => {
  assert.equal(formatStaffName("Х. Мөнхцэцэг"), "Х. Мөнхцэцэг");
  assert.equal(formatStaffName("Мөнхцэцэг"), "Мөнхцэцэг");
});

test("returns a safe placeholder for missing names", () => {
  assert.equal(formatStaffName("   "), "—");
  assert.equal(formatStaffName(null), "—");
  assert.equal(formatStaffName(undefined), "—");
});
