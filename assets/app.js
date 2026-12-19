(function () {
  const STORAGE_KEY = "berliner_sprachtest_20h_v1";

  function loadStore() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveStore(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota issues
    }
  }

  // ---------- Progress export / import ----------
  const BACKUP_APP = "berliner-sprachtest-20h";
  const BACKUP_VERSION = 1;
  const APP_URL = "https://gustavoguima86.github.io/german-learning/";

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function dateStamp(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function dateTimeLocal(d) {
    return `${dateStamp(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function isPlainObject(v) {
    return !!v && typeof v === "object" && !Array.isArray(v);
  }

  function normalizeAnswer(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[.,!?;:„“"']/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function formatAnswer(value) {
    if (value === undefined || value === null || String(value).trim() === "") return "(no answer)";
    return String(value).replace(/\r\n/g, "\n").trim();
  }

  function formatChoice(value, options) {
    if (value === undefined || value === null || String(value).trim() === "") return "(no answer)";
    const v = String(value).trim();
    const label = options && Object.prototype.hasOwnProperty.call(options, v) ? options[v] : "";
    return label ? `${v}) ${label}` : v;
  }

  function fenced(text) {
    return "```\n" + String(text).replace(/```/g, "'''") + "\n```";
  }

  function sortKeys(keys) {
    function rank(k) {
      let m = /^hour-(\d+)$/.exec(k);
      if (m) return [0, Number(m[1]), k];
      m = /^exam-(\d+)$/.exec(k);
      if (m) return [1, Number(m[1]), k];
      return [2, 0, k];
    }
    return keys.slice().sort(function (a, b) {
      const ra = rank(a), rb = rank(b);
      if (ra[0] !== rb[0]) return ra[0] - rb[0];
      if (ra[1] !== rb[1]) return ra[1] - rb[1];
      return ra[2] < rb[2] ? -1 : ra[2] > rb[2] ? 1 : 0;
    });
  }

  function recordTitle(key, rec, meta) {
    const m = meta && meta[key];
    if (m) {
      const num = m.hourNum;
      const prefix = /^hour-/.test(key) ? "Hour " : "";
      const head = prefix && num !== undefined && num !== null
        ? prefix + num
        : (num !== undefined && num !== null ? String(num) : key);
      return `${head} — ${m.title || ""}`.trim();
    }
    return key;
  }

  function renderRecordMarkdown(key, rec, meta) {
    const m = (meta && meta[key]) || null;
    const lines = [];
    lines.push(`## ${recordTitle(key, rec, meta)}  (\`${key}\`)`);
    const details = [];
    details.push(`- **Status:** ${rec.completed ? "completed" : "in progress / not checked"}`);
    if (rec.autoTotal !== undefined) {
      details.push(`- **Saved auto-graded score:** ${rec.autoCorrect} / ${rec.autoTotal} (${rec.pct}%)`);
    }
    details.push(`- **Last updated:** ${rec.updatedAt ? dateTimeLocal(new Date(rec.updatedAt)) : "unknown"}`);
    if (m && m.page) details.push(`- **Page:** ${m.page}`);
    lines.push(details.join("\n"));
    lines.push("");

    const answers = isPlainObject(rec.answers) ? rec.answers : null;
    if (!answers) {
      lines.push("_No readable answers stored in this record. Raw record:_");
      lines.push(fenced(JSON.stringify(rec, null, 2)));
      lines.push("");
      return lines;
    }

    const used = {};
    function markUsed(name) {
      if (name) used[name] = true;
    }

    if (m) {
      const field = m.photoField;
      if (field) {
        markUsed(field.name);
        lines.push(`### Photo practice (Teil 6) · \`${field.name}\``);
        if (field.prompt) lines.push(`**Prompt:** ${field.prompt}`);
        if (field.rubric) lines.push(`**Rubric / target:** ${field.rubric}`);
        lines.push("**Your response:**");
        lines.push(fenced(formatAnswer(answers[field.name])));
        lines.push("");
      }

      (m.questions || []).forEach(function (q, idx) {
        const qNum = idx + 1;
        const kind = q.kind || "question";
        const kindLabel =
          kind === "mcq" ? "multiple choice" :
          kind === "gap" ? "fill in the blank" :
          kind === "rf" ? "richtig / falsch" :
          kind === "open" ? "open answer" : kind;
        lines.push(`### Q${qNum} · ${q.typeLabel || q.name} [${kindLabel}]`);
        if (q.contextTitle) lines.push(`**Context:** ${q.contextTitle}`);
        if (q.prompt) lines.push(`**Prompt:** ${q.prompt}`);
        lines.push("");

        if (kind === "mcq") {
          markUsed(q.name);
          const val = answers[q.name] || "";
          const right = String(val) === String(q.correct);
          const options = m.options && m.options[q.name];
          lines.push(`- **Your answer:** ${formatChoice(val, options)}`);
          lines.push(`- **Correct answer:** ${formatChoice(q.correct, options)}`);
          lines.push(`- **Result:** ${right ? "✅ CORRECT" : "❌ WRONG"}`);
          if (q.explanation) lines.push(`- **Explanation:** ${q.explanation}`);
        } else if (kind === "gap") {
          markUsed(q.name);
          const val = answers[q.name] || "";
          const accepted = (q.accepted && q.accepted.length ? q.accepted : [q.correct]).map(normalizeAnswer);
          const right = accepted.indexOf(normalizeAnswer(val)) !== -1;
          lines.push(`- **Your answer:** ${formatAnswer(val)}`);
          lines.push(`- **Correct answer:** ${formatAnswer(q.correct)}`);
          if (q.accepted && q.accepted.length > 1) lines.push(`- **Also accepted:** ${q.accepted.join(", ")}`);
          lines.push(`- **Result:** ${right ? "✅ CORRECT" : "❌ WRONG"}`);
          if (q.explanation) lines.push(`- **Explanation:** ${q.explanation}`);
        } else if (kind === "rf") {
          (q.items || []).forEach(function (item) {
            markUsed(item.name);
            const val = answers[item.name] || "";
            const right = String(val) === String(item.correct);
            lines.push(`- **${item.statement}**`);
            lines.push(`  - Your answer: ${formatAnswer(val)} · Correct: ${item.correct} · ${right ? "✅ CORRECT" : "❌ WRONG"}`);
            if (item.explanation) lines.push(`  - Explanation: ${item.explanation}`);
          });
        } else if (kind === "open") {
          markUsed(q.name);
          if (q.rubric) lines.push(`- **Checklist / rubric:** ${q.rubric}`);
          lines.push("- **Your response:**");
          lines.push(fenced(formatAnswer(answers[q.name])));
        } else {
          markUsed(q.name);
          lines.push(`- **Your answer:** ${formatAnswer(answers[q.name])}`);
        }
        lines.push("");
      });
    }

    // Never lose inputs that the metadata doesn't know about (e.g. photo answers).
    Object.keys(answers).forEach(function (name) {
      if (used[name]) return;
      lines.push(`### Other input · \`${name}\``);
      lines.push(fenced(formatAnswer(answers[name])));
      lines.push("");
    });
    return lines;
  }

  function buildMarkdown() {
    const store = loadStore();
    const meta = window.PROGRESS_META || {};
    const keys = Object.keys(store);
    const now = new Date();
    const lines = [];
    lines.push("# Berliner Sprachtest 20h — Answers Export");
    lines.push("");
    lines.push(`- **Exported:** ${dateTimeLocal(now)}`);
    lines.push(`- **Source:** ${APP_URL}`);
    lines.push(`- **Storage key:** \`${STORAGE_KEY}\``);
    const hourKeys = keys.filter(function (k) { return /^hour-\d+$/.test(k); });
    const examKeys = keys.filter(function (k) { return /^exam-\d+$/.test(k); });
    const hoursDone = hourKeys.filter(function (k) { return store[k] && store[k].completed; }).length;
    const examsDone = examKeys.filter(function (k) { return store[k] && store[k].completed; }).length;
    lines.push(`- **Records:** ${keys.length} (${hoursDone} hour${hoursDone === 1 ? "" : "s"} completed, ${examsDone} exam${examsDone === 1 ? "" : "s"} completed)`);
    lines.push("");
    lines.push("**How to use:** send this file (or its text) to your coach to check your answers and update the progress docs. To restore progress on another device, use the **JSON backup** file instead (Backup & Export → Import backup).");
    lines.push("");
    if (keys.length === 0) {
      lines.push("_No saved answers found in this browser yet. Open an Hour or Exam page, click **Check Answers & Collect Q&A**, then export again._");
      lines.push("");
      lines.push("---");
      lines.push("");
      lines.push("_End of export (0 records)._");
      return lines.join("\n");
    }
    lines.push("---");
    lines.push("");
    sortKeys(keys).forEach(function (key) {
      const rec = store[key];
      if (!isPlainObject(rec)) return;
      const recLines = renderRecordMarkdown(key, rec, meta);
      while (recLines.length && recLines[recLines.length - 1] === "") recLines.pop();
      Array.prototype.push.apply(lines, recLines);
      lines.push("");
      lines.push("---");
      lines.push("");
    });
    lines.push(`_End of export (${keys.length} record${keys.length === 1 ? "" : "s"})._`);
    lines.push("");
    return lines.join("\n");
  }

  function buildBackup() {
    const store = loadStore();
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      source: APP_URL,
      storageKey: STORAGE_KEY,
      records: Object.keys(store).length,
      data: store,
    };
  }

  function parseBackup(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      throw new Error("Not a valid JSON file.");
    }
    let data = parsed;
    if (isPlainObject(parsed) && parsed.app === BACKUP_APP && isPlainObject(parsed.data)) {
      data = parsed.data;
    } else if (isPlainObject(parsed) && parsed.storageKey === STORAGE_KEY && isPlainObject(parsed.data)) {
      data = parsed.data;
    }
    if (!isPlainObject(data)) throw new Error("Unrecognized backup format.");
    const clean = {};
    Object.keys(data).forEach(function (key) {
      if (isPlainObject(data[key])) clean[key] = data[key];
    });
    if (Object.keys(clean).length === 0) throw new Error("The backup contains no saved records.");
    return clean;
  }

  // Merge restored records into current progress. For the same hour/exam, the
  // record with the newer updatedAt wins; local-only records are kept.
  function mergeStore(incoming) {
    const local = loadStore();
    const merged = Object.assign({}, local);
    let added = 0, updated = 0, keptLocal = 0, unchanged = 0;
    Object.keys(incoming).forEach(function (key) {
      const inc = incoming[key];
      if (!isPlainObject(inc)) return;
      const cur = merged[key];
      if (!cur) {
        merged[key] = inc;
        added += 1;
        return;
      }
      if (JSON.stringify(cur) === JSON.stringify(inc)) {
        unchanged += 1;
        return;
      }
      const curT = Date.parse(cur.updatedAt || 0) || 0;
      const incT = Date.parse(inc.updatedAt || 0) || 0;
      if (incT >= curT) {
        merged[key] = inc;
        updated += 1;
      } else {
        keptLocal += 1;
      }
    });
    saveStore(merged);
    return { added, updated, keptLocal, unchanged, total: Object.keys(merged).length };
  }

  function downloadFile(filename, text, mime) {
    const blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        // fall through to execCommand
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  window.ProgressBackup = {
    STORAGE_KEY: STORAGE_KEY,
    buildBackup: buildBackup,
    parseBackup: parseBackup,
    mergeStore: mergeStore,
    buildMarkdown: buildMarkdown,
    backupFilename: function () { return `berliner-sprachtest-backup-${dateStamp(new Date())}.json`; },
    markdownFilename: function () { return `berliner-sprachtest-answers-${dateStamp(new Date())}.md`; },
    exportBackupFile: function () {
      downloadFile(window.ProgressBackup.backupFilename(), JSON.stringify(buildBackup(), null, 2), "application/json");
    },
    exportMarkdownFile: function () {
      downloadFile(window.ProgressBackup.markdownFilename(), buildMarkdown(), "text/markdown;charset=utf-8");
    },
    copyMarkdown: function () { return copyToClipboard(buildMarkdown()); },
  };

  window.speakGerman = function (text) {
    if (!("speechSynthesis" in window)) {
      alert("Text-to-speech is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "de-DE";
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  };

  // Wire up speak buttons
  document.addEventListener("click", function (e) {
    const btn = e.target.closest("[data-speak]");
    if (btn) {
      window.speakGerman(btn.getAttribute("data-speak"));
    }
    const card = e.target.closest(".flashcard");
    if (card) {
      card.classList.toggle("flipped");
    }
  });

  // Image fallback handler
  document.querySelectorAll("img[data-commons]").forEach((img) => {
    img.addEventListener("error", () => {
      const box = img.closest(".photo-box");
      if (box && !box.querySelector(".img-fallback")) {
        const msg = document.createElement("div");
        msg.className = "callout callout-warn img-fallback";
        msg.innerHTML = `Image could not load offline. Open real photo directly: <a href="${img.dataset.commons}" target="_blank" rel="noopener">${img.alt}</a>`;
        box.insertBefore(msg, box.firstChild);
        img.style.display = "none";
      }
    });
  });

  // Lesson test engine
  window.initLessonTest = function (config) {
    const hourId = config.hourId;
    const store = loadStore();
    const saved = store[hourId] || {};

    // Restore saved answers
    if (saved.answers) {
      Object.entries(saved.answers).forEach(([key, val]) => {
        const el = document.querySelector(`[name="${key}"]`);
        if (!el) return;
        if (el.type === "radio") {
          const target = document.querySelector(`[name="${key}"][value="${val}"]`);
          if (target) target.checked = true;
        } else {
          el.value = val;
        }
      });
    }

    // Timer
    let secondsLeft = (config.minutes || 15) * 60;
    let timerHandle = null;
    const timerEl = document.getElementById("timer-display");
    const startBtn = document.getElementById("start-timer-btn");

    function renderTimer() {
      if (!timerEl) return;
      const m = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
      const s = String(secondsLeft % 60).padStart(2, "0");
      timerEl.textContent = `${m}:${s}`;
    }
    renderTimer();

    if (startBtn) {
      startBtn.addEventListener("click", () => {
        if (timerHandle) {
          clearInterval(timerHandle);
          timerHandle = null;
          startBtn.textContent = "▶ Resume Timer";
          return;
        }
        startBtn.textContent = "⏸ Pause Timer";
        timerHandle = setInterval(() => {
          if (secondsLeft <= 0) {
            clearInterval(timerHandle);
            timerHandle = null;
            startBtn.textContent = "⏰ Time's Up";
            return;
          }
          secondsLeft -= 1;
          renderTimer();
        }, 1000);
      });
    }

    function readUserInputs() {
      const answers = {};
      document.querySelectorAll("[data-qinput]").forEach((el) => {
        const name = el.getAttribute("name");
        if (el.type === "radio") {
          if (el.checked) answers[name] = el.value;
          else if (!(name in answers)) answers[name] = "";
        } else {
          answers[name] = el.value.trim();
        }
      });
      return answers;
    }

    function normalizeText(str) {
      return (str || "")
        .toLowerCase()
        .replace(/[.,!?;:„“"']/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }

    function checkAndCollect(showFeedback) {
      const answers = readUserInputs();
      let autoCorrect = 0;
      let autoTotal = 0;
      const reportLines = [];

      reportLines.push(`=== BERLINER SPRACHTEST 20H STUDY REPORT ===`);
      reportLines.push(`Lesson: Hour ${config.hourNum} — ${config.title}`);
      reportLines.push(`Date: ${new Date().toISOString().slice(0, 16).replace("T", " ")}`);
      reportLines.push("");

      if (config.photoField) {
        const photoVal = answers[config.photoField.name] || "";
        reportLines.push(`--- Photo Practice (Teil 6): ${config.photoField.prompt} ---`);
        reportLines.push(`Target: ${config.photoField.rubric}`);
        reportLines.push(`User Response:\n${photoVal || "(no photo description written)"}`);
        reportLines.push("");
        const pfb = document.getElementById(`fb-${config.photoField.name}`);
        if (showFeedback && pfb) {
          pfb.innerHTML = photoVal
            ? "📝 Photo description saved and added to your Q&A report below!"
            : "⚠️ Optional tip: write 3–5 sentences under the photo above so I can evaluate your Teil 6 speaking too.";
          pfb.style.color = photoVal ? "var(--blue)" : "var(--amber)";
        }
      }

      config.questions.forEach((q, idx) => {
        const qNum = idx + 1;
        reportLines.push(`--- Q${qNum}: [${q.typeLabel}] ${q.prompt} ---`);
        if (q.contextTitle) {
          reportLines.push(`Context: ${q.contextTitle}`);
        }

        if (q.kind === "mcq" || q.kind === "gap") {
          autoTotal += 1;
          const userVal = answers[q.name] || "";
          let isRight = false;
          if (q.kind === "mcq") {
            isRight = userVal === q.correct;
          } else {
            const accepted = (q.accepted || [q.correct]).map(normalizeText);
            isRight = accepted.includes(normalizeText(userVal));
          }
          if (isRight) autoCorrect += 1;

          const block = document.getElementById(`qblock-${q.name}`);
          const fb = document.getElementById(`fb-${q.name}`);
          if (showFeedback && block && fb) {
            block.classList.remove("correct", "wrong");
            block.classList.add(isRight ? "correct" : "wrong");
            fb.innerHTML = isRight
              ? `✅ Correct! ${q.explanation || ""}`
              : `❌ Your answer: "${userVal || "(empty)"}" → Correct: "${q.correct}". ${q.explanation || ""}`;
          }
          reportLines.push(`User Answer: ${userVal || "(no answer)"}`);
          reportLines.push(`Expected: ${q.correct} -> ${isRight ? "CORRECT" : "WRONG"}`);
        } else if (q.kind === "rf") {
          q.items.forEach((item) => {
            autoTotal += 1;
            const userVal = answers[item.name] || "";
            const isRight = userVal === item.correct;
            if (isRight) autoCorrect += 1;

            const fb = document.getElementById(`fb-${item.name}`);
            if (showFeedback && fb) {
              fb.innerHTML = isRight
                ? `✅ Correct (${item.correct}). ${item.explanation || ""}`
                : `❌ You picked "${userVal || "(empty)"}" → Correct: "${item.correct}". ${item.explanation || ""}`;
              fb.style.color = isRight ? "var(--green)" : "var(--accent)";
            }
            reportLines.push(`  • ${item.statement}`);
            reportLines.push(`    User: ${userVal || "(no answer)"} | Expected: ${item.correct} -> ${isRight ? "CORRECT" : "WRONG"}`);
          });
          const block = document.getElementById(`qblock-${q.name}`);
          if (showFeedback && block) {
            const allItemRight = q.items.every((it) => answers[it.name] === it.correct);
            block.classList.remove("correct", "wrong");
            block.classList.add(allItemRight ? "correct" : "wrong");
          }
        } else if (q.kind === "open") {
          const userVal = answers[q.name] || "";
          const fb = document.getElementById(`fb-${q.name}`);
          if (showFeedback && fb) {
            fb.innerHTML = `📝 Saved for AI grading! Compare against the checklist: ${q.rubric || ""}`;
            fb.style.color = "var(--blue)";
          }
          reportLines.push(`Checklist / Target: ${q.rubric || ""}`);
          reportLines.push(`User Response:\n${userVal || "(no response written)"}`);
        }
        reportLines.push("");
      });

      const pct = autoTotal > 0 ? Math.round((autoCorrect / autoTotal) * 100) : 100;
      const summaryHeader =
        autoTotal > 0
          ? `Auto-Graded Score: ${autoCorrect} / ${autoTotal} (${pct}%)`
          : `Open-Ended Practice (Send below responses to Antigravity for grading)`;

      reportLines.splice(3, 0, summaryHeader);
      reportLines.push(`Please grade my open answers (if any), tell me if I passed Hour ${config.hourNum}, and list the exact fixes I need.`);

      const banner = document.getElementById("score-banner");
      if (showFeedback && banner) {
        banner.style.display = "block";
        if (autoTotal === 0) {
          banner.className = "score-banner callout-tip";
          banner.textContent = "Responses saved and collected below! Copy the report and paste it to Antigravity for grading.";
        } else if (pct >= 75) {
          banner.className = "score-banner callout-good";
          banner.textContent = `✅ ${summaryHeader} — Strong pass on the auto-graded part! Now copy the collected report below for AI feedback on your open answers.`;
        } else {
          banner.className = "score-banner callout-warn";
          banner.textContent = `⚠️ ${summaryHeader} — Review the red corrections above, then copy the collected report below so Antigravity can target your weak spots.`;
        }
      }

      const reportBox = document.getElementById("collected-report");
      if (reportBox) {
        reportBox.value = reportLines.join("\n");
      }

      // Persist progress
      const latest = loadStore();
      latest[hourId] = {
        completed: true,
        autoCorrect,
        autoTotal,
        pct,
        answers,
        updatedAt: new Date().toISOString(),
      };
      saveStore(latest);
    }

    const checkBtn = document.getElementById("check-collect-btn");
    if (checkBtn) {
      checkBtn.addEventListener("click", () => checkAndCollect(true));
    }

    const copyBtn = document.getElementById("copy-report-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        checkAndCollect(true);
        const reportBox = document.getElementById("collected-report");
        if (!reportBox) return;
        try {
          await navigator.clipboard.writeText(reportBox.value);
          copyBtn.textContent = "✅ Copied! Paste in chat";
          setTimeout(() => (copyBtn.textContent = "📋 Copy Q&A Report for AI Check"), 2500);
        } catch {
          reportBox.select();
          document.execCommand("copy");
          copyBtn.textContent = "✅ Selected & Copied!";
          setTimeout(() => (copyBtn.textContent = "📋 Copy Q&A Report for AI Check"), 2500);
        }
      });
    }

    const downloadBtn = document.getElementById("download-report-btn");
    if (downloadBtn) {
      downloadBtn.addEventListener("click", () => {
        checkAndCollect(true);
        const reportBox = document.getElementById("collected-report");
        if (!reportBox) return;
        const blob = new Blob([reportBox.value], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${hourId}-test-report.txt`;
        a.click();
        URL.revokeObjectURL(url);
      });
    }

    const resetBtn = document.getElementById("reset-test-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        const latest = loadStore();
        delete latest[hourId];
        saveStore(latest);
        location.reload();
      });
    }

    // Populate initial report if already saved
    if (saved.completed) {
      checkAndCollect(false);
    }
  };

  // Index dashboard initializer
  window.initDashboard = function (totalHours, totalExams) {
    function storeStats() {
      const store = loadStore();
      let hoursDone = 0, examsDone = 0, last = 0;
      Object.keys(store).forEach(function (key) {
        const rec = store[key] || {};
        if (rec.completed) {
          if (/^hour-\d+$/.test(key)) hoursDone += 1;
          else if (/^exam-\d+$/.test(key)) examsDone += 1;
        }
        const t = Date.parse(rec.updatedAt || 0) || 0;
        if (t > last) last = t;
      });
      return {
        records: Object.keys(store).length,
        hoursDone: hoursDone,
        examsDone: examsDone,
        last: last ? dateTimeLocal(new Date(last)) : null,
      };
    }

    function refresh() {
      const store = loadStore();
      let doneCount = 0;
      for (let i = 1; i <= totalHours; i++) {
        const id = `hour-${String(i).padStart(2, "0")}`;
        const rec = store[id];
        const card = document.getElementById(`card-${id}`);
        const statusEl = document.getElementById(`status-${id}`);
        if (rec && rec.completed) {
          doneCount += 1;
          if (card) card.classList.add("done");
          if (statusEl) {
            statusEl.className = "badge badge-green";
            statusEl.textContent =
              rec.autoTotal > 0 ? `Done · ${rec.autoCorrect}/${rec.autoTotal} (${rec.pct}%)` : "Done · Completed";
          }
        }
      }
      if (totalExams) {
        for (let j = 1; j <= totalExams; j++) {
          const eid = `exam-${String(j).padStart(2, "0")}`;
          const rec = store[eid];
          const card = document.getElementById(`card-${eid}`);
          const statusEl = document.getElementById(`status-${eid}`);
          if (rec && rec.completed) {
            if (card) card.classList.add("done");
            if (statusEl) {
              statusEl.className = "badge badge-green";
              statusEl.textContent =
                rec.autoTotal > 0 ? `Done · Lesen ${rec.autoCorrect}/${rec.autoTotal}` : "Done";
            }
          }
        }
      }
      const bar = document.getElementById("overall-progress-bar");
      const txt = document.getElementById("overall-progress-text");
      const pct = Math.round((doneCount / totalHours) * 100);
      if (bar) bar.style.width = `${pct}%`;
      if (txt) txt.textContent = `${doneCount} / ${totalHours} Hours Completed (${pct}%)`;

      const summaryEl = document.getElementById("backup-summary");
      if (summaryEl) {
        const st = storeStats();
        if (st.records === 0) {
          summaryEl.textContent = "No saved answers in this browser yet. Open an Hour or Exam page and click “Check Answers & Collect Q&A” first.";
        } else {
          summaryEl.textContent =
            `Saved in this browser: ${st.hoursDone} / ${totalHours} hours · ${st.examsDone} / ${totalExams || 10} exams · ${st.records} record${st.records === 1 ? "" : "s"} total` +
            (st.last ? ` · last saved ${st.last}` : "") + ".";
        }
      }
    }

    function setStatus(msg, isError) {
      const el = document.getElementById("backup-status");
      if (!el) return;
      el.textContent = msg;
      el.style.color = isError ? "var(--accent)" : "var(--green)";
    }

    refresh();

    const btnExportBackup = document.getElementById("btn-export-backup");
    if (btnExportBackup) {
      btnExportBackup.addEventListener("click", function () {
        const n = Object.keys(loadStore()).length;
        window.ProgressBackup.exportBackupFile();
        if (n === 0) setStatus("⚠️ Downloaded an empty backup — no saved answers yet.", true);
        else setStatus(`✅ Backup downloaded (${n} record${n === 1 ? "" : "s"}). Keep this JSON file to restore your progress on another device.`);
      });
    }

    const btnExportAnswers = document.getElementById("btn-export-answers");
    if (btnExportAnswers) {
      btnExportAnswers.addEventListener("click", function () {
        const n = Object.keys(loadStore()).length;
        window.ProgressBackup.exportMarkdownFile();
        if (n === 0) setStatus("⚠️ Downloaded an empty answers file — nothing saved yet.", true);
        else setStatus(`✅ Answers file downloaded (${n} record${n === 1 ? "" : "s"}). Send this .md file to your coach to check and update the docs.`);
      });
    }

    const btnCopyAnswers = document.getElementById("btn-copy-answers");
    if (btnCopyAnswers) {
      btnCopyAnswers.addEventListener("click", async function () {
        const n = Object.keys(loadStore()).length;
        const markdown = window.ProgressBackup.buildMarkdown();
        const ok = await window.ProgressBackup.copyMarkdown();
        if (ok) {
          if (n === 0) setStatus("⚠️ Copied an empty export — no saved answers yet.", true);
          else setStatus(`✅ Copied all answers as Markdown (${n} record${n === 1 ? "" : "s"}) — paste it into the chat with your coach.`);
        } else {
          setStatus("❌ Clipboard was blocked. Use “Download answers (.md)” instead.", true);
        }
      });
    }

    const btnImport = document.getElementById("btn-import-backup");
    const fileInput = document.getElementById("import-backup-file");
    if (btnImport && fileInput) {
      btnImport.addEventListener("click", function () { fileInput.click(); });
      fileInput.addEventListener("change", function () {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function () {
          try {
            const incoming = window.ProgressBackup.parseBackup(String(reader.result || ""));
            const n = Object.keys(incoming).length;
            const ok = window.confirm(
              `Import ${n} record${n === 1 ? "" : "s"} from “${file.name}”?\n\n` +
              "Your current progress is merged: for the same hour/exam the newer record wins, and other local records are kept."
            );
            if (!ok) {
              fileInput.value = "";
              return;
            }
            const result = window.ProgressBackup.mergeStore(incoming);
            refresh();
            setStatus(
              `✅ Import complete: ${result.added} added, ${result.updated} updated, ${result.keptLocal} kept as newer locally, ${result.unchanged} unchanged. Total records now: ${result.total}.`
            );
          } catch (err) {
            setStatus("❌ Import failed: " + (err && err.message ? err.message : "invalid file"), true);
          }
          fileInput.value = "";
        };
        reader.onerror = function () {
          setStatus("❌ Could not read the selected file. Try again.", true);
          fileInput.value = "";
        };
        reader.readAsText(file);
      });
    }
  };
})();
