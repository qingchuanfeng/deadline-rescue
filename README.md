# Deadline Rescue

Paste a syllabus, assignment notices, or a teacher's chat log — Deadline Rescue
finds every due date, sorts the panic, breaks each task into tonight-sized
steps, and exports a calendar file. Everything runs locally in the browser;
no account, no server, no uploads.

Built for Cosmo Hacks 2026 (Tech for Student & Community Life), College/University division.

## What it does

- **Bilingual date parsing** — hand-written rules for English and Chinese
  course notices: `Essay due Jan 12, 2027`, `1月15日交实验报告`,
  `2027-01-20 final exam`, `next Friday quiz`, `in 5 days`, `明天交作业`.
- **Urgency sorting** — overdue and due-soon tasks are flagged; a dashboard
  shows how many deadlines land within 7 days and the estimated study
  hours per day needed to clear them.
- **Workload estimates** — exams, papers, labs, and quizzes get different
  hour estimates, and each task is broken into a per-day plan.
- **Calendar export** — one click downloads an `.ics` file for Google
  Calendar, Apple Calendar, or Outlook.
- **Copyable plan** — copy the sorted list as plain text to share or paste
  into notes.
- **Private by design** — tasks persist in `localStorage` only.

## Run it

Open `index.html` in any modern browser. No build step, no dependencies.

## How it was built

Single-file HTML/CSS/JavaScript. Date extraction is a cascade of regex
rules (ISO dates → month names → Chinese month/day → relative phrases →
weekday names) with year rollover handling. AI coding assistance (Muse)
was used to write and iterate on the code; the entrant reviewed the parsing
rules, workload heuristics, and UI copy.
