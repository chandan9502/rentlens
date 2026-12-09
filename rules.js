// RentLens rules: checks a private rent increase in England against the
// section 13 rules that apply from 1 May 2026 (Renters' Rights Act 2025).
// Pure functions, no dependencies, used by the web page and the tests.

export const COMMENCEMENT = "2026-05-01";
const DAY = 86400000;

export function parseDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return null;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 ? t : null;
}

export function fmt(date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

const lastDay = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

/** Add calendar months; a day past the end of the month clamps to its last day. */
export function addMonths(date, n) {
  const y = date.getUTCFullYear(), m = date.getUTCMonth() + n;
  const ty = y + Math.floor(m / 12), tm = ((m % 12) + 12) % 12;
  return new Date(Date.UTC(ty, tm, Math.min(date.getUTCDate(), lastDay(ty, tm))));
}

export const addDays = (date, n) => new Date(date.getTime() + n * DAY);

/** Is `date` the first day of a rental period for a tenancy that began on `start`? */
export function startsPeriod(date, start, frequency) {
  if (frequency === "weekly") return Math.round((date - start) / DAY) % 7 === 0;
  const want = Math.min(start.getUTCDate(), lastDay(date.getUTCFullYear(), date.getUTCMonth()));
  return date.getUTCDate() === want;
}

/** The earliest date a new rent could lawfully start, given the facts. */
export function earliestStart({ tenancyStart, received, lastIncrease, frequency }) {
  let d = addMonths(received, 2);
  for (const floor of [addDays(tenancyStart, 364), lastIncrease && addDays(lastIncrease, 364)]) {
    if (floor && floor > d) d = floor;
  }
  for (let i = 0; i < 40 && !startsPeriod(d, tenancyStart, frequency); i++) d = addDays(d, 1);
  return d;
}

/**
 * Check a rent increase. Returns { verdict, checks[], summary }.
 * verdict: "valid" (no problems found), "invalid" (at least one rule failed),
 * "old-rules" (notice given before 1 May 2026) or "incomplete".
 */
export function check(input) {
  const tenancyStart = parseDate(input.tenancyStart);
  const received = parseDate(input.received);
  const newStart = parseDate(input.newStart);
  const lastIncrease = input.lastIncrease ? parseDate(input.lastIncrease) : null;
  const frequency = input.frequency === "weekly" ? "weekly" : "monthly";
  const current = Number(input.currentRent), proposed = Number(input.newRent);

  if (!tenancyStart || !received || !newStart || !(current > 0) || !(proposed > 0)) {
    return { verdict: "incomplete", checks: [], summary: null };
  }
  if (input.lastIncrease && !lastIncrease) return { verdict: "incomplete", checks: [], summary: null };

  const perYear = frequency === "weekly" ? 52 : 12;
  const summary = {
    increase: proposed - current,
    percent: ((proposed - current) / current) * 100,
    extraPerYear: (proposed - current) * perYear,
    earliest: earliestStart({ tenancyStart, received, lastIncrease, frequency }),
  };

  if (received < parseDate(COMMENCEMENT)) return { verdict: "old-rules", checks: [], summary };

  const checks = [];
  const add = (id, ok, title, detail) => checks.push({ id, ok, title, detail });

  add("route", input.method === "section13",
    "Uses a section 13 notice",
    input.method === "section13"
      ? "A section 13 notice is the only lawful way to raise the rent of an assured tenancy from 1 May 2026."
      : {
          clause: "Rent review clauses in tenancy agreements no longer have any effect. Your landlord has to serve a section 13 notice instead.",
          agreement: "Agreeing a new rent informally, or signing a new agreement, does not replace the section 13 process. Your landlord has to serve a section 13 notice.",
          letter: "A letter, email or message is not enough. Your landlord has to serve a section 13 notice in the prescribed form.",
        }[input.method] || "Your landlord has to serve a section 13 notice.");

  if (proposed <= current) {
    add("rise", false, "Is actually an increase", "The new rent is not higher than the current rent, so there is nothing to check.");
  }

  const twoMonths = addMonths(received, 2);
  add("notice", newStart >= twoMonths,
    "Gives at least two months' notice",
    newStart >= twoMonths
      ? `You received the notice on ${fmt(received)}, so the new rent could start from ${fmt(twoMonths)}. It starts on ${fmt(newStart)}.`
      : `You received the notice on ${fmt(received)}. Two months from then is ${fmt(twoMonths)}, but the new rent is due to start on ${fmt(newStart)}.`);

  const firstYear = addDays(tenancyStart, 364);
  add("first-year", newStart >= firstYear,
    "Not in the first year of the tenancy",
    newStart >= firstYear
      ? `Your tenancy started on ${fmt(tenancyStart)}; the new rent starts more than a year (52 weeks) later.`
      : `Your tenancy started on ${fmt(tenancyStart)}. A section 13 increase cannot take effect until 52 weeks later, ${fmt(firstYear)}.`);

  if (lastIncrease) {
    const nextAllowed = addDays(lastIncrease, 364);
    add("once-a-year", newStart >= nextAllowed,
      "No more than once a year",
      newStart >= nextAllowed
        ? `Your last increase took effect on ${fmt(lastIncrease)}, more than 52 weeks before this one.`
        : `Your last increase took effect on ${fmt(lastIncrease)}. The next one cannot take effect before ${fmt(nextAllowed)}.`);
  }

  const periodOk = startsPeriod(newStart, tenancyStart, frequency);
  add("period", periodOk,
    "Starts at the beginning of a rental period",
    periodOk
      ? `${fmt(newStart)} is the first day of one of your rental periods.`
      : frequency === "weekly"
        ? `Your weekly periods start on a ${tenancyStart.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })}, but the new rent starts on a ${newStart.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })}.`
        : `Your monthly periods start on day ${tenancyStart.getUTCDate()} of the month, but the new rent starts on day ${newStart.getUTCDate()}.`);

  return { verdict: checks.every((c) => c.ok) ? "valid" : "invalid", checks, summary };
}
