import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMongolianRegister } from "./employeeRegistration.js";

test("parses a 1900s birth date, gender, and age before the birthday", () => {
  const parsed = parseMongolianRegister(
    "УБ95051214",
    new Date(2026, 4, 11),
  );

  assert.ok(parsed);
  assert.equal(parsed.dateOfBirthText, "1995-05-12");
  assert.equal(parsed.age, 30);
  assert.equal(parsed.gender, "MALE");
});

test("parses a 2000s encoded month and normalizes lowercase letters", () => {
  const parsed = parseMongolianRegister(
    "аа02251228",
    new Date(2026, 11, 3),
  );

  assert.ok(parsed);
  assert.equal(parsed.registerNumber, "АА02251228");
  assert.equal(parsed.dateOfBirthText, "2002-05-12");
  assert.equal(parsed.age, 24);
  assert.equal(parsed.gender, "FEMALE");
});

test("rejects impossible dates and months", () => {
  assert.equal(
    parseMongolianRegister("УБ00023014", new Date(2026, 11, 3)),
    null,
  );
  assert.equal(
    parseMongolianRegister("УБ95131214", new Date(2026, 11, 3)),
    null,
  );
  assert.equal(
    parseMongolianRegister("УБ95201214", new Date(2026, 11, 3)),
    null,
  );
});

test("rejects invalid length, non-Mongolian letters, and future dates", () => {
  assert.equal(
    parseMongolianRegister(" УБ95051214", new Date(2026, 11, 3)),
    null,
  );
  assert.equal(
    parseMongolianRegister("AB95051214", new Date(2026, 11, 3)),
    null,
  );
  assert.equal(
    parseMongolianRegister("УБ30251214", new Date(2026, 11, 3)),
    null,
  );
});
