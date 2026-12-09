import { check, fmt } from "./rules.js";

const form = document.getElementById("form");
const out = document.getElementById("result");
const money = (n) => n.toLocaleString("en-GB", { style: "currency", currency: "GBP" });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function render() {
  const data = Object.fromEntries(new FormData(form));
  const r = check(data);
  if (r.verdict === "incomplete") {
    out.innerHTML = `<p class="hint">Fill in the dates and both rents to see the result.</p>`;
    return;
  }
  const s = r.summary;
  const per = data.frequency === "weekly" ? "week" : "month";
  const facts = `<p class="facts">An increase of <strong>${money(s.increase)} a ${per}</strong> (${s.percent.toFixed(1)}%), or <strong>${money(s.extraPerYear)} a year</strong>.</p>`;
  if (r.verdict === "old-rules") {
    out.innerHTML = `<div class="verdict warn"><h2>Older rules apply</h2><p>You received this notice before 1 May 2026, so the rules in force before the Renters' Rights Act apply. Check <a href="https://england.shelter.org.uk/housing_advice/private_renting/rent_increases">Shelter's guide</a> or ask Citizens Advice.</p></div>${facts}`;
    return;
  }
  const ok = r.verdict === "valid";
  const items = r.checks.map((c) => `<li class="${c.ok ? "pass" : "fail"}"><span aria-hidden="true">${c.ok ? "✓" : "✗"}</span><div><strong>${esc(c.title)}</strong><span class="sr">${c.ok ? " (passes)" : " (fails)"}</span><p>${esc(c.detail)}</p></div></li>`).join("");
  const next = ok
    ? `<p>If you think the new rent is more than similar homes nearby, you can ask the First-tier Tribunal to set the rent. Apply before ${fmt(new Date(data.newStart + "T00:00:00Z"))}.</p>`
    : `<p>Based on what you entered, you do not have to pay the new rent from that date. You could reply to your landlord in writing, pointing out the problem. The earliest the rent could lawfully go up, with a correct notice given today's facts, is <strong>${fmt(s.earliest)}</strong>${data.method === "section13" ? "" : ", and only with a section 13 notice"}.</p><p>Keep paying your current rent, and get advice from <a href="https://england.shelter.org.uk/housing_advice/private_renting/rent_increases">Shelter</a> or <a href="https://www.citizensadvice.org.uk/housing/">Citizens Advice</a> if your landlord disagrees.</p>`;
  out.innerHTML = `<div class="verdict ${ok ? "good" : "bad"}"><h2>${ok ? "This increase appears to follow the rules" : "This increase does not appear to follow the rules"}</h2></div>${facts}<ul class="checks">${items}</ul><div class="next"><h3>What you can do</h3>${next}</div>`;
}

form.addEventListener("input", render);
render();
