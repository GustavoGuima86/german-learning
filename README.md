# Berliner Sprachtest 20h — Pass Course + Mock Exams

Self-study static web app for the **Berliner Sprachtest für die Einbürgerung** (B1).

## Live site (GitHub Pages)

https://gustavoguima86.github.io/german-learning/

Open the link on your phone, add it to your home screen, and use it like an app. Works fully in the mobile browser (best in Chrome on Android).

## What's inside

- `index.html` — hub with the 20-hour course + 10 full mock exams
- `hour-01.html` … `hour-20.html` — 1-hour lessons (cheat sheet, audio phrases, flashcards, final test)
- `exam-01.html` … `exam-10.html` — 65-minute, 30-point mock exams
- `connectors.html` + `connectors-01..03.html` — connectors & B1 special cases (reference + 44 auto-graded exercises)
- `vocabulary.html` + `vocabulary-01..03.html` — must-know test vocabulary (tables, flashcards + 66 auto-graded exercises)
- `strategies.html` — Teil 4 writing, Teil 5 intro, Teil 6 photo strategies (+ 16 exercises)
- `exam-words.html` — speaking-first exam word bank: 315 words in 14 topics + 36 speaking frames (Teil 5/6/7). Every word has an English meaning, a 🔊 audio button, and an example phrase; searchable, topic-filterable, with a hide-English self-test. Built by `tools/build_exam_words.py` from `tools/exam_words_data.py`
- `writing.html` — Teil 4 *Nachricht* playbook: formal (Sie) vs. informal (du), 6-block frame, phrase bank, 10 model messages, all 22 course themes, plus 6 real/reported exam themes (official 2025 & 2007 model-test tasks + typical Berlin prep tasks) with the task always visible and idea/template/model-answer panels that open on click (+ 20 exercises)
- `exercises-connectors.html` (36 Q), `exercises-verbs.html` (40 Q), `exercises-mixed.html` (36 Q) — auto-graded quiz sets with wrong-answer explanations
- `assets/` — shared styles, progress tracking, speech synthesis, exercise engine, and generated `progress-meta.js` (makes exported answers readable)
- `tools/build_progress_meta.py` — regenerates `assets/progress-meta.js` from the hour/exam pages
- `reinforcement_log.txt`, `user_answers_history.md` — progress & error tracking

## Backup, export & import (laptop ↔ phone, send answers to your coach)

Progress is stored per browser in `localStorage` under `berliner_sprachtest_20h_v1`. The **💾 Backup & Export Answers** card on `index.html` lets you:

- **Download backup (JSON)** — full snapshot of all saved hours/exams to restore on another device.
- **Download answers (.md)** / **Copy all answers for review** — a readable Markdown report with every question, your answer, the correct answer, explanations and your written/photo/oral responses. Paste it in chat or send the file for grading and docs updates.
- **Import backup (JSON)** — restores a backup on another device. Importing **merges** records: for the same hour/exam the newer record wins; local-only records are kept.

**Move progress from laptop to phone:** laptop → Download backup (JSON) → send the file to the phone → open the site on the phone → Import backup (JSON) → pick the file.

If you change any `hour-*.html` or `exam-*.html` questions, regenerate the readable-export metadata:

```bash
python3 tools/build_progress_meta.py
```

## Run locally

Just open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```
