# Demo script (2–3 minutes, English with Chinese notes)

> 录制要求（Cosmo Hacks）：开头先报组别，展示作品、讲清原理、说明 AI 怎么用的。

**[0:00 开头报组别]**
"Hi, I'm Yufan Ye, competing in the College/University division, and this is
Deadline Rescue."

**[0:10 问题]**
"Every semester starts the same way: deadlines scattered across syllabi,
group chats, and teacher notices — in my case, in two languages. Students
don't miss deadlines because they're lazy. They miss them because the dates
are buried."

**[0:30 演示粘贴解析]**
"So I built a tool that does the digging. I paste a whole syllabus — English
and Chinese mixed together — and hit Rescue. It finds every date: January
9th essay, January 12th math homework in Chinese, the lab report, the oral
exam, even 'next Friday' and 'in five days'. Everything sorted by urgency,
overdue in red, due-soon in orange."

**[1:10 演示计划与导出]**
"It estimates the workload — exams count more than quizzes — and breaks each
task into tonight-sized steps, plus how many hours a day I need overall.
Then one click exports a calendar file, or I copy the plan as text.
And it all runs in the browser: nothing is uploaded, which matters when
your syllabus has your name and class on it."

**[1:50 原理]**
"Under the hood it's a single HTML file. Date parsing is a cascade of
hand-written rules for both languages, with year-rollover handling so a
January deadline pasted in December lands in the right year."

**[2:10 AI 说明]**
"I used AI coding assistance from Muse to write and iterate on the code.
I reviewed the parsing rules, the workload heuristics, and the copy, and I
can explain how every part works."

**[2:30 收尾]**
"Deadline Rescue turns a pile of notices into a plan you can actually
follow. Thanks for watching."
