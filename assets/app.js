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
  };
})();
