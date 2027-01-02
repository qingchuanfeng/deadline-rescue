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
  script + "\n;globalThis.__dr = { parseDate, parseTime, localISO, buildDailyPlan, estimateHours, adjustHours, expandLineDates, parse, fmt, isLegacySample, cleanOcrText, mergeOcrText, STRINGS, SAMPLES, getLang: () => lang, getTasks: () => tasks, getUndated: () => undatedLines };",
  context);
const { parseDate, parseTime, localISO, buildDailyPlan, estimateHours, adjustHours, expandLineDates, parse, fmt, isLegacySample, cleanOcrText, mergeOcrText, STRINGS, SAMPLES, getLang, getTasks, getUndated } = context.__dr;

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

// US numeric dates need an explicit year (fractions are not deadlines);
// dotted year-first dates work too, and month/day are never swapped.
assert.equal(iso(parseDate("Lab report due 01/15/2027", thu)), "2027-1-15");
assert.equal(iso(parseDate("Lab report due 1-15-27", thu)), "2027-1-15");
assert.equal(iso(parseDate("Final exam 2027.01.20", thu)), "2027-1-20");
assert.equal(parseDate("Read chapter 3/4 before class", thu), null);
assert.equal(parseDate("Report due 13/01/2027", thu), null);
assert.equal(parseDate("Report due 02/30/2027", thu), null);

// Impossible dates are rejected, not rolled over.
assert.equal(parseDate("Final exam 2027-02-30", thu), null);
assert.equal(parseDate("1月32日交作业", thu), null);
assert.equal(parseDate("no date here", thu), null);

