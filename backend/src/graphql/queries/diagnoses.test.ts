import assert from "node:assert/strict";
import { test } from "node:test";
import { findDiagnoses } from "./diagnoses.js";

test("diagnosis search matches code, Mongolian name, and keywords", () => {
  assert.deepEqual(findDiagnoses("Z01.4").list[0], {
    code: "Z01.4",
    name: "Эмэгтэйчүүдийн ерөнхий үзлэг",
    label: "Z01.4 — Эмэгтэйчүүдийн ерөнхий үзлэг",
  });
  assert.ok(
    findDiagnoses("умайн хүзүү").list.some(({ code }) => code === "N86"),
  );
  assert.ok(findDiagnoses("dysplasia").list.some(({ code }) => code === "N87"));
});

test("diagnosis search paginates results and bounds the requested limit", () => {
  const firstPage = findDiagnoses("", 1, 2);
  const secondPage = findDiagnoses("", 2, 2);

  assert.equal(firstPage.list.length, 2);
  assert.ok(firstPage.totalCount > firstPage.list.length);
  assert.equal(firstPage.pageInfo.hasNextPage, true);
  assert.equal(secondPage.list.length, 2);
  assert.notEqual(firstPage.list[0]?.code, secondPage.list[0]?.code);
  assert.equal(findDiagnoses("", 1, 100).list.length, firstPage.totalCount);
});
