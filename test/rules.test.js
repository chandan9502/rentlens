import test from "node:test";
import assert from "node:assert/strict";
import { check, addMonths, parseDate, startsPeriod, earliestStart } from "../site/rules.js";

const base = {
  tenancyStart: "2025-03-05", frequency: "monthly", method: "section13",
  received: "2026-06-01", newStart: "2026-08-05", currentRent: "1000", newRent: "1080",
};
const ids = (r) => r.checks.filter((c) => !c.ok).map((c) => c.id);

test("a correct notice passes every check", () => {
  const r = check(base);
  assert.equal(r.verdict, "valid");
  assert.deepEqual(ids(r), []);
  assert.equal(r.summary.percent, 8);
  assert.equal(r.summary.extraPerYear, 960);
});

test("less than two months' notice fails", () => {
  const r = check({ ...base, received: "2026-06-10" });
  assert.deepEqual(ids(r), ["notice"]);
});

test("exactly two months' notice passes", () => {
  assert.equal(check({ ...base, received: "2026-06-05" }).verdict, "valid");
});

test("an increase in the first year fails", () => {
  const r = check({ ...base, tenancyStart: "2026-01-05" });
  assert.deepEqual(ids(r), ["first-year"]);
});

test("a second increase within a year fails", () => {
  const r = check({ ...base, lastIncrease: "2026-01-05" });
  assert.deepEqual(ids(r), ["once-a-year"]);
});

test("a start date mid-period fails", () => {
  assert.deepEqual(ids(check({ ...base, newStart: "2026-08-10" })), ["period"]);
});

test("rent review clauses and letters are not section 13 notices", () => {
  for (const method of ["clause", "letter", "agreement"]) {
    assert.deepEqual(ids(check({ ...base, method })), ["route"]);
  }
});

test("notices before 1 May 2026 follow the old rules", () => {
  assert.equal(check({ ...base, received: "2026-04-20" }).verdict, "old-rules");
});

test("missing or impossible dates are incomplete", () => {
  assert.equal(check({ ...base, received: "" }).verdict, "incomplete");
  assert.equal(check({ ...base, newStart: "2026-02-30" }).verdict, "incomplete");
});

test("month ends clamp correctly", () => {
  assert.equal(addMonths(parseDate("2026-12-31"), 2).toISOString().slice(0, 10), "2027-02-28");
  assert.ok(startsPeriod(parseDate("2026-02-28"), parseDate("2025-01-31"), "monthly"));
  assert.ok(!startsPeriod(parseDate("2026-02-27"), parseDate("2025-01-31"), "monthly"));
});

test("weekly tenancies use the same weekday", () => {
  const w = { ...base, tenancyStart: "2025-03-03", frequency: "weekly", newStart: "2026-08-03" };
  assert.equal(check(w).verdict, "valid");
  assert.deepEqual(ids(check({ ...w, newStart: "2026-08-04" })), ["period"]);
  assert.equal(check(w).summary.extraPerYear, 80 * 52);
});

test("earliest lawful start respects every rule", () => {
  const d = earliestStart({ tenancyStart: parseDate("2026-03-05"), received: parseDate("2026-06-10"), frequency: "monthly" });
  assert.equal(d.toISOString().slice(0, 10), "2027-03-05");
});
