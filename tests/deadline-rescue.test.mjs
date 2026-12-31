// Run: node tests/deadline-rescue.test.mjs
// Loads the inline script from index.html with a minimal DOM stub and
// checks the date parser and the daily-plan allocator.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

class El {
  constructor() {
    this.children = []; this.style = {}; this.value = "2";
    this.textContent = ""; this.className = ""; this._qs = {};
  }
  set innerHTML(v) { this._html = v; if (!v) this.children = []; }
  get innerHTML() { return this._html ?? ""; }
  appendChild(c) { this.children.push(c); return c; }
  append(...cs) { this.children.push(...cs); }
  querySelector(sel) { return (this._qs[sel] ??= new El()); }
}
const byId = {};
const document = {
  getElementById: id => (byId[id] ??= new El()),
  createElement: () => new El(),
  createTextNode: text => ({ text }),
};
const context = vm.createContext({
  document, console, setTimeout,
  localStorage: { getItem: () => null, setItem: () => {} },
  navigator: {}, URL, Blob: class {},
});
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
vm.runInContext(
  script + "\n;globalThis.__dr = { parseDate, buildDailyPlan, estimateHours };",
  context);
const { parseDate, buildDailyPlan, estimateHours } = context.__dr;

const iso = d => d && `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const thu = new Date(2026, 11, 31); // Thursday 2026-12-31

// Weekday semantics: coming vs this week vs next week.
assert.equal(iso(parseDate("周五交作业", thu)), "2027-1-1");
assert.equal(iso(parseDate("下周五交作业", thu)), "2027-1-8");
assert.equal(iso(parseDate("下星期一开会", thu)), "2027-1-4");
assert.equal(iso(parseDate("本周四交作业", thu)), "2026-12-31");
assert.equal(iso(parseDate("星期一交作业", thu)), "2027-1-4");
assert.equal(iso(parseDate("quiz next Friday", thu)), "2027-1-1");
assert.equal(iso(parseDate("quiz next Friday", new Date(2027, 0, 1))), "2027-1-8");
assert.equal(iso(parseDate("Reading quiz Friday", new Date(2027, 0, 1))), "2027-1-1");

// Absolute and relative dates, both languages.
assert.equal(iso(parseDate("1月15日交实验报告", thu)), "2027-1-15");
assert.equal(iso(parseDate("Essay due Jan 12, 2027", thu)), "2027-1-12");
assert.equal(iso(parseDate("明天交作业", thu)), "2027-1-1");
assert.equal(iso(parseDate("assignment due in 5 days", thu)), "2027-1-5");

// Impossible dates are rejected, not rolled over.
assert.equal(parseDate("Final exam 2027-02-30", thu), null);
assert.equal(parseDate("1月32日交作业", thu), null);
assert.equal(parseDate("no date here", thu), null);

// Workload heuristics keep their ordering.
assert.ok(estimateHours("final exam") > estimateHours("reading quiz"));

// Daily plan: urgent work paces first, everything fits at 2h/day.
const fits = buildDailyPlan([
  { title: "essay", date: new Date(2027, 0, 1).toISOString(), hours: 4, done: false },
  { title: "reading", date: new Date(2027, 0, 10).toISOString(), hours: 2, done: false },
  { title: "finished", date: new Date(2027, 0, 1).toISOString(), hours: 9, done: true },
], 2, thu);
assert.equal(fits.shortfall, 0);
assert.ok(fits.days.every(d => d.total <= 2), "never exceeds daily capacity");
assert.equal(fits.days[0].entries[0].title, "essay");

// Daily plan: overload is reported as a shortfall, not hidden.
const overloaded = buildDailyPlan([
  { title: "huge project", date: new Date(2027, 0, 1).toISOString(), hours: 10, done: false },
], 2, thu);
assert.equal(overloaded.shortfall, 6);
assert.equal(overloaded.unscheduled[0].title, "huge project");

console.log("All Deadline Rescue tests passed.");
