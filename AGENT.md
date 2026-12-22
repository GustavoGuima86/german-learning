# AGENT.md — Berliner Sprachtest 20-Hour Pass Project

## 1. User Goal & Core Assumptions
- **Target Exam:** *Berliner Sprachtest für die Einbürgerung* (B1 level, Berlin VHS / LEA).
- **Timeline & Budget:** 1 month, ~20 hours total (~5 hours/week).
- **Priority:** **Pass the test, NOT general fluency.** Focus strictly on exam-day points, templates, and eliminating high-penalty errors.
- **Exam Format (65 min total, 30 points max, NO Listening/*Hören* section):**
  - **Schriftlicher Teil (15 pts max, need ≥ 7.5):**
    - *Lesen* (30 min, 9 pts): Teil 1 Ads (2.5 pts), Teil 2 *Richtig/Falsch* (4 × 1 pt), Teil 3 Headlines (2.5 pts).
    - *Schreiben* (20 min, 6 pts): Teil 4 Message/Email covering 4 bullet points + Anrede & Gruß.
  - **Mündlicher Teil (15 pts max, need ≥ 7.5):**
    - *Sprechen* (15 min, **individual exam with 2 examiners**, no partner): Teil 5 *Kennenlernen* (3 min), Teil 6 *Über ein Foto sprechen* (6 min), Teil 7 *Eine Situation besprechen* (6 min, pros/cons).
  - **Passing Rule (*Teilsperre*):** **≥ 18 / 30 total (60%)** AND **≥ 7.5 / 15** in Written AND **≥ 7.5 / 15** in Oral.
  - **Real-World Forum/VHS Insights:**
    - *Schreiben Teil 4:* 20 min is tight — **no rough draft**; avoid blindly copying rigid memorized sentences (adapt to the prompt!). Real prompts often include **complaints to landlord** (noisy neighbors/BBQ), **workplace conflict emails**, or **job/course inquiries**.
    - *Sprechen:* Examiners are generally friendly. In Teil 5 keep complaints safe (housing/weather/bureaucracy, avoid heavy politics). In Teil 6 pick the photo whose **nouns** you know best (reported topics: cinema, bike lane, family/teenager argument, Biergarten). Include 1 simple past-tense line (*Perfekt/Präteritum*: *ich bin gekommen, ich habe gearbeitet, es war*).
    - *Booking:* Central Berlin Service-Portal releases/cancels spots frequently around **10:00** and **16:00**; fee is **€75**, valid only for Berlin LEA.

## 2. User Baseline & Progress
- **User Profile:** Lives in Berlin since 2022, works as a Cloud Consultant (`Ich arbeite als Cloud-Berater.`), enjoys cycling in summer and Berlin parks.
- **Diagnostic Baseline (~15.5 / 30):**
  - *Lesen:* 7.0 / 9.0 (strong; only missed Teil 2 trap words *überall* and *zu klein = nicht genug*).
  - *Schreiben:* ~2.5 / 6.0 (needs formal template + checking all 4 bullets).
  - *Sprechen:* ~6.0 / 15.0 (communicates ideas well, but held back by English intrusions, verb conjugation/order, and missing B1 connectors).
- **Completed:**
  - Hour 1 (3/5 auto + Q6 rewrite)
  - Hour 2 (2/4 auto + Photo + Q5 connectors)
  - Hour 3 (4/4 = 100% Lesen Teil 1 & 3 + Photo)
  - Hour 4 (6/8 = 75% Lesen Teil 2; Photo rewrite)
  - Hour 5 (3/3 = 100% auto; Teil 4 email + Photo rewrite)
  - Hour 6 (3/3 = 100% auto; Teil 5 script + Photo rewrite required)
  - Hour 7 (2/3 = 67% auto; BVG photo 3/6 + follow-up 2/4, rewrite required)
  - Hour 8 (3/3 = 100% auto; spoken photo ~4/6 pass-level; repair drill 3/4 — passed under pass-focused standard)
  - Hour 9 (3/3 = 100% auto; spoken photo ~3.5/6, seasons follow-up 2.5/4 — passed under pass-focused standard; missing Gesundheit/sich erholen + "wiel" again)

## 3. Recurring Mistakes to Watch & Log
All recurring errors are tracked in `reinforcement_log.txt`:
1. `Wann?` (question) vs. `wenn` (if/whenever, verb at end).
2. `deshalb` (no `t` at end; conjugated verb immediately in Position 2).
3. Singular `man` takes `-t` / singular modal (`man hat`, `man kann`, NOT `man haben` / `man kannen`).
4. `weil` / `obwohl` / `dass` / `damit` push conjugated verb to the **end**.
5. Professions: `Ich arbeite als Cloud-Berater.` (no `wie aus`, no `ein`).
6. Zero English words; write umlauts (`ä, ö, ü`); capitalize all nouns.
7. *Lesen Teil 2* traps: extreme words (*immer, alle, überall, kostenlos*) and size/negation flips.
8. *Schreiben Teil 4*: `Sehr geehrte Damen und Herren,`, all 4 bullets checked, `Mit freundlichen Grüßen`.
9. *Teil 5 intro*: cover all points (seit 2022, `als` + job, languages, 1 like, 1 dislike) + 1 question back to the examiner; no English.
10. *Teil 6 photo*: 4 separate sentences, explicit `Ich bevorzuge …, weil …`; `obwohl` → verb at end vs `trotzdem` → verb in Position 2.

## 4. Project Structure
- `index.html` — 20-hour + 10-exam hub with `localStorage` progress tracking.
- `hour-01.html` .. `hour-20.html` — 20 1-hour lessons (real Wikimedia Commons image + cheat sheet + `de-DE` TTS audio phrases + flashcards + unified Final Test including Photo Task `hXX_photo` + Q&A Report Collector).
- `exam-01.html` .. `exam-10.html` — 10 full 65-min, 30-pt real-world mock exams (Teil 1–7).
- `assets/styles.css` & `assets/app.js` — Shared styling, Web Speech API (`de-DE`), auto-grader, and `#collected-report` exporter.
- `reinforcement_log.txt` — Running log of user mistakes.
- `user_answers_history.md` — Complete archive of every answer/report the user has submitted (Diagnostic + Hours 1–3, and all future submissions).

## 5. How Another Agent Should Interact
1. When the user pastes a `=== BERLINER SPRACHTEST 20H STUDY REPORT ===`:
   - Check `user_answers_history.md` for prior submissions and **append** the new submitted report to `user_answers_history.md` (and sync to `/Users/gustavo/Documents/berliner-sprachtest-20h/` if exported).
   - Confirm auto-graded score, grade the Photo Task (`Teil 6`) and all open Writing/Speaking responses against B1 pass criteria, and give concise, corrected German sentences to say out loud.
   - Append any new recurring error patterns to `reinforcement_log.txt`.
   - Tell the user clearly whether they passed the hour and which hour to open next.
2. **After Hour 20 is completed:** Convert `reinforcement_log.txt` into a dedicated set of custom HTML reinforcement pages linked from `index.html`, then guide the user through `exam-01.html`–`exam-10.html` (scoring each out of 30).