// Time of day is kept, in both languages and both clock styles.
const hm = d => d && `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
assert.equal(hm(parseDate("Physics lab report due 2027-01-15 23:59", thu)), "23:59");
assert.equal(iso(parseDate("Physics lab report due 2027-01-15 23:59", thu)), "2027-1-15");
assert.equal(hm(parseDate("Essay due Jan 12, 2027 at 11:59 PM", thu)), "23:59");
assert.equal(hm(parseDate("1月18日下午3点半英语口试", thu)), "15:30");
assert.equal(hm(parseDate("明天上午9点交作业", thu)), "9:00");
assert.equal(hm(parseDate("明天晚上11点59分截止", thu)), "23:59");
assert.equal(hm(parseDate("quiz Friday 9 am", thu)), "9:00");
assert.equal(hm(parseDate("midnight deadline Jan 12 12:00 AM", thu)), "0:00");
// No time in the line -> midnight; invalid times are ignored, not guessed.
assert.equal(hm(parseDate("Essay due Jan 12, 2027", thu)), "0:00");
assert.equal(parseTime("due Jan 12 at 25:00"), null);
assert.equal(parseTime("due Jan 12 at 13 PM"), null);
// Stored form is local and lossless (no UTC day shift for UTC+8 users).
assert.equal(localISO(parseDate("2027-01-15 23:59 交报告", thu)), "2027-01-15T23:59");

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

// Hand-tuned estimates: half-hour steps, clamped, kept across re-parse.
const tuned = { hours: 2 };
assert.equal(adjustHours(tuned, 0.5), 2.5);
assert.equal(adjustHours(tuned, -5), 0.5);          // floor
assert.equal(adjustHours({ hours: 39.8 }, 0.5), 40); // ceiling + rounding
document.getElementById("input").value =
  "Essay due Jan 12, 2027\n1月15日交实验报告";
parse();
assert.equal(getTasks().length, 2);
getTasks()[0].hours = 7.5; getTasks()[0].done = true;
parse();                                            // same text again
assert.equal(getTasks()[0].hours, 7.5, "tuned hours survive re-parse");
assert.equal(getTasks()[0].done, true, "check-off survives re-parse");

// Weekly notices expand to the next 4 occurrences, time kept.
assert.deepEqual([...expandLineDates("每周五晚上11点59分交实验周报", thu).map(localISO)],
  ["2027-01-01T23:59","2027-01-08T23:59","2027-01-15T23:59","2027-01-22T23:59"]);
assert.deepEqual([...[...expandLineDates("lab report every Friday", thu)].map(iso)],
  ["2027-1-1","2027-1-8","2027-1-15","2027-1-22"]);
assert.equal(expandLineDates("weekly meeting Jan 12, 2027", thu).length, 1,
  "explicit date wins over weekly expansion");
assert.equal(expandLineDates("Essay due Jan 12, 2027", thu).length, 1);
assert.deepEqual([...expandLineDates("no date here", thu)], []);

// Lines with no readable date are flagged, not silently dropped.
document.getElementById("input").value =
  "Essay due Jan 12, 2027\nBring your textbook to class\n每周一交周记";
parse();
assert.equal(getTasks().length, 5);            // 1 essay + 4 Mondays
assert.deepEqual([...getUndated()], ["Bring your textbook to class"]);
document.getElementById("input").value = "Essay due Jan 12, 2027";
parse();
assert.deepEqual([...getUndated()], [], "flag clears once every line parses");

// Relative weeks and month-end phrasing, both languages. Bare
// "next week" names no exact day, so it stays unread (flagged), never guessed.
assert.equal(iso(parseDate("Project due in 2 weeks", thu)), "2027-1-14");
assert.equal(iso(parseDate("Project due 3 weeks from now", thu)), "2027-1-21");
assert.equal(iso(parseDate("Draft due a week from today", thu)), "2027-1-7");
assert.equal(iso(parseDate("两周后交项目报告", thu)), "2027-1-14");
assert.equal(iso(parseDate("一周后交作业", thu)), "2027-1-7");
assert.equal(iso(parseDate("3个星期后考试", thu)), "2027-1-21");
assert.equal(iso(parseDate("Submit by end of January", thu)), "2027-1-31");
assert.equal(iso(parseDate("Submit by end of February 2028", thu)), "2028-2-29"); // leap year
assert.equal(iso(parseDate("1月底交报告", thu)), "2027-1-31");
assert.equal(iso(parseDate("月底前交周报", thu)), "2026-12-31");
assert.equal(iso(parseDate("下月底交总结", thu)), "2027-1-31");
assert.equal(iso(parseDate("Report due end of next month", thu)), "2027-1-31");
assert.equal(parseDate("Homework due next week", thu), null);
assert.equal(parseDate("13月底交报告", thu), null);
// Named times: noon/midnight, and Chinese 半夜12点 = 00:00.
assert.equal(hm(parseDate("Essay due Jan 12, 2027 at noon", thu)), "12:00");
assert.equal(hm(parseDate("Essay due Jan 12, 2027 by midnight", thu)), "0:00");
assert.equal(hm(parseDate("明天半夜12点截止", thu)), "0:00");

// Month-scale phrasing: named day next/this month, relative months
// with month-end clamping, explicit impossible days rejected.
assert.equal(iso(parseDate("Thesis draft due next month on the 15th", thu)), "2027-1-15");
assert.equal(iso(parseDate("Thesis draft due 15th of next month", thu)), "2027-1-15");
assert.equal(iso(parseDate("下个月15号交论文初稿", thu)), "2027-1-15");
assert.equal(iso(parseDate("下月1日开学", thu)), "2027-1-1");
assert.equal(iso(parseDate("Report due in 2 months", thu)), "2027-2-28"); // Dec 31 + 2mo clamps
assert.equal(iso(parseDate("Report due a month from today", new Date(2027, 0, 31))), "2027-2-28");
assert.equal(iso(parseDate("两个月后交总结", thu)), "2027-2-28");
assert.equal(iso(parseDate("一个月后考试", new Date(2027, 0, 15))), "2027-2-15");
assert.equal(parseDate("下个月31号交报告", new Date(2027, 0, 10)), null); // Feb has no 31st

// Abbreviated weekdays as syllabi write them; all-caps acronyms are
// not weekdays. thu = Thursday 2026-12-31.
assert.equal(iso(parseDate("HW due Fri", thu)), "2027-1-1");
assert.equal(iso(parseDate("lab report due Mon 11:59pm", thu)), "2027-1-4");
assert.equal(iso(parseDate("quiz next Tue", thu)), "2027-1-5");
assert.equal(iso(parseDate("quiz next Thu", thu)), "2027-1-7"); // today is Thu: +7
assert.equal(parseDate("SAT exam prep session", thu), null);
assert.equal(expandLineDates("reading response every Wed", thu).length, 4);
assert.equal(iso(expandLineDates("reading response every Wed", thu)[0]), "2027-1-6");
// Day-after phrasing in both languages.
assert.equal(iso(parseDate("Essay due day after tomorrow", thu)), "2027-1-2");
assert.equal(iso(parseDate("后天交作业", thu)), "2027-1-2");
assert.equal(iso(parseDate("大后天交作业", thu)), "2027-1-3");

// Every-other-week rhythms expand 14 days apart, not weekly.
// thu = Thursday 2026-12-31, so the coming Friday is 2027-01-01.
assert.deepEqual([...expandLineDates("lab report every other Friday", thu)].map(iso),
  ["2027-1-1", "2027-1-15", "2027-1-29", "2027-2-12"]);
assert.deepEqual([...expandLineDates("reading response every other Wed", thu)].map(iso),
  ["2027-1-6", "2027-1-20", "2027-2-3", "2027-2-17"]);
assert.deepEqual([...expandLineDates("biweekly lab on Friday", thu)].map(iso),
  ["2027-1-1", "2027-1-15", "2027-1-29", "2027-2-12"]);
assert.deepEqual([...expandLineDates("每两周周五交实验报告", thu)].map(iso),
  ["2027-1-1", "2027-1-15", "2027-1-29", "2027-2-12"]);
assert.deepEqual([...expandLineDates("每隔一周周五交周报", thu)].map(iso),
  ["2027-1-1", "2027-1-15", "2027-1-29", "2027-2-12"]);
// Plain weekly still expands 7 days apart (no regression).
assert.deepEqual([...expandLineDates("lab report every Friday", thu)].map(iso),
  ["2027-1-1", "2027-1-8", "2027-1-15", "2027-1-22"]);

// Monthly rhythms expand to the next 4 named days; months lacking the
// day are skipped, never clamped, and the clock time is kept.
assert.deepEqual([...expandLineDates("lab fee due on the 15th of every month", thu)].map(iso),
  ["2027-1-15", "2027-2-15", "2027-3-15", "2027-4-15"]);
assert.deepEqual([...expandLineDates("every month on the 1st submit the form", thu)].map(iso),
  ["2027-1-1", "2027-2-1", "2027-3-1", "2027-4-1"]);
assert.deepEqual([...expandLineDates("每月15号交汇总", thu)].map(iso),
  ["2027-1-15", "2027-2-15", "2027-3-15", "2027-4-15"]);
assert.deepEqual([...expandLineDates("rent on the 31st of every month", thu)].map(iso),
  ["2026-12-31", "2027-1-31", "2027-3-31", "2027-5-31"]);
assert.equal(iso(parseDate("每月15号交汇总", new Date(2027, 0, 20))), "2027-2-15");
assert.equal(parseDate("每月32号交汇总", thu), null);
assert.equal(localISO(expandLineDates("report on the 15th of every month at 23:59", thu)[1]),
  "2027-02-15T23:59");

// Nth-weekday monthly rhythms expand to the next 4 occurrences;
// months without a fifth such weekday are skipped, never rolled over.
// thu = Thursday 2026-12-31.
assert.deepEqual([...expandLineDates("club meeting first Monday of every month", thu)].map(iso),
  ["2027-1-4", "2027-2-1", "2027-3-1", "2027-4-5"]);
assert.deepEqual([...expandLineDates("report due last Friday of every month", thu)].map(iso),
  ["2027-1-29", "2027-2-26", "2027-3-26", "2027-4-30"]);
assert.deepEqual([...expandLineDates("seminar second Tuesday of every month", thu)].map(iso),
  ["2027-1-12", "2027-2-9", "2027-3-9", "2027-4-13"]);
assert.deepEqual([...expandLineDates("每月第一个周一交月报", thu)].map(iso),
  ["2027-1-4", "2027-2-1", "2027-3-1", "2027-4-5"]);
assert.deepEqual([...expandLineDates("每月最后一个周五交汇总", thu)].map(iso),
  ["2027-1-29", "2027-2-26", "2027-3-26", "2027-4-30"]);
// Fifth Monday: Jan/Feb/Apr 2027 have only four Mondays, so they are
// skipped rather than inventing a date in the following month.
assert.deepEqual([...expandLineDates("board review fifth Monday of every month", thu)].map(iso),
  ["2027-3-29", "2027-5-31", "2027-8-30", "2027-11-29"]);
assert.equal(localISO(expandLineDates("club meeting first Monday of every month at 9 am", thu)[1]),
  "2027-02-01T09:00");

// Bilingual UI: default English, each mode one pure language. The English
// dictionary and sample must contain zero CJK characters; the Chinese
// sample must parse fully (parser rules unchanged in both modes).
assert.equal(getLang(), "en", "default language is English");
const flatten = v => typeof v === "function" ? flatten(v(2, 3)) :
  Array.isArray(v) ? v.join(" ") : String(v);
const enVisible = SAMPLES.en + " " + Object.values(STRINGS.en).map(flatten).join(" ");
assert.equal((enVisible.match(/[\u4e00-\u9fff]/g) || []).length, 0,
  "English mode shows zero Chinese characters");
assert.ok(/[\u4e00-\u9fff]/.test(STRINGS.zh.parseBtn), "Chinese strings present");
document.getElementById("input").value = SAMPLES.zh;
parse();
assert.deepEqual([...getUndated()], [], "Chinese sample fully parses");
document.getElementById("input").value = SAMPLES.en;
parse();
assert.deepEqual([...getUndated()], [], "English sample fully parses");

// English mode dates are forced en-US, never the browser locale.
assert.equal(fmt(new Date(2027, 0, 1)), "Fri, Jan 1");
assert.equal(fmt(new Date(2027, 0, 12)), "Tue, Jan 12");
// Legacy mixed-language samples saved by old builds are recognized for
// migration; user-typed text (even Chinese) is not.
const legacy = ["History essay draft due Jan 9, 2027 - 1500 words",
  "1月12日交数学作业第三章习题", "Physics lab report due 2027-01-15 23:59",
  "英语口语考试 1月18日上午", "Group project presentation on January 21, 2027",
  "Final exam: 2027年1月25日 高等数学", "Reading quiz next Friday",
  "Programming assignment 4 due in 5 days", "每周五晚上11点59分交实验周报"].join("\n");
assert.equal(isLegacySample(legacy), true);
assert.equal(isLegacySample("1月12日交我自己的数学作业"), false);
assert.equal(isLegacySample(SAMPLES.en), false);
assert.equal(isLegacySample(""), false);

// Hour-scale and same-day phrasing. thu = Thursday 2026-12-31.
// Hour offsets anchor to start-of-day: never later than the real
// deadline. Explicit dates/weekdays still win over EOD/tonight.
assert.equal(iso(parseDate("Essay due tonight", thu)), "2026-12-31");
assert.equal(iso(parseDate("今晚交作业", thu)), "2026-12-31");
assert.equal(iso(parseDate("Submit by EOD", thu)), "2026-12-31");
assert.equal(hm(parseDate("Submit by EOD", thu)), "23:59");
assert.equal(iso(parseDate("Report due Friday EOD", thu)), "2027-1-1");
assert.equal(hm(parseDate("Report due Friday EOD", thu)), "23:59");
assert.equal(hm(parseDate("Report due Friday 5 pm EOD", thu)), "17:00");
assert.equal(iso(parseDate("Quiz within 48 hours", thu)), "2027-1-2");
assert.equal(iso(parseDate("Quiz in 3 hours", thu)), "2026-12-31");
assert.equal(iso(parseDate("24小时内交作业", thu)), "2027-1-1");
assert.equal(iso(parseDate("三小时后截止", thu)), "2026-12-31");
assert.equal(iso(parseDate("Feedback in an hour", thu)), "2026-12-31");
assert.equal(parseDate("Homework due sometime soon", thu), null);

// Weekend and end-of-week phrasing. thu = Thursday 2026-12-31, so
// this weekend's Saturday is 2027-01-02 and end of week is Friday.
assert.equal(iso(parseDate("Essay due this weekend", thu)), "2027-1-2");
assert.equal(iso(parseDate("Submit by the weekend", thu)), "2027-1-2");
assert.equal(iso(parseDate("周末交实验报告", thu)), "2027-1-2");
assert.equal(iso(parseDate("Report due next weekend", thu)), "2027-1-9");
assert.equal(iso(parseDate("下周末交总结", thu)), "2027-1-9");
assert.equal(iso(parseDate("Wrap up by end of week", thu)), "2027-1-1");
assert.equal(iso(parseDate("Wrap up by end of the week", new Date(2027, 0, 1))), "2027-1-1"); // Friday itself
// Already Sunday: "this weekend" is today, never next Saturday;
// "next weekend" is the Saturday six days out.
assert.equal(iso(parseDate("Essay due this weekend", new Date(2027, 0, 3))), "2027-1-3");
assert.equal(iso(parseDate("Essay due next weekend", new Date(2027, 0, 3))), "2027-1-9");
// A weekly-weekend rhythm expands to the coming Saturdays (see the
// short-rhythm tests below), it is no longer flagged as undated.
assert.equal(iso(parseDate("每周末交周报", thu)), "2027-1-2");
assert.equal(iso(parseDate("Journal every weekend", thu)), "2027-1-2");

// Bare ordinal days, ordinal-of-named-month, and start-of-month.
// thu = Thursday 2026-12-31. A bare "by the 15th" means the next
// 15th; months lacking the day are skipped, never clamped.
assert.equal(iso(parseDate("Submit the form by the 15th", thu)), "2027-1-15");
assert.equal(iso(parseDate("Submit the form by the 15th", new Date(2026, 11, 10))), "2026-12-15");
assert.equal(iso(parseDate("Rent due on the 1st", thu)), "2027-1-1");
assert.equal(iso(parseDate("Pay by the 31st", new Date(2027, 1, 1))), "2027-3-31"); // no Feb 31
assert.equal(iso(parseDate("材料15号前交", thu)), "2027-1-15");
assert.equal(iso(parseDate("论文15号截止", new Date(2026, 11, 10))), "2026-12-15");
// The month name must not be dropped: "15th of January" is not the
// bare next 15th when January is not the coming month.
assert.equal(iso(parseDate("Essay due on the 15th of January", thu)), "2027-1-15");
assert.equal(iso(parseDate("Essay due on the 3rd of February 2027", thu)), "2027-2-3");
assert.equal(parseDate("Essay due on the 31st of February", thu), null);
// Start of month mirrors end of month.
assert.equal(iso(parseDate("Plan due by the start of next month", thu)), "2027-1-1");
assert.equal(iso(parseDate("Plan due by the beginning of February", thu)), "2027-2-1");
assert.equal(iso(parseDate("计划下月初交", thu)), "2027-1-1");
assert.equal(iso(parseDate("计划2月初交", thu)), "2027-2-1");
// Monthly rhythms still expand; the bare ordinal did not swallow them.
assert.deepEqual([...expandLineDates("lab fee due on the 15th of every month", thu)].map(iso),
  ["2027-1-15", "2027-2-15", "2027-3-15", "2027-4-15"]);

// Business-day deadlines. thu = Thursday 2026-12-31, so 1 business
// day is Friday Jan 1 and 2 skips the weekend to Monday Jan 4.
assert.equal(iso(parseDate("Transcript ready in 1 business day", thu)), "2027-1-1");
assert.equal(iso(parseDate("Transcript ready in 2 business days", thu)), "2027-1-4");
assert.equal(iso(parseDate("Reply within 5 working days", thu)), "2027-1-7");
assert.equal(iso(parseDate("Form due 3 business days from now", thu)), "2027-1-5");
assert.equal(iso(parseDate("Office replies by the next business day", new Date(2027, 0, 1))), "2027-1-4"); // Friday -> Monday
assert.equal(iso(parseDate("Office replies by the next business day", new Date(2027, 0, 2))), "2027-1-4"); // Saturday -> Monday
assert.equal(iso(parseDate("材料三个工作日后交", thu)), "2027-1-5");
assert.equal(iso(parseDate("材料2个工作日内交", thu)), "2027-1-4");
assert.equal(iso(parseDate("下一个工作日交表", new Date(2027, 0, 1))), "2027-1-4");
// Plain calendar days are unchanged by the business-day rules.
assert.equal(iso(parseDate("Homework due in 3 days", thu)), "2027-1-3");

// Spoken clock forms. thu = Thursday 2026-12-31. English "past/to"
// and "o'clock" keep the written hour without am/pm or a part of
// day; Chinese numeral hours need a period or minute marker so a
// quantity like 一点材料 never becomes a 1:00 deadline.
assert.equal(hm(parseDate("Essay due Friday half past three in the afternoon", thu)), "15:30");
assert.equal(hm(parseDate("Quiz Friday quarter to five", thu)), "4:45");
assert.equal(hm(parseDate("Quiz Friday quarter to five pm", thu)), "16:45");
assert.equal(hm(parseDate("Lab Friday ten past two", thu)), "2:10");
assert.equal(hm(parseDate("Lab Friday twenty-five to six in the evening", thu)), "17:35");
assert.equal(hm(parseDate("Meeting Friday three o'clock pm", thu)), "15:00");
assert.equal(hm(parseDate("Meeting Friday twelve o'clock", thu)), "12:00");
assert.equal(hm(parseDate("Meeting Friday half past twelve am", thu)), "0:30");
assert.equal(hm(parseDate("作业周五下午三点一刻交", thu)), "15:15");
assert.equal(hm(parseDate("作业周五三点半交", thu)), "3:30");
assert.equal(hm(parseDate("考试周五上午九点整", thu)), "9:00");
assert.equal(hm(parseDate("报告周五晚上十一点三刻交", thu)), "23:45");
assert.equal(hm(parseDate("材料周五下午差一刻五点交", thu)), "16:45");
assert.equal(hm(parseDate("材料周五差5分五点交", thu)), "4:55");
assert.equal(hm(parseDate("实验报告周五3点一刻交", thu)), "3:15");
assert.equal(parseTime("周五带一点材料来"), null);
assert.equal(parseTime("Essay due Friday half to three"), null);

// Short rhythms: daily / every weekday / every weekend, both
// languages. thu = Thursday 2026-12-31. Each expands to its next 4
// occurrences with the clock time kept; an explicit date or named
// weekday in the same line still wins and stays a single task.
assert.deepEqual([...expandLineDates("Daily check-in at 9 am", thu)].map(iso),
  ["2026-12-31", "2027-1-1", "2027-1-2", "2027-1-3"]);
assert.equal(hm(expandLineDates("Daily check-in at 9 am", thu)[3]), "9:00");
assert.deepEqual([...expandLineDates("每天晚上11点打卡", thu)].map(iso),
  ["2026-12-31", "2027-1-1", "2027-1-2", "2027-1-3"]);
assert.deepEqual([...expandLineDates("Submit the log every weekday", thu)].map(iso),
  ["2026-12-31", "2027-1-1", "2027-1-4", "2027-1-5"]); // weekend skipped
assert.deepEqual([...expandLineDates("每个工作日交日报", new Date(2027, 0, 2))].map(iso),
  ["2027-1-4", "2027-1-5", "2027-1-6", "2027-1-7"]); // Saturday -> Monday start
assert.deepEqual([...expandLineDates("Journal every weekend", thu)].map(iso),
  ["2027-1-2", "2027-1-9", "2027-1-16", "2027-1-23"]);
assert.deepEqual([...expandLineDates("每周末交周报", new Date(2027, 0, 3))].map(iso),
  ["2027-1-3", "2027-1-9", "2027-1-16", "2027-1-23"]); // Sunday today, then Saturdays
assert.deepEqual([...expandLineDates("Daily standup notes due Jan 12, 2027", thu)].map(iso),
  ["2027-1-12"]);
assert.deepEqual([...expandLineDates("Daily report due tomorrow", thu)].map(iso),
  ["2027-1-1"]);
assert.deepEqual([...expandLineDates("Daily report due Friday", thu)].map(iso),
  ["2027-1-1"]);

// Month thirds. thu = Thursday 2026-12-31. A third resolves to its
// last day (10th / 20th / month end); generic mid-month is the 15th.
assert.equal(iso(parseDate("Essay due early January", thu)), "2027-1-10");
assert.equal(iso(parseDate("Essay due mid-January", thu)), "2027-1-20");
assert.equal(iso(parseDate("Essay due in late January", thu)), "2027-1-31");
assert.equal(iso(parseDate("Report due late February 2028", thu)), "2028-2-29"); // leap year
assert.equal(iso(parseDate("Report due by the middle of February", thu)), "2027-2-20");
assert.equal(iso(parseDate("Plan due early next month", thu)), "2027-1-10");
assert.equal(iso(parseDate("Plan due late this month", thu)), "2026-12-31");
assert.equal(iso(parseDate("Plan due mid-month", thu)), "2026-12-15");
assert.equal(iso(parseDate("Plan due by the middle of next month", thu)), "2027-1-15");
assert.equal(iso(parseDate("论文1月上旬交", thu)), "2027-1-10");
assert.equal(iso(parseDate("论文1月中旬交", thu)), "2027-1-20");
assert.equal(iso(parseDate("论文2月下旬交", thu)), "2027-2-28");
assert.equal(iso(parseDate("计划下个月中旬交", thu)), "2027-1-20");
assert.equal(iso(parseDate("计划本月下旬交", thu)), "2026-12-31");
assert.equal(iso(parseDate("计划月中交", thu)), "2026-12-15");
assert.equal(iso(parseDate("计划下个月中交", thu)), "2027-1-15");
assert.equal(parseDate("论文13月上旬交", thu), null);
// Explicit dates still win over a third mentioned in passing.
assert.equal(iso(parseDate("Essay due Jan 12, not mid-January", thu)), "2027-1-12");

// Screenshot OCR helpers: raw recognition is tidied into notice lines
// (full-width punctuation, spaces between Chinese characters, blank
// lines) without rewriting dates, then merged without duplicating
// lines or wiping text the user typed. The built-in sample is the
// only content an OCR result replaces.
assert.equal(cleanOcrText("Essay due Jan 12， 2027\n\n  物理 实验 报告 1月15日 截止 \n"),
  "Essay due Jan 12, 2027\n物理实验报告1月15日截止");
assert.equal(cleanOcrText("物理 实验 报告 1 月 15 日 晚上 11 点 59 分 截止\n阅读 测验 下 周 五"),
  "物理实验报告1月15日晚上11点59分截止\n阅读测验下周五",
  "spaces OCR inserts around Chinese characters are removed");
assert.equal(cleanOcrText(""), "");
assert.equal(cleanOcrText(null), "");
assert.equal(mergeOcrText("", "Quiz next Friday"), "Quiz next Friday");
assert.equal(mergeOcrText(SAMPLES.en, "Quiz next Friday"), "Quiz next Friday",
  "sample is replaced by the screenshot text");
assert.equal(mergeOcrText("My own note due Jan 20, 2027", "Quiz next Friday"),
  "My own note due Jan 20, 2027\nQuiz next Friday", "user text is kept");
assert.equal(mergeOcrText("Quiz next Friday", "Quiz next Friday\nLab due Jan 15, 2027"),
  "Quiz next Friday\nLab due Jan 15, 2027", "duplicate OCR lines are not added twice");
assert.equal(mergeOcrText("keep me", "   \n  "), "keep me", "empty OCR changes nothing");
// OCR text feeds the same parser: a recognized Chinese notice line
// becomes a dated task, an undated recognized line is flagged.
document.getElementById("input").value =
  mergeOcrText("", cleanOcrText("物理实验报告 2027年1月15日晚上11点59分截止\n记得带课本"));
parse();
assert.equal(getTasks().length, 1);
assert.equal(getTasks()[0].date, "2027-01-15T23:59");
assert.deepEqual([...getUndated()], ["记得带课本"]);
// Wiring is present and the engine is lazy: no eager OCR script tag,
// upload + drop + paste entry points, bilingual status strings.
assert.ok(html.includes('accept="image/*"'), "image file picker present");
assert.ok(html.includes('addEventListener?.("drop"'), "drag and drop wired");
assert.ok(html.includes('addEventListener?.("paste"'), "paste screenshot wired");
assert.ok(!/<script[^>]+tesseract/i.test(html), "OCR engine is not loaded eagerly");
assert.ok(html.includes("tesseract.js@5"), "pinned free OCR engine CDN");
assert.ok(STRINGS.en.ocrFailed.includes("not uploaded"));
assert.ok(/[\u4e00-\u9fff]/.test(STRINGS.zh.ocrFailed), "Chinese OCR strings present");

console.log("All Deadline Rescue tests passed.");
