(function () {
  function normalize(str) {
    return (str || "")
      .toLowerCase()
      .replace(/[.,!?;:„“"']/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  /**
   * Renders an auto-graded exercise set into config.rootId.
   * Question shape:
   *   { type: "mcq", prompt, options: [...], answer: <index>, explanation,
   *     optionFeedback: ["", "why option 2 is wrong", ...] }
   *   { type: "gap", prompt, accepted: ["form1","form2"], display: "correct form",
   *     wrongHint: "why a wrong answer is wrong", explanation }
   */
  window.renderExercises = function (config) {
    const root = document.getElementById(config.rootId || "exercises-root");
    if (!root) return;

    const questions = config.questions || [];
    const pageId = config.id || "ex";
    let html = "";

    questions.forEach(function (q, i) {
      const id = pageId + "_" + i;
      html += '<div class="q-block" id="qblock-' + id + '">';
      html += '<div><span class="badge badge-blue">Q' + (i + 1) + " · " + (q.type === "gap" ? "Fill in the blank" : "Multiple choice") + "</span></div>";
      html += '<p style="margin:8px 0 4px;"><strong>' + q.prompt + "</strong></p>";
      if (q.hint) html += '<p class="subtitle" style="font-size:0.85rem;margin:0 0 6px;">' + q.hint + "</p>";

      if (q.type === "mcq") {
        // Shuffle display order, but keep the original index as the value so
        // answer checking and per-option feedback stay mapped correctly.
        const order = q.options.map(function (_, oi) { return oi; });
        for (let a = order.length - 1; a > 0; a--) {
          const b = Math.floor(Math.random() * (a + 1));
          const tmp = order[a]; order[a] = order[b]; order[b] = tmp;
        }
        order.forEach(function (oi) {
          html += '<label class="option-label"><input type="radio" data-exinput name="' + id + '" value="' + oi + '"><span>' + q.options[oi] + "</span></label>";
        });
      } else {
        html += '<input type="text" data-exinput name="' + id + '" placeholder="' + escapeHtml(q.placeholder || "Type your answer…") + '" autocomplete="off" spellcheck="false">';
      }
      html += '<div class="feedback-line" id="fb-' + id + '"></div>';
      html += "</div>";
    });

    html += '<div class="btn-row"><button type="button" class="btn btn-primary" id="' + pageId + '-check">✅ Check Answers</button>';
    html += '<button type="button" class="btn btn-outline" id="' + pageId + '-reset">🔄 Reset</button></div>';
    html += '<div class="score-banner" id="' + pageId + '-banner"></div>';
    root.innerHTML = html;

    const checkBtn = document.getElementById(pageId + "-check");
    const resetBtn = document.getElementById(pageId + "-reset");
    const banner = document.getElementById(pageId + "-banner");

    function evaluate() {
      let correctCount = 0;
      questions.forEach(function (q, i) {
        const id = pageId + "_" + i;
        const block = document.getElementById("qblock-" + id);
        const fb = document.getElementById("fb-" + id);
        let isRight = false;
        let userDisplay = "";
        let chosenIdx = -1;

        if (q.type === "mcq") {
          const sel = document.querySelector('input[name="' + id + '"]:checked');
          const val = sel ? sel.value : "";
          userDisplay = val === "" ? "" : q.options[Number(val)];
          chosenIdx = val === "" ? -1 : Number(val);
          isRight = val === String(q.answer);
        } else {
          const input = document.querySelector('input[name="' + id + '"]');
          const val = input ? input.value : "";
          userDisplay = val;
          const acc = (q.accepted || []).map(normalize);
          isRight = acc.indexOf(normalize(val)) !== -1;
        }

        if (isRight) correctCount += 1;

        block.classList.remove("correct", "wrong");
        block.classList.add(isRight ? "correct" : "wrong");
        if (isRight) {
          fb.innerHTML = "&#10003; Correct! " + (q.explanation || "");
          fb.style.color = "var(--green)";
        } else {
          let reason = "";
          if (q.type === "mcq") {
            if (Array.isArray(q.optionFeedback) && chosenIdx >= 0 && q.optionFeedback[chosenIdx]) {
              reason = "<br>Why your choice is wrong: " + q.optionFeedback[chosenIdx];
            }
          } else if (q.wrongHint) {
            reason = "<br>Hint: " + q.wrongHint;
          }
          const correctDisplay =
            q.type === "mcq"
              ? q.options[Number(q.answer)]
              : q.display || (q.accepted && q.accepted[0]) || "";
          fb.innerHTML =
            "&#10007; " +
            (userDisplay ? 'Your answer: "' + escapeHtml(userDisplay) + '" → ' : "") +
            "Correct: <strong>" + escapeHtml(correctDisplay) + "</strong>. " +
            (q.explanation || "") +
            reason;
          fb.style.color = "var(--accent)";
        }
      });

      const total = questions.length;
      const pct = total ? Math.round((correctCount / total) * 100) : 0;
      banner.style.display = "block";
      if (pct >= 80) {
        banner.className = "score-banner callout-good";
        banner.textContent = "✅ Score: " + correctCount + " / " + total + " (" + pct + "%) — Strong! You are ready for this topic.";
      } else if (pct >= 60) {
        banner.className = "score-banner callout-warn";
        banner.textContent = "⚠️ Score: " + correctCount + " / " + total + " (" + pct + "%) — Review the red corrections above and try again.";
      } else {
        banner.className = "score-banner callout-red";
        banner.textContent = "❌ Score: " + correctCount + " / " + total + " (" + pct + "%) — Study the rules again, then retry.";
      }
    }

    function reset() {
      root.querySelectorAll("input[data-exinput]").forEach(function (el) {
        if (el.type === "radio") el.checked = false;
        else el.value = "";
      });
      questions.forEach(function (q, i) {
        const id = pageId + "_" + i;
        const block = document.getElementById("qblock-" + id);
        const fb = document.getElementById("fb-" + id);
        block.classList.remove("correct", "wrong");
        fb.innerHTML = "";
      });
      banner.style.display = "none";
      banner.textContent = "";
    }

    if (checkBtn) checkBtn.addEventListener("click", evaluate);
    if (resetBtn) resetBtn.addEventListener("click", reset);

    // Enter key on a text input evaluates the whole set
    root.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target && e.target.tagName === "INPUT") {
        e.preventDefault();
        evaluate();
      }
    });
  };
})();
