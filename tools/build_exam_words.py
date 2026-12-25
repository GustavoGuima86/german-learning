#!/usr/bin/env python3
"""Build exam-words.html (Speaking-first exam word bank) from exam_words_data.py."""
import html
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from exam_words_data import CATEGORIES, SPEAKING_FRAMES  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "exam-words.html"

TOTAL = sum(len(rows) for _, _, _, rows in CATEGORIES)
N_FRAMES = sum(len(rows) for _, rows in SPEAKING_FRAMES)


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def speak(btn_class: str, text: str, label: str = "Listen") -> str:
    return (
        f'<button type="button" class="{btn_class}" data-speak="{esc(text)}" '
        f'aria-label="{esc(label)}: {esc(text)}" title="Listen">🔊</button>'
    )


def chips() -> str:
    out = ['<button type="button" class="chip active" data-cat="all">All words</button>']
    for key, title, _, rows in CATEGORIES:
        out.append(
            f'<button type="button" class="chip" data-cat="{key}">{esc(title)} '
            f'<span class="chip-n">{len(rows)}</span></button>'
        )
    return "\n        ".join(out)


def cat_sections() -> str:
    out = []
    for key, title, subtitle, rows in CATEGORIES:
        trs = []
        for word, meaning, ex_de, ex_en in rows:
            hay = f"{word} {meaning} {ex_de} {ex_en}".lower()
            trs.append(
                f'<tr data-search="{esc(hay)}">'
                f'<td class="word-cell">{speak("speak-btn bank-speak", word)} '
                f'<strong>{esc(word)}</strong></td>'
                f'<td class="meaning-cell en-cell">{esc(meaning)}</td>'
                f'<td class="example-cell">{speak("speak-btn bank-speak", ex_de)} '
                f'<span class="ex-de">{esc(ex_de)}</span> '
                f'<span class="ex-en en-cell">{esc(ex_en)}</span></td>'
                f"</tr>"
            )
        out.append(
            f'''      <div class="cat-section" data-cat="{key}">
        <div class="cat-head">
          <h3>{esc(title)}</h3>
          <span class="badge badge-blue cat-count">{len(rows)} words</span>
        </div>
        <p class="subtitle cat-sub">{esc(subtitle)}</p>
        <div class="table-scroll">
          <table class="word-table">
            <thead><tr><th>Word / phrase</th><th>Meaning</th><th>Example phrase</th></tr></thead>
            <tbody>
              {"".join(trs)}
            </tbody>
          </table>
        </div>
      </div>'''
        )
    return "\n".join(out)


def frames() -> str:
    out = []
    for title, rows in SPEAKING_FRAMES:
        trs = []
        for phrase, meaning, tip in rows:
            trs.append(
                f'<tr><td class="word-cell">{speak("speak-btn bank-speak", phrase)} '
                f'<strong>{esc(phrase)}</strong></td>'
                f'<td>{esc(meaning)}</td><td>{esc(tip)}</td></tr>'
            )
        out.append(
            f'''      <h3>{esc(title)}</h3>
      <div class="table-scroll">
        <table class="word-table frame-table">
          <thead><tr><th>Say this (click 🔊)</th><th>Meaning</th><th>When to use it</th></tr></thead>
          <tbody>
            {"".join(trs)}
          </tbody>
        </table>
      </div>'''
        )
    return "\n".join(out)


