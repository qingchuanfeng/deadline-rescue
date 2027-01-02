# Deadline Rescue

Never miss a deadline hiding in your syllabus. Paste a syllabus, assignment
notices, a teacher's chat log, or a screenshot of a notice and get every due date found, sorted by
urgency, and spread into a daily plan that fits the hours you really have,
with a calendar export. Everything runs locally in the browser; no account,
no server, no uploads.

Built for Cosmo Hacks 2026 (Tech for Student & Community Life), College/University division.

## What it does

- **Bilingual interface** — the whole UI switches between pure English
  (default) and pure Chinese with one button; the choice persists across
  reloads, and the built-in sample swaps to the matching language.
- **Screenshot OCR** — add, drag in, or paste a screenshot of a notice
  and its text and dates are read on your device with Tesseract.js
  (free, open source; the engine and English/Chinese language data
  download once from a CDN on first use, then run locally). The image
  is never uploaded. Recognized lines join the pasted text and go
  through the same parser; undated lines are flagged like any other.
  Clear, straight screenshots read best — always check a recognized
  date against the original image.
- **Bilingual date parsing** — hand-written rules for English and Chinese
  course notices alike: `Essay due Jan 12, 2027`, `2027-01-20 final exam`,
  `01/15/2027 lab report` (US numeric dates need an explicit year, so
  `chapter 3/4` never becomes a deadline), `next Friday quiz`,
  `in 5 days`, month-third forms (`early January`, `mid-January`,
  `late February` resolve to the 10th / 20th / month end), plus Chinese
  month/day, weekday, and relative-day forms.
- **Urgency sorting** — overdue and due-soon tasks are flagged; a dashboard
  shows how many deadlines land within 7 days and the estimated study
  hours per day needed to clear them.
- **Workload estimates** — exams, papers, labs, and quizzes get different
  hour estimates, and each task is broken into per-day steps. Every
  estimate can be nudged by hand (−0.5h / +0.5h); the daily plan and
  stats follow immediately, and hand-tuned hours survive re-parsing.
  The pasted text and daily capacity also persist across reloads, so a
  stray click can never wipe a restored list.
- **Daily plan allocator** — tell it how many hours you can study per day
  and it paces every open task across the coming days, most urgent first,
  never scheduling past a deadline. If the work cannot fit at your pace,
  it says exactly how many hours are short instead of hiding the overload.
- **Weekday semantics** — in both languages, the bare weekday (coming
  Friday), this week's Friday, and next week's Friday resolve to three
  different dates, and impossible dates like Feb 30 are rejected, not
  rolled over.
- **Deadline times** — `23:59`, `11:59 PM`, spoken clock forms
  (`half past three in the afternoon`, `quarter to five`,
  `three o'clock pm`), and Chinese clock forms (including numeral
  hours and quarter hours) are parsed and kept (invalid times like
  `25:00` are ignored, not guessed). Dates are stored in local time,
  so a 23:59 deadline never
  shifts a day for UTC+8 users.
- **Recurring rhythms** — recurring notices in either language expand to
  their next 4 occurrences (time kept): daily check-ins, every-weekday
  logs (weekends skipped), every-weekend journals, weekly tasks
  (`lab report every Friday`), every-other-week and monthly rhythms.
  An explicit date or named weekday in the same line still wins and
  stays a single task.
- **Nothing silently dropped** — pasted lines with no date the parser can
  read are flagged in an amber box naming each line, instead of vanishing;
  add a date and re-run, and the flag clears.
- **Calendar export** — one click downloads an `.ics` file for Google
  Calendar, Apple Calendar, or Outlook. Timed deadlines land at their
  exact moment; untimed ones get a 9 AM work block.
- **Copyable plan** — copy the sorted list as plain text to share or paste
  into notes.
- **Private by design** — tasks persist in `localStorage` only, and
  screenshot images are recognized locally, never uploaded.

## Run it

Open `index.html` in any modern browser. No build step. The only
network use is the optional screenshot OCR engine, lazy-loaded from a
CDN the first time you add an image; everything else works offline.

Parser and allocator tests: `node tests/deadline-rescue.test.mjs`

## How it was built

Single-file HTML/CSS/JavaScript. Date extraction is a cascade of regex
rules (ISO dates → month names → Chinese month/day → relative phrases →
weekday names) with year rollover handling. AI coding assistance (Muse)
was used to write and iterate on the code; the entrant reviewed the parsing
rules, workload heuristics, and UI copy.
