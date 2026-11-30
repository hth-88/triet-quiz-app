(() => {
  "use strict";

  const STORAGE_KEY = "triet_mln_progress_v1";
  const LAST_POS_KEY = "triet_mln_last_pos_v1";
  const THEME_KEY = "triet_mln_theme_v1";

  const state = {
    questions: [],
    questionsById: new Map(),
    theoryById: new Map(),
    explanationsById: {}, // Phase 2 slot: { [qid]: { why, tip, hint? } }
    progress: {}, // { [qid]: { status: 'unseen'|'correct'|'wrong', streak, wrongCount, mastered } }
    lastPosition: { ALL: null, C1: null, C2: null, C3: null },
    activeTab: "study",

    // Study state
    studyChapter: "all", // 'all' | '1' | '2' | '3'
    studyStatusFilter: "all", // 'all' | 'todo' | 'wrong' | 'correct'
    shuffleQuestions: false,
    shuffleOptions: false,
    studyQueue: [], // [{ qid, optionOrder, selectedKey }]
    studyIndex: 0,
    showHint: false,
    showExplain: false,

    // Speed Read state
    speedChapter: "all",
    speedQuery: "",
    speedLimit: 60,

    // Mock Exam state
    examMode: "full", // 'full' | '1' | '2' | '3'
    examStatus: "idle", // 'idle' | 'active' | 'finished'
    examItems: [], // [{ qid, optionOrder, selectedKey }]
    examIndex: 0,
    examSecondsLeft: 40 * 60,
    examTimerId: null,
    examReviewFilter: "wrong",
  };

  const $ = (id) => document.getElementById(id);

  // ---------------- MIGRATION & STORAGE ----------------
  function normalizeProgressEntry(raw) {
    if (!raw || typeof raw !== "object") {
      return { status: "unseen", streak: 0, wrongCount: 0, mastered: false };
    }
    let streak = Number(raw.streak) || 0;
    const wrongCount = Number(raw.wrongCount) || 0;
    let mastered = Boolean(raw.mastered);
    let status = raw.status;

    if (status !== "unseen" && status !== "correct" && status !== "wrong") {
      // Backward-compatible migration from legacy schema { streak, wrongCount, mastered }
      if (mastered || streak > 0) {
        status = "correct";
      } else if (wrongCount > 0) {
        status = "wrong";
      } else {
        status = "unseen";
      }
    }

    // Enforce invariant: wrong cannot be mastered
    if (status === "wrong") {
      streak = 0;
      mastered = false;
    } else if (status === "unseen") {
      streak = 0;
      mastered = false;
    }

    return { status, streak, wrongCount, mastered };
  }

  function migrateProgressMap(rawMap) {
    const out = {};
    if (!rawMap || typeof rawMap !== "object") return out;
    for (const [qid, entry] of Object.entries(rawMap)) {
      if (entry && typeof entry === "object") {
        out[qid] = normalizeProgressEntry(entry);
      }
    }
    return out;
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Support both flat map and wrapped { progress }
        const source = parsed && parsed.progress && typeof parsed.progress === "object" ? parsed.progress : parsed;
        state.progress = migrateProgressMap(source);
      }
    } catch {
      state.progress = {};
    }

    try {
      const rawPos = localStorage.getItem(LAST_POS_KEY);
      if (rawPos) {
        const parsedPos = JSON.parse(rawPos);
        if (parsedPos && typeof parsedPos === "object") {
          state.lastPosition = {
            ALL: parsedPos.ALL || null,
            C1: parsedPos.C1 || null,
            C2: parsedPos.C2 || null,
            C3: parsedPos.C3 || null,
          };
        }
      }
    } catch {
      state.lastPosition = { ALL: null, C1: null, C2: null, C3: null };
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      // Ignore quota errors
    }
    updateHeaderStats();
  }

  function saveLastPosition() {
    try {
      localStorage.setItem(LAST_POS_KEY, JSON.stringify(state.lastPosition));
    } catch {
      // Ignore quota errors
    }
  }

  function getProg(qid) {
    if (!state.progress[qid]) {
      state.progress[qid] = { status: "unseen", streak: 0, wrongCount: 0, mastered: false };
    }
    return state.progress[qid];
  }

  function getStatus(qid) {
    return state.progress[qid]?.status || "unseen";
  }

  function getScopeKey(chapter) {
    return chapter === "all" ? "ALL" : `C${chapter}`;
  }

  function recordLastPosition(qid) {
    // Never overwrite default position when Shuffled or filtered by status
    if (state.shuffleQuestions || state.studyStatusFilter !== "all" || !qid) return;
    const key = getScopeKey(state.studyChapter);
    if (state.lastPosition[key] !== qid) {
      state.lastPosition[key] = qid;
      saveLastPosition();
    }
  }

  // ---------------- THEME ----------------
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    $("btn-theme").textContent = theme === "dark" ? "☀️" : "🌙";
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }

  function initTheme() {
    let saved = "dark";
    try {
      saved = localStorage.getItem(THEME_KEY) || "dark";
    } catch {
      saved = "dark";
    }
    applyTheme(saved === "light" ? "light" : "dark");
  }

  // ---------------- UTILITIES ----------------
  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildOptionOrder(question, doShuffle) {
    const keys = Object.keys(question.options);
    return doShuffle ? shuffleArray(keys) : keys;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function displayLetter(idx) {
    return ["A", "B", "C", "D"][idx] || String(idx + 1);
  }

  function updateHeaderStats() {
    const total = state.questions.length || 511;
    let correct = 0;
    let mastered = 0;
    for (const q of state.questions) {
      const p = state.progress[q.id];
      if (p?.status === "correct") correct++;
      if (p?.status === "correct" && p?.mastered) mastered++;
    }
    const pct = total ? Math.round((correct / total) * 100) : 0;
    $("mastered-text").textContent = `Đúng ${correct}/${total} câu (Đã thuộc ${mastered})`;
    $("mastered-pct").textContent = `${pct}%`;
    $("mastered-bar").style.width = `${pct}%`;
    document.querySelector(".progress-track")?.setAttribute("aria-valuenow", String(correct));
  }

  // ---------------- DROPDOWN & MOBILE DRAWER ----------------
  function closeDataMenu() {
    $("data-menu-dropdown").hidden = true;
    $("btn-data-menu").setAttribute("aria-expanded", "false");
  }

  function toggleDataMenu(e) {
    e.stopPropagation();
    const menu = $("data-menu-dropdown");
    const willOpen = menu.hidden;
    menu.hidden = !willOpen;
    $("btn-data-menu").setAttribute("aria-expanded", String(willOpen));
  }

  function openMobileMap() {
    $("map-drawer-backdrop").hidden = false;
    renderGplxGrid("gplx-grid-mobile", true);
  }

  function closeMobileMap() {
    $("map-drawer-backdrop").hidden = true;
  }

  // ---------------- TABS ----------------
  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === tabName;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      const isActive = panel.id === `tab-${tabName}`;
      panel.hidden = !isActive;
      panel.classList.toggle("active", isActive);
    });

    if (tabName === "speed") renderSpeedList();
    if (tabName === "study") {
      renderStudyCard();
      renderGplxPanels();
    }
  }

  // ---------------- TAB 1: STUDY MODE & GPLX MAP ----------------
  function getScopeQuestions() {
    return state.questions.filter(
      (q) => state.studyChapter === "all" || String(q.chapter) === String(state.studyChapter)
    );
  }

  function computeScopeStats() {
    const scopeQs = getScopeQuestions();
    let correct = 0;
    let wrong = 0;
    for (const q of scopeQs) {
      const st = getStatus(q.id);
      if (st === "correct") correct++;
      else if (st === "wrong") wrong++;
    }
    return {
      total: scopeQs.length,
      done: correct + wrong,
      correct,
      wrong,
    };
  }

  function buildStudyQueue() {
    const scopeQs = getScopeQuestions();
    let pool = scopeQs.filter((q) => {
      const st = getStatus(q.id);
      if (state.studyStatusFilter === "todo") return st === "unseen" || st === "wrong";
      if (state.studyStatusFilter === "wrong") return st === "wrong";
      if (state.studyStatusFilter === "correct") return st === "correct";
      return true;
    });

    if (state.shuffleQuestions) {
      pool = shuffleArray(pool);
    }

    state.studyQueue = pool.map((q) => ({
      qid: q.id,
      optionOrder: buildOptionOrder(q, state.shuffleOptions),
      selectedKey: null,
    }));

    // Restore saved position when NOT shuffled
    if (!state.shuffleQuestions) {
      const savedId = state.lastPosition[getScopeKey(state.studyChapter)];
      const foundIdx = savedId ? state.studyQueue.findIndex((it) => it.qid === savedId) : -1;
      state.studyIndex = foundIdx >= 0 ? foundIdx : 0;
    } else {
      state.studyIndex = 0;
    }

    state.showHint = false;
    state.showExplain = false;
    renderStudyCard();
    renderGplxPanels();
  }

  function renderGplxPanels() {
    const stats = computeScopeStats();
    const statsText = `Đã làm ${stats.done}/${stats.total} • Đúng ${stats.correct} • Sai ${stats.wrong}`;
    $("gplx-stats-desktop").textContent = statsText;
    $("gplx-stats-mobile").textContent = statsText;
    $("gplx-filter-count").textContent = `${state.studyQueue.length} câu`;
    $("scope-wrong-badge").textContent = String(stats.wrong);

    renderGplxGrid("gplx-grid-desktop", false);
    if (!$("map-drawer-backdrop").hidden) {
      renderGplxGrid("gplx-grid-mobile", true);
    }
  }

  function renderGplxGrid(containerId, scrollIntoViewMobile) {
    const grid = $(containerId);
    if (!state.studyQueue.length) {
      grid.innerHTML = `<div class="muted-small" style="grid-column:1/-1;text-align:center;padding:10px 0;">Trống</div>`;
      return;
    }

    const html = state.studyQueue
      .map((item, idx) => {
        const q = state.questionsById.get(item.qid);
        const st = getStatus(item.qid);
        const cls = [
          "gplx-cell",
          st === "correct" ? "status-correct" : st === "wrong" ? "status-wrong" : "",
          idx === state.studyIndex ? "current" : "",
        ]
          .filter(Boolean)
          .join(" ");
        const label = state.studyChapter === "all" ? idx + 1 : q.number;
        return `<button type="button" class="${cls}" data-idx="${idx}" title="Chương ${q.chapter} • Câu ${q.number}">${label}</button>`;
      })
      .join("");
    grid.innerHTML = html;

    const activeCell = grid.querySelector(".gplx-cell.current");
    if (activeCell && (containerId === "gplx-grid-desktop" || scrollIntoViewMobile)) {
      activeCell.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
  }

  function renderHintAndExplanation(question, answered) {
    const hintBox = $("study-hint-box");
    const explainBox = $("study-explain-box");
    const exp = state.explanationsById[question.id];
    const card = state.theoryById.get(question.theory_id);

    if (!answered) {
      explainBox.hidden = true;
      if (!state.showHint) {
        hintBox.hidden = true;
        return;
      }
      // Show conceptual hint without revealing the answer
      if (exp?.hint) {
        $("study-hint-title").textContent = "Gợi ý nhanh";
        $("study-hint-body").textContent = exp.hint;
      } else if (card) {
        $("study-hint-title").textContent = `Chủ đề: ${card.title}`;
        $("study-hint-body").textContent = card.summary;
      } else {
        $("study-hint-title").textContent = "Gợi ý";
        $("study-hint-body").textContent = "Đọc kỹ từ khóa cốt lõi trong đề bài và loại trừ các phương án tuyệt đối hóa.";
      }
      hintBox.hidden = false;
      return;
    }

    // Answered -> hide hint box, show explanation box if toggled on
    hintBox.hidden = true;
    if (!state.showExplain) {
      explainBox.hidden = true;
      return;
    }

    const kwEl = $("study-explain-keywords");
    const trapEl = $("study-explain-trap");

    if (exp && exp.why) {
      $("study-explain-title").textContent = `Giải thích câu ${question.number} (Chương ${question.chapter})`;
      $("study-explain-body").textContent = exp.why;
      kwEl.innerHTML = exp.tip
        ? `<span class="keyword-chip">⚡ Chốt nhanh: ${escapeHtml(exp.tip)}</span>`
        : "";
      if (exp.warn) {
        trapEl.innerHTML = `⚠️ <strong>Lưu ý / Bẫy:</strong> ${escapeHtml(exp.warn)}`;
        trapEl.hidden = false;
      } else {
        trapEl.hidden = true;
      }
      explainBox.hidden = false;
    } else if (card) {
      $("study-explain-title").textContent = card.title;
      $("study-explain-body").textContent = card.summary;
      kwEl.innerHTML = (card.keywords || [])
        .map((kw) => `<span class="keyword-chip">${escapeHtml(kw)}</span>`)
        .join("");
      if (card.trap) {
        trapEl.innerHTML = `⚠️ <strong>Bẫy hay nhầm:</strong> ${escapeHtml(card.trap)}`;
        trapEl.hidden = false;
      } else {
        trapEl.hidden = true;
      }
      explainBox.hidden = false;
    } else {
      explainBox.hidden = true;
    }
  }

  function renderStudyCard() {
    const emptyEl = $("study-empty");
    const wrapEl = $("study-card-wrap");
    if (!state.studyQueue.length) {
      emptyEl.hidden = false;
      wrapEl.hidden = true;
      const msgMap = {
        wrong: "Tuyệt vời! Bạn không còn câu nào đang bị sai trong phạm vi này.",
        todo: "Xuất sắc! Bạn đã trả lời đúng tất cả các câu trong phạm vi này.",
        correct: "Chưa có câu nào làm đúng trong phạm vi này. Hãy bắt đầu ôn tập ngay!",
        all: "Không có câu hỏi nào phù hợp.",
      };
      $("study-empty-msg").textContent = msgMap[state.studyStatusFilter] || msgMap.all;
      return;
    }

    emptyEl.hidden = true;
    wrapEl.hidden = false;

    const item = state.studyQueue[state.studyIndex];
    const q = state.questionsById.get(item.qid);
    const prog = getProg(q.id);

    $("study-pos").textContent = `${state.studyIndex + 1} / ${state.studyQueue.length}`;
    $("study-qid").textContent = `Chương ${q.chapter} • Câu ${q.number}`;

    // Single, conflict-free status badge
    const statusBadge = $("study-status-badge");
    statusBadge.className = "badge";
    if (prog.status === "wrong") {
      statusBadge.classList.add("badge-danger");
      statusBadge.textContent = "✗ Đang sai";
    } else if (prog.status === "correct" && prog.mastered) {
      statusBadge.classList.add("badge-success");
      statusBadge.textContent = "✓ Đã thuộc";
    } else if (prog.status === "correct") {
      statusBadge.classList.add("badge-success");
      statusBadge.textContent = "✓ Đã đúng";
    } else {
      statusBadge.classList.add("badge-neutral");
      statusBadge.textContent = "Chưa làm";
    }

    $("study-streak").textContent = `Chuỗi: ${Math.min(prog.streak, 2)}/2`;
    const wrongStat = $("study-wrong-stat");
    if (prog.wrongCount > 0) {
      wrongStat.hidden = false;
      wrongStat.textContent = `Sai: ${prog.wrongCount}`;
    } else {
      wrongStat.hidden = true;
    }

    $("study-question-text").textContent = q.question;

    const optsEl = $("study-options");
    optsEl.innerHTML = "";
    const answered = item.selectedKey !== null;

    item.optionOrder.forEach((origKey, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.disabled = answered;

      if (answered) {
        if (origKey === q.answer) {
          btn.classList.add("correct");
        } else if (origKey === item.selectedKey) {
          btn.classList.add("wrong");
        }
      }

      btn.innerHTML = `
        <span class="option-key">${displayLetter(idx)}</span>
        <span class="option-text">${escapeHtml(q.options[origKey])}</span>
      `;
      btn.addEventListener("click", () => handleStudyAnswer(origKey));
      optsEl.appendChild(btn);
    });

    $("btn-study-prev").disabled = state.studyIndex === 0;
    $("btn-study-next").disabled = state.studyIndex >= state.studyQueue.length - 1;

    if (!answered) {
      $("btn-toggle-hint").textContent = state.showHint ? "🙈 Ẩn gợi ý (H)" : "💡 Gợi ý (H)";
    } else {
      $("btn-toggle-hint").textContent = state.showExplain ? "🙈 Ẩn giải thích (H)" : "📚 Xem giải thích (H)";
    }

    renderHintAndExplanation(q, answered);
  }

  function handleStudyAnswer(origKey) {
    const item = state.studyQueue[state.studyIndex];
    if (!item || item.selectedKey !== null) return;

    const q = state.questionsById.get(item.qid);
    const prog = getProg(q.id);
    item.selectedKey = origKey;

    if (origKey === q.answer) {
      prog.status = "correct";
      prog.streak = (prog.streak || 0) + 1;
      if (prog.streak >= 2) {
        prog.mastered = true;
      }
    } else {
      prog.status = "wrong";
      prog.wrongCount = (prog.wrongCount || 0) + 1;
      prog.streak = 0;
      prog.mastered = false;
    }

    state.showHint = false;
    state.showExplain = true;
    recordLastPosition(q.id);
    saveProgress();
    renderStudyCard();
    renderGplxPanels();
  }

  function jumpToStudyIndex(idx) {
    if (idx < 0 || idx >= state.studyQueue.length) return;
    state.studyIndex = idx;
    const item = state.studyQueue[state.studyIndex];
    state.showHint = false;
    state.showExplain = item.selectedKey !== null;
    recordLastPosition(item.qid);
    renderStudyCard();
    renderGplxPanels();
  }

  function studyNext() {
    if (state.studyIndex < state.studyQueue.length - 1) {
      jumpToStudyIndex(state.studyIndex + 1);
    }
  }

  function studyPrev() {
    if (state.studyIndex > 0) {
      jumpToStudyIndex(state.studyIndex - 1);
    }
  }

  // ---------------- TAB 2: SPEED READ / KEYWORD MODE ----------------
  function getFilteredSpeedQuestions() {
    const qLower = state.speedQuery.trim().toLowerCase();
    return state.questions.filter((q) => {
      if (state.speedChapter !== "all" && String(q.chapter) !== String(state.speedChapter)) {
        return false;
      }
      if (!qLower) return true;
      const ansText = q.options[q.answer] || "";
      const exp = state.explanationsById[q.id];
      const card = state.theoryById.get(q.theory_id);
      const extraText = exp
        ? `${exp.why || ""} ${exp.tip || ""}`
        : card
          ? `${card.title} ${(card.keywords || []).join(" ")}`
          : "";
      return `${q.question} ${ansText} ${extraText}`.toLowerCase().includes(qLower);
    });
  }

  function renderSpeedList() {
    const filtered = getFilteredSpeedQuestions();
    $("speed-count").textContent = `${filtered.length} câu`;

    const slice = filtered.slice(0, state.speedLimit);
    const listEl = $("speed-list");

    if (!slice.length) {
      listEl.innerHTML = `<div class="card empty-card"><p>Không tìm thấy câu hỏi phù hợp với từ khóa.</p></div>`;
      $("speed-more-wrap").hidden = true;
      return;
    }

    listEl.innerHTML = slice
      .map((q) => {
        const exp = state.explanationsById[q.id];
        const card = state.theoryById.get(q.theory_id);
        const ansText = q.options[q.answer] || "";
        const st = getStatus(q.id);
        const stBadge =
          st === "correct"
            ? '<span class="badge badge-success">✓ Đã đúng</span>'
            : st === "wrong"
              ? '<span class="badge badge-danger">✗ Đang sai</span>'
              : "";

        let noteHtml = "";
        if (exp?.why) {
          noteHtml = `<div class="speed-keywords"><strong>Giải thích:</strong> ${escapeHtml(exp.why)}${
            exp.tip ? `<br><strong>⚡ Mẹo nhớ:</strong> ${escapeHtml(exp.tip)}` : ""
          }${
            exp.warn ? `<br><span style="color: var(--warn)">⚠️ <strong>Lưu ý:</strong> ${escapeHtml(exp.warn)}</span>` : ""
          }</div>`;
        } else if (card) {
          noteHtml = `<div class="speed-keywords"><strong>${escapeHtml(card.title)}:</strong> ${escapeHtml(
            (card.keywords || []).slice(0, 2).join(" • ")
          )}</div>`;
        }

        return `
          <article class="speed-item">
            <div class="speed-item-head">
              <span class="badge badge-chapter">Chương ${q.chapter} • Câu ${q.number}</span>
              ${stBadge}
            </div>
            <p class="speed-q">${escapeHtml(q.question)}</p>
            <div class="speed-ans">✓ ${q.answer}. ${escapeHtml(ansText)}</div>
            ${noteHtml}
          </article>
        `;
      })
      .join("");

    const remaining = filtered.length - slice.length;
    const moreWrap = $("speed-more-wrap");
    if (remaining > 0) {
      moreWrap.hidden = false;
      $("btn-speed-more").textContent = `Xem thêm (+${Math.min(60, remaining)} câu)`;
    } else {
      moreWrap.hidden = true;
    }
  }

  // ---------------- TAB 3: MOCK EXAM (50Q / 40M — 2 MODES) ----------------
  function getExamModeLabel(mode) {
    if (mode === "1") return "Riêng Chương 1 (50 câu)";
    if (mode === "2") return "Riêng Chương 2 (50 câu)";
    if (mode === "3") return "Riêng Chương 3 (50 câu)";
    return "Full 3 chương (16-15-19)";
  }

  function startMockExam() {
    stopExamTimer();
    const pickChapter = (ch, count) => {
      const pool = state.questions.filter((q) => q.chapter === ch);
      return shuffleArray(pool).slice(0, count);
    };

    let chosen;
    if (state.examMode === "1" || state.examMode === "2" || state.examMode === "3") {
      chosen = pickChapter(Number(state.examMode), 50);
    } else {
      chosen = shuffleArray([
        ...pickChapter(1, 16),
        ...pickChapter(2, 15),
        ...pickChapter(3, 19),
      ]);
    }

    state.examItems = chosen.map((q) => ({
      qid: q.id,
      optionOrder: buildOptionOrder(q, true),
      selectedKey: null,
    }));
    state.examIndex = 0;
    state.examSecondsLeft = 40 * 60;
    state.examStatus = "active";

    $("exam-mode-label").textContent = getExamModeLabel(state.examMode);
    $("exam-intro").hidden = true;
    $("exam-result").hidden = true;
    $("exam-active").hidden = false;

    renderExamTimer();
    renderExamMinimap();
    renderExamCard();

    state.examTimerId = setInterval(() => {
      state.examSecondsLeft--;
      renderExamTimer();
      if (state.examSecondsLeft <= 0) {
        submitMockExam(true);
      }
    }, 1000);
  }

  function stopExamTimer() {
    if (state.examTimerId !== null) {
      clearInterval(state.examTimerId);
      state.examTimerId = null;
    }
  }

  function renderExamTimer() {
    const mins = Math.floor(Math.max(0, state.examSecondsLeft) / 60);
    const secs = Math.max(0, state.examSecondsLeft) % 60;
    const el = $("exam-timer");
    el.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    el.classList.toggle("danger", state.examSecondsLeft <= 300);
  }

  function renderExamMinimap() {
    const grid = $("exam-minimap");
    const answeredCount = state.examItems.filter((it) => it.selectedKey !== null).length;
    $("exam-answered-count").textContent = `Đã chọn: ${answeredCount}/${state.examItems.length}`;

    grid.innerHTML = "";
    state.examItems.forEach((it, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-cell";
      if (it.selectedKey !== null) btn.classList.add("answered");
      if (idx === state.examIndex) btn.classList.add("current");
      btn.textContent = String(idx + 1);
      btn.addEventListener("click", () => {
        state.examIndex = idx;
        renderExamMinimap();
        renderExamCard();
      });
      grid.appendChild(btn);
    });
  }

  function renderExamCard() {
    const item = state.examItems[state.examIndex];
    if (!item) return;
    const q = state.questionsById.get(item.qid);

    $("exam-pos").textContent = `Câu ${state.examIndex + 1} / ${state.examItems.length}`;
    $("exam-qid").textContent = `Chương ${q.chapter}`;
    $("exam-question-text").textContent = q.question;

    const optsEl = $("exam-options");
    optsEl.innerHTML = "";
    item.optionOrder.forEach((origKey, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      if (item.selectedKey === origKey) {
        btn.classList.add("selected");
      }
      btn.innerHTML = `
        <span class="option-key">${displayLetter(idx)}</span>
        <span class="option-text">${escapeHtml(q.options[origKey])}</span>
      `;
      btn.addEventListener("click", () => {
        item.selectedKey = origKey;
        renderExamMinimap();
        renderExamCard();
      });
      optsEl.appendChild(btn);
    });

    $("btn-exam-prev").disabled = state.examIndex === 0;
    $("btn-exam-next").disabled = state.examIndex >= state.examItems.length - 1;
  }

  function submitMockExam(isAuto = false) {
    if (state.examStatus !== "active") return;
    if (!isAuto) {
      const unanswered = state.examItems.filter((it) => it.selectedKey === null).length;
      const msg =
        unanswered > 0
          ? `Bạn còn ${unanswered} câu chưa chọn đáp án. Bạn chắc chắn muốn nộp bài?`
          : "Xác nhận nộp bài và chấm điểm?";
      if (!confirm(msg)) return;
    }

    stopExamTimer();
    state.examStatus = "finished";

    let correctCount = 0;
    for (const item of state.examItems) {
      const q = state.questionsById.get(item.qid);
      const prog = getProg(q.id);
      if (item.selectedKey === q.answer) {
        correctCount++;
        prog.status = "correct";
        prog.streak = (prog.streak || 0) + 1;
        if (prog.streak >= 2) prog.mastered = true;
      } else {
        prog.status = "wrong";
        prog.wrongCount = (prog.wrongCount || 0) + 1;
        prog.streak = 0;
        prog.mastered = false;
      }
    }
    saveProgress();

    const total = state.examItems.length;
    const score10 = ((correctCount / total) * 10).toFixed(2);
    const usedSec = 40 * 60 - Math.max(0, state.examSecondsLeft);
    const usedMin = Math.floor(usedSec / 60);
    const usedRem = usedSec % 60;

    $("exam-score-num").textContent = `${correctCount}/${total}`;
    $("exam-score-10").textContent = `${score10} / 10 điểm`;
    $("exam-result-detail").textContent = `${getExamModeLabel(state.examMode)} • Đúng ${correctCount} • Sai/Bỏ trống ${total - correctCount} • Thời gian: ${usedMin}p ${usedRem}s`;

    $("exam-active").hidden = true;
    $("exam-result").hidden = false;

    state.examReviewFilter = correctCount < total ? "wrong" : "all";
    syncExamReviewFilterPills();
    renderExamReviewList();
  }

  function syncExamReviewFilterPills() {
    document.querySelectorAll("#exam-review-filter .pill-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === state.examReviewFilter);
    });
  }

  function renderExamReviewList() {
    const listEl = $("exam-review-list");
    const items = state.examItems
      .map((it, idx) => ({ ...it, idx }))
      .filter((it) => {
        const q = state.questionsById.get(it.qid);
        return state.examReviewFilter === "wrong" ? it.selectedKey !== q.answer : true;
      });

    if (!items.length) {
      listEl.innerHTML = `<div class="card empty-card"><h3>🏆 Xuất sắc! Bạn không sai câu nào!</h3></div>`;
      return;
    }

    listEl.innerHTML = items
      .map((it) => {
        const q = state.questionsById.get(it.qid);
        const isCorrect = it.selectedKey === q.answer;
        const exp = state.explanationsById[q.id];
        const card = state.theoryById.get(q.theory_id);
        const chosenText =
          it.selectedKey !== null
            ? `${it.selectedKey}. ${q.options[it.selectedKey]}`
            : "(Chưa chọn đáp án)";

        let explainHtml = "";
        if (exp?.why) {
          explainHtml = `<div class="speed-keywords"><strong>📚 Giải thích:</strong> ${escapeHtml(exp.why)}${
            exp.tip ? `<br><strong>⚡ Chốt nhanh:</strong> ${escapeHtml(exp.tip)}` : ""
          }${
            exp.warn ? `<br><span style="color: var(--warn)">⚠️ <strong>Lưu ý / Bẫy:</strong> ${escapeHtml(exp.warn)}</span>` : ""
          }</div>`;
        } else if (card) {
          explainHtml = `<div class="speed-keywords">
            <strong>📚 ${escapeHtml(card.title)}:</strong> ${escapeHtml(card.summary)}<br>
            <strong>Từ khóa:</strong> ${escapeHtml((card.keywords || []).join(" • "))}
            ${card.trap ? `<br><span style="color: var(--warn)">⚠️ <strong>Bẫy:</strong> ${escapeHtml(card.trap)}</span>` : ""}
          </div>`;
        }

        return `
          <article class="speed-item">
            <div class="speed-item-head">
              <span class="badge badge-neutral">Đề câu #${it.idx + 1}</span>
              <span class="badge badge-chapter">Chương ${q.chapter} • Câu ${q.number}</span>
              <span class="badge ${isCorrect ? "badge-success" : "badge-danger"}">
                ${isCorrect ? "✓ Đúng" : "✗ Sai"}
              </span>
            </div>
            <p class="speed-q">${escapeHtml(q.question)}</p>
            ${!isCorrect ? `<div class="speed-ans-wrong">✗ Bạn chọn: ${escapeHtml(chosenText)}</div>` : ""}
            <div class="speed-ans">✓ Đáp án đúng: ${q.answer}. ${escapeHtml(q.options[q.answer])}</div>
            ${explainHtml}
          </article>
        `;
      })
      .join("");
  }

  // ---------------- EXPORT / IMPORT / RESET ----------------
  function exportProgress() {
    closeDataMenu();
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      progress: state.progress,
      lastPosition: state.lastPosition,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `triet-mln-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importProgressFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming = parsed && parsed.progress && typeof parsed.progress === "object" ? parsed.progress : parsed;
        if (!incoming || typeof incoming !== "object") {
          throw new Error("Invalid format");
        }
        state.progress = migrateProgressMap(incoming);
        if (parsed && parsed.lastPosition && typeof parsed.lastPosition === "object") {
          state.lastPosition = {
            ALL: parsed.lastPosition.ALL || null,
            C1: parsed.lastPosition.C1 || null,
            C2: parsed.lastPosition.C2 || null,
            C3: parsed.lastPosition.C3 || null,
          };
          saveLastPosition();
        }
        saveProgress();
        buildStudyQueue();
        if (state.activeTab === "speed") renderSpeedList();
        alert("Đã nhập và chuẩn hóa tiến độ thành công!");
      } catch {
        alert("File JSON không hợp lệ. Vui lòng chọn đúng file đã Export từ ứng dụng.");
      }
    };
    reader.readAsText(file);
  }

  function resetProgress() {
    closeDataMenu();
    if (!confirm("Bạn có chắc muốn xóa toàn bộ tiến độ và vị trí đang học?")) {
      return;
    }
    state.progress = {};
    state.lastPosition = { ALL: null, C1: null, C2: null, C3: null };
    saveLastPosition();
    saveProgress();
    buildStudyQueue();
    if (state.activeTab === "speed") renderSpeedList();
  }

  // ---------------- KEYBOARD CONTROLS ----------------
  function handleKeydown(e) {
    if (e.key === "Escape") {
      closeDataMenu();
      closeMobileMap();
      return;
    }

    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.activeElement?.isContentEditable) {
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const key = e.key.toLowerCase();

    // Study mode keyboard controls
    if (state.activeTab === "study" && state.studyQueue.length > 0) {
      const item = state.studyQueue[state.studyIndex];
      const optIdxMap = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };

      if (key in optIdxMap && item.selectedKey === null) {
        const idx = optIdxMap[key];
        if (idx < item.optionOrder.length) {
          e.preventDefault();
          handleStudyAnswer(item.optionOrder[idx]);
        }
        return;
      }

      if (key === "h") {
        e.preventDefault();
        if (item.selectedKey === null) {
          state.showHint = !state.showHint;
        } else {
          state.showExplain = !state.showExplain;
        }
        renderStudyCard();
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        studyPrev();
        return;
      }

      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        if (item.selectedKey !== null) {
          e.preventDefault();
          studyNext();
        }
        return;
      }
    }

    // Mock exam active keyboard controls
    if (state.activeTab === "exam" && state.examStatus === "active") {
      const item = state.examItems[state.examIndex];
      const optIdxMap = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };

      if (key in optIdxMap && item) {
        const idx = optIdxMap[key];
        if (idx < item.optionOrder.length) {
          e.preventDefault();
          item.selectedKey = item.optionOrder[idx];
          renderExamMinimap();
          renderExamCard();
        }
        return;
      }

      if (e.key === "ArrowLeft" && state.examIndex > 0) {
        e.preventDefault();
        state.examIndex--;
        renderExamMinimap();
        renderExamCard();
        return;
      }

      if ((e.key === "ArrowRight" || e.key === "Enter") && state.examIndex < state.examItems.length - 1) {
        e.preventDefault();
        state.examIndex++;
        renderExamMinimap();
        renderExamCard();
      }
    }
  }

  // ---------------- EVENT WIRING ----------------
  function bindEvents() {
    // Theme
    $("btn-theme").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    // Data Dropdown Menu
    $("btn-data-menu").addEventListener("click", toggleDataMenu);
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".dropdown-wrap")) {
        closeDataMenu();
      }
    });
    $("btn-export").addEventListener("click", exportProgress);
    $("btn-import").addEventListener("click", () => {
      closeDataMenu();
      $("import-file").click();
    });
    $("import-file").addEventListener("change", (e) => {
      importProgressFile(e.target.files?.[0]);
      e.target.value = "";
    });
    $("btn-reset").addEventListener("click", resetProgress);

    // Navigation Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // Study Scope Pills
    $("study-chapter-pills").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-btn");
      if (!btn) return;
      state.studyChapter = btn.dataset.chapter;
      $("study-chapter-pills")
        .querySelectorAll(".pill-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      buildStudyQueue();
    });

    // Study Status Filter Pills
    $("study-status-pills").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-btn");
      if (!btn) return;
      state.studyStatusFilter = btn.dataset.status;
      $("study-status-pills")
        .querySelectorAll(".pill-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      buildStudyQueue();
    });

    // Study Toggles
    $("opt-shuffle-q").addEventListener("change", (e) => {
      state.shuffleQuestions = e.target.checked;
      buildStudyQueue();
    });
    $("opt-shuffle-a").addEventListener("change", (e) => {
      state.shuffleOptions = e.target.checked;
      // Preserve current question position when toggling option shuffle
      for (const item of state.studyQueue) {
        if (item.selectedKey === null) {
          const q = state.questionsById.get(item.qid);
          item.optionOrder = buildOptionOrder(q, state.shuffleOptions);
        }
      }
      renderStudyCard();
    });

    $("btn-study-reset-filter").addEventListener("click", () => {
      state.studyStatusFilter = "all";
      $("study-status-pills")
        .querySelectorAll(".pill-btn")
        .forEach((b) => b.classList.toggle("active", b.dataset.status === "all"));
      buildStudyQueue();
    });

    $("btn-study-prev").addEventListener("click", studyPrev);
    $("btn-study-next").addEventListener("click", studyNext);
    $("btn-toggle-hint").addEventListener("click", () => {
      const item = state.studyQueue[state.studyIndex];
      if (!item) return;
      if (item.selectedKey === null) {
        state.showHint = !state.showHint;
      } else {
        state.showExplain = !state.showExplain;
      }
      renderStudyCard();
    });

    // GPLX Map click delegation (Desktop + Mobile)
    $("gplx-grid-desktop").addEventListener("click", (e) => {
      const cell = e.target.closest(".gplx-cell");
      if (!cell) return;
      jumpToStudyIndex(Number(cell.dataset.idx));
    });
    $("gplx-grid-mobile").addEventListener("click", (e) => {
      const cell = e.target.closest(".gplx-cell");
      if (!cell) return;
      jumpToStudyIndex(Number(cell.dataset.idx));
      closeMobileMap();
    });

    // Mobile Map Drawer
    $("btn-open-map-mobile").addEventListener("click", openMobileMap);
    $("btn-close-map-mobile").addEventListener("click", closeMobileMap);
    $("map-drawer-backdrop").addEventListener("click", (e) => {
      if (e.target === $("map-drawer-backdrop")) closeMobileMap();
    });

    // Speed Read controls
    $("speed-chapter-pills").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-btn");
      if (!btn) return;
      state.speedChapter = btn.dataset.chapter;
      state.speedLimit = 60;
      $("speed-chapter-pills")
        .querySelectorAll(".pill-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      renderSpeedList();
    });

    $("speed-search").addEventListener("input", (e) => {
      state.speedQuery = e.target.value;
      state.speedLimit = 60;
      renderSpeedList();
    });

    $("btn-speed-more").addEventListener("click", () => {
      state.speedLimit += 60;
      renderSpeedList();
    });
    $("btn-speed-all").addEventListener("click", () => {
      state.speedLimit = state.questions.length;
      renderSpeedList();
    });

    // Mock Exam Mode Pills & Actions
    $("exam-mode-pills").addEventListener("click", (e) => {
      const btn = e.target.closest(".exam-mode-btn");
      if (!btn) return;
      state.examMode = btn.dataset.mode;
      $("exam-mode-pills")
        .querySelectorAll(".exam-mode-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
    });

    $("btn-start-exam").addEventListener("click", startMockExam);
    $("btn-retake-exam").addEventListener("click", startMockExam);
    $("btn-exam-change-mode").addEventListener("click", () => {
      stopExamTimer();
      state.examStatus = "idle";
      $("exam-result").hidden = true;
      $("exam-active").hidden = true;
      $("exam-intro").hidden = false;
    });
    $("btn-submit-exam").addEventListener("click", () => submitMockExam(false));
    $("btn-exam-prev").addEventListener("click", () => {
      if (state.examIndex > 0) {
        state.examIndex--;
        renderExamMinimap();
        renderExamCard();
      }
    });
    $("btn-exam-next").addEventListener("click", () => {
      if (state.examIndex < state.examItems.length - 1) {
        state.examIndex++;
        renderExamMinimap();
        renderExamCard();
      }
    });
    $("exam-review-filter").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill-btn");
      if (!btn) return;
      state.examReviewFilter = btn.dataset.filter;
      syncExamReviewFilterPills();
      renderExamReviewList();
    });

    // Global keyboard shortcuts
    document.addEventListener("keydown", handleKeydown);
  }

  // ---------------- BOOTSTRAP ----------------
  async function init() {
    initTheme();
    loadProgress();
    bindEvents();

    try {
      const [qRes, tRes, eRes] = await Promise.all([
        fetch("./data/questions.json"),
        fetch("./data/theory_cards.json"),
        fetch("./data/explanations.json").catch(() => null),
      ]);
      if (!qRes.ok || !tRes.ok) {
        throw new Error(`HTTP ${qRes.status}/${tRes.status}`);
      }
      const [questions, cards] = await Promise.all([qRes.json(), tRes.json()]);
      if (eRes && eRes.ok) {
        try {
          const expJson = await eRes.json();
          if (expJson && typeof expJson === "object") {
            state.explanationsById = expJson;
          }
        } catch {
          state.explanationsById = {};
        }
      }

      state.questions = questions;
      state.questionsById = new Map(questions.map((q) => [q.id, q]));
      state.theoryById = new Map(cards.map((c) => [c.id, c]));

      $("status-banner").hidden = true;
      $("main-content").hidden = false;

      updateHeaderStats();
      buildStudyQueue();
    } catch (err) {
      $("status-banner").innerHTML = `
        <strong>Không tải được dữ liệu JSON.</strong><br>
        Hãy mở ứng dụng qua server local: <code>python -m http.server 8000</code> rồi truy cập <code>http://localhost:8000</code>.<br>
        <small style="color: var(--text-muted)">Chi tiết: ${escapeHtml(err.message)}</small>
      `;
    }
  }

  init();
})();