PAGE = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Exam Words — Speaking-First Vocabulary Bank | Berliner Sprachtest 20h</title>
  <link rel="stylesheet" href="assets/styles.css">
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="index.html">🇩🇪 Berliner Sprachtest 20h Pass Kit</a>
      <nav class="nav-links">
        <a class="nav-btn" href="index.html">🏠 Home</a>
        <a class="nav-btn" href="vocabulary.html">📚 Vocabulary</a>
        <a class="nav-btn" href="strategies.html">Exam Strategies</a>
        <a class="nav-btn" href="writing.html">Writing Playbook</a>
        <a class="nav-btn" href="connectors.html">Connectors Hub</a>
      </nav>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <div class="badge-row">
        <span class="badge badge-blue">Special Focus · Exam Words</span>
        <span class="badge badge-amber">Speaking-first (Teil 5 · 6 · 7) + Reading &amp; Writing</span>
        <span class="badge badge-green">{TOTAL} Words · {N_FRAMES} Speaking Frames · Audio on Every Entry</span>
      </div>
      <h1>Exam Words — Speaking-First Vocabulary Bank</h1>
      <p class="subtitle">The words most likely to appear in the Berliner Sprachtest, organized for the parts where you produce language yourself: <strong>Sprechen Teil 5</strong> (introduce yourself), <strong>Teil 6</strong> (describe a photo) and <strong>Teil 7</strong> (pros &amp; cons discussion). Every entry gives you the <strong>German word</strong>, its <strong>English meaning</strong>, a <strong>🔊 pronunciation button</strong> (word and example sentence) and an <strong>example phrase</strong> you can reuse in the exam. The same high-frequency words also cover Lesen and Schreiben topics.</p>
      <div class="callout callout-tip" style="margin-top:14px;">
        <strong>How to study:</strong> tap 🔊 next to a word to hear it in German (browser voices depend on your device), say it out loud, read the example, then tap <strong>Hide English meanings</strong> and test yourself. Type in the search box to find a word in seconds. These pages are <strong>not part of the 20-hour counter</strong>.
      </div>
    </section>

    <section class="card">
      <h2>1. Where the Words Are Used</h2>
      <p class="subtitle">Oral is <strong>15 points</strong> of the 30-point exam and you need <strong>≥ 7.5</strong> in it. The productive speaking parts are:</p>
      <table>
        <thead><tr><th>Part</th><th>Task</th><th>Time</th><th>What to do with this page</th></tr></thead>
        <tbody>
          <tr><td><strong>Teil 5</strong></td><td>Introduce yourself (name, origin, home, family, work, hobbies, goals)</td><td>~3 min</td><td>Learn the <em>Person &amp; Vorstellung</em> words + the Teil 5 frames. Use them in your fixed 60-second intro.</td></tr>
          <tr><td><strong>Teil 6</strong></td><td>Describe a photo (what you see, what people do, what it means)</td><td>~6 min</td><td>Learn <em>Wohnen, Verkehr, Freizeit, Stadt &amp; Umwelt</em> + adjectives + the Teil 6 frames. Speak in full sentences, never just list nouns.</td></tr>
          <tr><td><strong>Teil 7</strong></td><td>Discuss a question / pros &amp; cons (e.g. Leben auf dem Land vs. in der Stadt)</td><td>~6 min</td><td>Learn <em>Meinung &amp; Diskussion</em> + connectors + the Teil 7 frames. Always give opinion + reason + example.</td></tr>
        </tbody>
      </table>
      <div class="connector-grid">
        <div class="connector-box"><strong>1 · Listen</strong><br>Tap 🔊 on the word, then on the example sentence. Repeat aloud — pronunciation sticks through your mouth, not your eyes.</div>
        <div class="connector-box"><strong>2 · Say it in a sentence</strong><br>Don't memorize isolated words. Memorize the example phrase and change one detail (place, person, time).</div>
        <div class="connector-box"><strong>3 · Test yourself</strong><br>Use <strong>Hide English meanings</strong> (tap a blurred cell to reveal it) and the search box. You can also filter to one topic.</div>
      </div>
    </section>

    <section class="card" id="speaking-frames">
      <h2>2. Speaking Frames — Say These Out Loud</h2>
      <p class="subtitle">Ready-made sentence frames for the three oral parts ({N_FRAMES} phrases). Click 🔊 to hear each one; the example column tells you when to use it. These frames + the words below are enough to fill every speaking minute without switching to English.</p>
      {frames()}
      <div class="callout callout-warn" style="margin-top:12px;">
        <strong>Teil 6 reminder:</strong> the photo task is <strong>spoken, not written</strong>. In practice, write only short keyword notes if they help you — then say the sentences out loud. Aim for 5–6 full sentences: position → people &amp; action → background (früher … heute) → opinion with <em>weil</em>.
      </div>
    </section>

    <section class="card" id="wordbank">
      <h2>3. The Word Bank — {TOTAL} Exam Words</h2>
      <p class="subtitle">Every word has a meaning, a 🔊 audio button, and an example phrase. Filter by topic or search in German or English. <strong>Hide English meanings</strong> turns this into an active recall test; tap any blurred cell to reveal just that meaning.</p>

      <div class="wordbank-tools">
        <div class="bank-search-row">
          <input type="search" id="word-search" class="bank-search" placeholder="🔍 Search German or English (e.g. Miete, appointment, weil …)" aria-label="Search exam words" autocomplete="off">
          <button type="button" class="btn btn-outline" id="toggle-en" aria-pressed="false">🙈 Hide English meanings</button>
        </div>
        <div class="chip-row" role="group" aria-label="Filter by topic">
        {chips()}
        </div>
        <p class="bank-count" id="bank-count">Showing {TOTAL} of {TOTAL} words</p>
      </div>

      <p class="subtitle bank-empty" id="bank-empty" style="display:none;">No words match your search. Try a shorter word, or choose <strong>All words</strong>.</p>

