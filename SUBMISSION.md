# Cosmo Hacks 2026 submission draft — Deadline Rescue

Status: registered 2026-12-31 (Devpost, Ye Yufan, College/University,
China, Working solo, Discord joined). Project not yet submitted.
Deadline verified on official pages 2026-12-31: 2027-01-18 4:00 PM CST
(UTC-6) = 2027-01-19 06:00 Beijing. Internal target: submit by the
evening of 2027-01-18 Beijing time.

## Project name
Deadline Rescue

## Tagline
Paste a syllabus, get a plan: bilingual deadline extraction (times included),
urgency sorting, daily work steps, and calendar export — 100% in your browser.

## Inspiration
Deadlines hide in syllabi, group chats, and teacher notices — often in two
languages at once. Students miss them not from laziness but because the
dates are buried in text nobody re-reads.

## What it does
Paste any text containing course dates (English or Chinese). Deadline
Rescue extracts every deadline, sorts by urgency, estimates workload,
breaks each task into per-day steps, expands weekly notices
("every Friday", in either language) to their next 4 occurrences, flags pasted lines whose date
it cannot read instead of silently dropping them, and exports an .ics calendar file or
a copyable text plan. Everything runs locally; nothing is uploaded.

## How we built it
Single-file HTML/CSS/JavaScript, no dependencies. Date parsing is a
cascade of hand-written regex rules: ISO dates, English month names,
Chinese month/day forms, relative phrases ("in 5 days", "tomorrow",
and their Chinese equivalents), and weekday
names, with year-rollover handling. Workload heuristics differ by task
type (exam > paper > lab > quiz). State persists in localStorage.

## Challenges
Bilingual date formats collide: Chinese month/day forms vs "Jan 15"
vs "next Friday" and its Chinese equivalent, plus year rollover when a January deadline is pasted in
December. Keeping it dependency-free and fully private meant writing the
parser by hand instead of calling an API.

## Accomplishments
A working bilingual parser, urgency dashboard with hours-per-day load,
per-task step plans, and one-click calendar export — in one file that
opens anywhere.

## What we learned
Regex cascades need careful ordering; relative-date phrases are where
students actually live ("next Friday"), so they deserved first-class
support, not an afterthought.

## What's next
PDF syllabus import, reminder notifications, and a shared class-deadline
board for study groups.

## AI use disclosure
AI coding assistance (Muse) was used to write and iterate on the code.
The demo narration is an AI-synthesized voice (disclosed in the video
itself); the video opens by naming the College/University division.
The entrant reviewed the parsing rules, heuristics, and copy and can
explain how the project works.

## Remaining before submit
- [x] Public GitHub repo with commit history (github.com/qingchuanfeng/deadline-rescue, live demo on GitHub Pages)
- [x] Demo video produced (demo-video.mp4, 2:30, AI narration disclosed)
- [ ] Upload demo video and get a public link for the Devpost form
- [ ] Screenshots of the app
- [x] Deadline timezone verified (see top)
- [ ] Associate-degree eligibility for College+ asked on the Devpost
      forum 2027-01-01 (forum_topics/46411), awaiting organizer reply;
      checked again 2027-01-01 evening, no reply yet — do not claim a
      bachelor's degree
- [ ] Fill Devpost project form with the text above and submit
