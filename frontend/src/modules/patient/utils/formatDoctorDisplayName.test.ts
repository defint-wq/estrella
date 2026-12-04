import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDoctorDisplayName } from "./formatDoctorDisplayName";

test("abbreviates the first name field and preserves the second name field", () => {
  assert.equal(
    formatDoctorDisplayName("Хоожин Мөнхцэцэг"),
    "Х. Мөнхцэцэг",
  );
});

test("preserves already formatted and single-part names", () => {
  assert.equal(
    formatDoctorDisplayName("Х. Мөнхцэцэг"),
    "Х. Мөнхцэцэг",
  );
  assert.equal(formatDoctorDisplayName("Мөнхцэцэг"), "Мөнхцэцэг");
  assert.equal(formatDoctorDisplayName("   "), "—");
});