{cat_sections()}
    </section>

    <section class="card callout callout-good">
      <strong>Use the words right away:</strong> open <a href="strategies.html">Exam Strategies</a> for the Teil 5 / 6 templates, <a href="writing.html">Writing Playbook</a> for Teil 4 email phrases, <a href="vocabulary.html">Vocabulary Hub</a> for the topic tables + auto-graded quizzes, and <a href="index.html">Home</a> to continue your next hour. Want audio in every hour? The same 🔊 button appears on every study page.
    </section>
  </main>

  <script src="assets/app.js"></script>
  <script>
    (function () {{
      var input = document.getElementById("word-search");
      var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
      var sections = Array.prototype.slice.call(document.querySelectorAll(".cat-section"));
      var countEl = document.getElementById("bank-count");
      var emptyEl = document.getElementById("bank-empty");
      var total = document.querySelectorAll(".cat-section tbody tr").length;
      var activeCat = "all";

      function apply() {{
        var q = (input.value || "").trim().toLowerCase();
        var shown = 0;
        sections.forEach(function (sec) {{
          var catOK = activeCat === "all" || sec.getAttribute("data-cat") === activeCat;
          var rows = sec.querySelectorAll("tbody tr");
          var visibleInSec = 0;
          Array.prototype.forEach.call(rows, function (row) {{
            var hay = row.getAttribute("data-search") || "";
            var ok = catOK && (!q || hay.indexOf(q) !== -1);
            row.style.display = ok ? "" : "none";
            if (ok) visibleInSec++;
          }});
          sec.style.display = visibleInSec ? "" : "none";
          var badge = sec.querySelector(".cat-count");
          if (badge) badge.textContent = visibleInSec + (visibleInSec === 1 ? " word" : " words");
          shown += visibleInSec;
        }});
        countEl.textContent = "Showing " + shown + " of " + total + " words";
        emptyEl.style.display = shown ? "none" : "";
      }}

      input.addEventListener("input", apply);
      chips.forEach(function (chip) {{
        chip.addEventListener("click", function () {{
          activeCat = chip.getAttribute("data-cat");
          chips.forEach(function (c) {{ c.classList.toggle("active", c === chip); }});
          apply();
        }});
      }});

      var toggle = document.getElementById("toggle-en");
      var bank = document.getElementById("wordbank");
      toggle.addEventListener("click", function () {{
        var hidden = bank.classList.toggle("en-hidden");
        toggle.textContent = hidden ? "👁 Show English meanings" : "🙈 Hide English meanings";
        toggle.setAttribute("aria-pressed", hidden ? "true" : "false");
        if (!hidden) {{
          Array.prototype.forEach.call(bank.querySelectorAll(".revealed"), function (el) {{
            el.classList.remove("revealed");
          }});
        }}
      }});
      bank.addEventListener("click", function (e) {{
        var cell = e.target.closest(".en-cell");
        if (cell && bank.classList.contains("en-hidden")) cell.classList.toggle("revealed");
      }});

      apply();
    }})();
  </script>
</body>
</html>
'''

OUT.write_text(PAGE, encoding="utf-8")
print(f"Wrote {OUT.name}: {TOTAL} words in {len(CATEGORIES)} categories, {N_FRAMES} frames")
