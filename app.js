(() => {
  "use strict";

  const STORAGE_KEY = "triet_mln_progress_v1";
  const LAST_POS_KEY = "triet_mln_last_pos_v1";
  const THEME_KEY = "triet_mln_theme_v1";
  const AI_CONFIG_KEY = "triet_mln_ai_config_v1";
  const AI_DIAG_CACHE_KEY = "triet_mln_ai_diag_v1";
  const AI_USAGE_KEY = "triet_mln_ai_usage_v1";
  const STUDY_PREFS_KEY = "triet_mln_study_prefs_v1";
  const NOTES_KEY = "triet_mln_notes_v1";
  const PINS_KEY = "triet_mln_pins_v1";
  const LOCAL_UPDATED_AT_KEY = "triet_mln_updated_at_v1";

  const CORE_PHILOSOPHY_KEYWORDS = [
    "C. Mác",
    "Ph. Ăngghen",
    "V.I. Lênin",
    "Mác",
    "Ăngghen",
    "Lênin",
    "Hêghen",
    "Phoiơbắc",
    "Đêmôcrít",
    "Hêraclít",
    "Arixtốt",
    "Platôn",
    "Talét",
    "Căng",
    "Đềcác",
    "Bêcơn",
    "Lốccơ",
    "Spinoza",
    "Hốpxơ",
    "Béccli",
    "Hium",
    "duy vật biện chứng",
    "duy vật lịch sử",
    "duy vật siêu hình",
    "duy vật chất phác",
    "duy tâm chủ quan",
    "duy tâm khách quan",
    "duy vật",
    "duy tâm",
    "biện chứng",
    "siêu hình",
    "khả tri",
    "bất khả tri",
    "nhất nguyên luận",
    "nhị nguyên luận",
    "vật chất",
    "ý thức",
    "vận động",
    "đứng im",
    "không gian",
    "thời gian",
    "phản ánh",
    "nguồn gốc tự nhiên",
    "nguồn gốc xã hội",
    "nguồn gốc nhận thức",
    "liên hệ phổ biến",
    "phát triển",
    "cái riêng",
    "cái chung",
    "cái đơn nhất",
    "nguyên nhân",
    "kết quả",
    "tất nhiên",
    "ngẫu nhiên",
    "nội dung",
    "hình thức",
    "bản chất",
    "hiện tượng",
    "khả năng",
    "hiện thực",
    "quy luật lượng - chất",
    "lượng",
    "chất",
    "độ",
    "điểm nút",
    "bước nhảy",
    "mâu thuẫn",
    "đấu tranh giữa các mặt đối lập",
    "thống nhất giữa các mặt đối lập",
    "phủ định biện chứng",
    "phủ định của phủ định",
    "kế thừa",
    "thực tiễn",
    "nhận thức cảm tính",
    "nhận thức lý tính",
    "cảm giác",
    "tri giác",
    "biểu tượng",
    "khái niệm",
    "phán đoán",
    "suy luận",
    "chân lý",
    "lực lượng sản xuất",
    "quan hệ sản xuất",
    "phương thức sản xuất",
    "tư liệu sản xuất",
    "công cụ lao động",
    "cơ sở hạ tầng",
    "kiến trúc thượng tầng",
    "tồn tại xã hội",
    "ý thức xã hội",
    "hình thái kinh tế - xã hội",
    "đấu tranh giai cấp",
    "giai cấp",
    "cách mạng xã hội",
    "nhà nước",
    "dân tộc",
    "nhân loại",
    "quần chúng nhân dân",
    "vĩ nhân",
    "lãnh tụ",
    "bản chất con người",
    "tha hóa",
    "thế giới quan",
    "phương pháp luận",
    "triết học",
  ].map((s) => s.normalize("NFC"));

  const KEYWORD_STOPWORDS = new Set([
    "câu",
    "đáp án",
    "chọn",
    "tất cả",
    "cả a",
    "cả b",
    "cả c",
    "đều đúng",
    "đều sai",
    "và",
    "của",
    "các",
    "trong",
    "không",
  ]);

  const AI_NON_TEXT_KEYWORDS = [
    "tts",
    "image",
    "embedding",
    "audio",
    "live",
    "robotics",
    "computer-use",
    "deep-research",
  ];
  const AI_ZERO_QUOTA_KEYWORDS = [
    "pro",
    "neon",
    "carbon",
    "argon",
    "2.0-flash",
    ...AI_NON_TEXT_KEYWORDS,
  ];
  const AI_FREE_TIER_MODELS = [
    { key: "gemini-3.5-flash-lite", label: "⭐ Khuyên dùng • 15 RPM | 500/ngày" },
    { key: "gemini-3.1-flash-lite", label: "Dự phòng • 15 RPM | 500/ngày" },
    { key: "gemini-4-hydrogen", label: "Suy luận cao • 5 RPM | 20/ngày" },
    { key: "gemini-3.8-flash", label: "Thông minh • 5 RPM | 20/ngày" },
    { key: "gemini-3.6-flash", label: "5 RPM | 20/ngày" },
    { key: "gemini-3-flash", label: "5 RPM | 20/ngày" },
    { key: "gemini-2.5-flash", label: "5 RPM | 20/ngày" },
    { key: "gemini-2.5-flash-lite", label: "10 RPM | 20/ngày" },
    { key: "gemma-4-31b", label: "Siêu trâu • 30 RPM | 14.4K/ngày" },
    { key: "gemma-4-26b", label: "Siêu trâu • 30 RPM | 14.4K/ngày" },
  ];
  const AI_FREE_TIER_MATCH_ORDER = AI_FREE_TIER_MODELS.map((entry, idx) => ({
    ...entry,
    priority: idx,
  })).sort((a, b) => b.key.length - a.key.length);

  const state = {
    questions: [],
    questionsById: new Map(),
    theoryById: new Map(),
    explanationsById: {}, // Phase 2 slot: { [qid]: { why, tip, hint? } }
    profiles: [],
    progress: {}, // { [qid]: { status: 'unseen'|'correct'|'wrong', streak, wrongCount, mastered } }
    lastPosition: { ALL: null, C1: null, C2: null, C3: null },
    activeTab: "study",

    // Study state
    studyChapter: "all", // 'all' | '1' | '2' | '3'
    studyStatusFilter: "all", // 'all' | 'todo' | 'wrong' | 'correct' | 'warn' | 'pinned'
    shuffleQuestions: false,
    shuffleOptions: false,
    studyQueue: [], // [{ qid, optionOrder, selectedKey }]
    studyIndex: 0,
    showHint: false,
    showExplain: false,
    requeueEnabled: true,
    highlightEnabled: true,
    requeueList: [], // [{ qid, delay }]
    activeRequeueItem: null, // { qid, optionOrder, selectedKey } | null
    notes: {}, // { [qid]: string }
    pins: {}, // { [qid]: true }
    noteSaveTimer: null,

    // Speed Read state
    speedChapter: "all",
    speedQuery: "",
    speedLimit: 60,

    // Mock Exam state
    examChapters: [1, 2, 3],
    examActiveLabel: "Full 3 chương (50 câu)",
    examGradingMode: "defer", // 'defer' | 'instant'
    examStatus: "idle", // 'idle' | 'active' | 'finished'
    examItems: [], // [{ qid, optionOrder, selectedKey }]
    examIndex: 0,
    examSecondsLeft: 40 * 60,
    examTimerId: null,
    examReviewFilter: "wrong",

    // Cloud Sync state
    localUpdatedAt: 0,
    syncAutoTimer: null,
    syncBusy: false,
    pendingCloudRoom: null,
    suppressAutoSync: false,

    // Phase 3: Gemini AI state
    aiConfig: {
      apiKey: "",
      models: [], // Free Tier filtered models
      extraModels: [], // Non-free text models (advanced toggle)
      showAllModels: false,
      primaryModel: "",
      fallbackModel: "",
    },
    aiDailyUsage: { date: "", count: 0 },
    aiLastDiag: null,
    aiDiagSource: "study",
    aiDiagRawText: "",
    aiDiagRunning: false,
    askDeeperCache: new Map(), // qid -> { text, modelUsed }
    askDeeperOpenQid: null,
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
    try {
      const rawUpdated = localStorage.getItem(LOCAL_UPDATED_AT_KEY);
      const num = Number(rawUpdated);
      state.localUpdatedAt = Number.isFinite(num) && num > 0 ? num : 0;
    } catch {
      state.localUpdatedAt = 0;
    }
  }

  function touchLocalUpdatedAt(ts) {
    const stamp = Number(ts) || Date.now();
    state.localUpdatedAt = stamp;
    try {
      localStorage.setItem(LOCAL_UPDATED_AT_KEY, String(stamp));
    } catch {
      // Ignore quota errors
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      // Ignore quota errors
    }
    if (!state.suppressAutoSync) {
      touchLocalUpdatedAt();
      scheduleAutoPush();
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

  function loadStudyPrefs() {
    let requeueEnabled = true;
    let highlightEnabled = true;
    try {
      const raw = localStorage.getItem(STUDY_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (typeof parsed.requeueEnabled === "boolean") {
            requeueEnabled = parsed.requeueEnabled;
          }
          if (typeof parsed.highlightEnabled === "boolean") {
            highlightEnabled = parsed.highlightEnabled;
          }
        }
      }
    } catch {
      requeueEnabled = true;
      highlightEnabled = true;
    }
    state.requeueEnabled = requeueEnabled;
    state.highlightEnabled = highlightEnabled;
    const reqEl = $("opt-requeue");
    const hlEl = $("opt-highlight-kw");
    if (reqEl) reqEl.checked = requeueEnabled;
    if (hlEl) hlEl.checked = highlightEnabled;
  }

  function saveStudyPrefs() {
    try {
      localStorage.setItem(
        STUDY_PREFS_KEY,
        JSON.stringify({
          requeueEnabled: state.requeueEnabled,
          highlightEnabled: state.highlightEnabled,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }

  function sanitizeNotesMap(rawMap) {
    const out = {};
    if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return out;
    for (const [qid, val] of Object.entries(rawMap)) {
      if (typeof val === "string") {
        const trimmed = val.trim();
        if (trimmed) {
          out[qid] = trimmed;
        }
      }
    }
    return out;
  }

  function loadNotes() {
    try {
      const raw = localStorage.getItem(NOTES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state.notes = sanitizeNotesMap(parsed);
      } else {
        state.notes = {};
      }
    } catch {
      state.notes = {};
    }
  }

  function saveNotes() {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(state.notes));
    } catch {
      // Ignore quota errors
    }
  }

  function setNote(qid, rawText) {
    if (!qid) return;
    const trimmed = String(rawText || "").trim();
    if (!trimmed) {
      delete state.notes[qid];
    } else {
      state.notes[qid] = trimmed;
    }
    saveNotes();
    if (!state.suppressAutoSync) {
      touchLocalUpdatedAt();
      scheduleAutoPush();
    }
  }

  function sanitizePinsMap(rawMap) {
    const out = {};
    if (Array.isArray(rawMap)) {
      for (const qid of rawMap) {
        if (typeof qid === "string" && qid) out[qid] = true;
      }
      return out;
    }
    if (!rawMap || typeof rawMap !== "object") return out;
    for (const [qid, val] of Object.entries(rawMap)) {
      if (qid && val) out[qid] = true;
    }
    return out;
  }

  function loadPins() {
    try {
      const raw = localStorage.getItem(PINS_KEY);
      state.pins = raw ? sanitizePinsMap(JSON.parse(raw)) : {};
    } catch {
      state.pins = {};
    }
  }

  function savePins() {
    try {
      localStorage.setItem(PINS_KEY, JSON.stringify(state.pins));
    } catch {
      // Ignore quota errors
    }
  }

  function isPinned(qid) {
    return Boolean(qid && state.pins[qid]);
  }

  function togglePin(qid) {
    if (!qid) return;
    if (state.pins[qid]) {
      delete state.pins[qid];
    } else {
      state.pins[qid] = true;
    }
    savePins();
    if (!state.suppressAutoSync) {
      touchLocalUpdatedAt();
      scheduleAutoPush();
    }
    const item = getCurrentStudyItem();
    if (item && item.qid === qid) {
      const pinBtn = $("btn-study-pin");
      if (pinBtn) {
        const pinned = isPinned(qid);
        pinBtn.classList.toggle("is-pinned", pinned);
        pinBtn.setAttribute("aria-pressed", pinned ? "true" : "false");
        pinBtn.textContent = pinned ? "📌 Đã ghim" : "📌 Ghim";
      }
    }
    renderGplxPanels();
  }

  function flushPersonalNoteSave() {
    if (state.noteSaveTimer !== null) {
      clearTimeout(state.noteSaveTimer);
      state.noteSaveTimer = null;
    }
    const input = $("study-note-input");
    if (!input) return;
    const qid = input.dataset.qid;
    if (!qid) return;
    setNote(qid, input.value);
    const savedNote = state.notes[qid] || "";
    const curItem = getCurrentStudyItem();
    if (curItem && curItem.qid === qid) {
      const reminder = $("study-note-reminder");
      const reminderText = $("study-note-reminder-text");
      if (savedNote) {
        reminderText.textContent = savedNote;
        reminder.hidden = false;
      } else {
        reminder.hidden = true;
      }
      $("btn-study-note-clear").hidden = !savedNote;
      const statusEl = $("study-note-status");
      if (savedNote) {
        statusEl.textContent = "✓ Đã lưu";
        statusEl.hidden = false;
      } else {
        statusEl.hidden = true;
      }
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

  function openExamMobileMap() {
    $("exam-map-drawer-backdrop").hidden = false;
    renderExamMinimap();
  }

  function closeExamMobileMap() {
    $("exam-map-drawer-backdrop").hidden = true;
  }

  // ---------------- TABS ----------------
  function switchTab(tabName) {
    if (tabName !== "study") {
      flushPersonalNoteSave();
      resetRequeue();
    }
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

  const CURRICULUM_MISMATCH_RE =
    /lệch giáo trình|lệch đáp án|lệch nguyên văn|lưu ý bộ đề|lưu ý đề thi|bộ đề trắc nghiệm cũ/i;

  function hasCurriculumWarn(qid) {
    const warn = state.explanationsById[qid]?.warn;
    return Boolean(warn && CURRICULUM_MISMATCH_RE.test(warn));
  }

  function computeScopeStats() {
    const scopeQs = getScopeQuestions();
    let correct = 0;
    let wrong = 0;
    let warnCount = 0;
    let pinnedCount = 0;
    for (const q of scopeQs) {
      const st = getStatus(q.id);
      if (st === "correct") correct++;
      else if (st === "wrong") wrong++;
      if (hasCurriculumWarn(q.id)) warnCount++;
      if (isPinned(q.id)) pinnedCount++;
    }
    return {
      total: scopeQs.length,
      done: correct + wrong,
      correct,
      wrong,
      warnCount,
      pinnedCount,
    };
  }

  function getCurrentStudyItem() {
    return state.activeRequeueItem || state.studyQueue[state.studyIndex] || null;
  }

  function resetRequeue() {
    state.requeueList = [];
    state.activeRequeueItem = null;
  }

  function scheduleRequeue(qid) {
    if (!state.requeueEnabled || state.activeTab !== "study") return;
    const delay = 3 + Math.floor(Math.random() * 3); // 3..5
    const existing = state.requeueList.find((r) => r.qid === qid);
    if (existing) {
      existing.delay = delay;
    } else {
      state.requeueList.push({ qid, delay });
    }
  }

  function openRequeueQuestion(qid) {
    const q = state.questionsById.get(qid);
    if (!q) return false;
    state.activeRequeueItem = {
      qid: q.id,
      optionOrder: buildOptionOrder(q, state.shuffleOptions),
      selectedKey: null,
    };
    state.showHint = false;
    state.showExplain = false;
    renderStudyCard();
    renderGplxPanels();
    return true;
  }

  function escapeRegex(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function extractKeywordsForQuestion(q) {
    const kwMap = new Map();
    const addKw = (raw) => {
      const normalized = String(raw || "").normalize("NFC").trim();
      if (normalized.length < 3 || normalized.length > 50) return;
      const lower = normalized.toLowerCase();
      if (KEYWORD_STOPWORDS.has(lower)) return;
      if (!kwMap.has(lower)) {
        kwMap.set(lower, normalized);
      }
    };

    const exp = state.explanationsById[q.id];
    if (exp?.tip) {
      const parts = String(exp.tip).normalize("NFC").split(/[=+:,;()\/→–\-\n]+/);
      for (const p of parts) {
        addKw(p);
      }
    }

    const card = state.theoryById.get(q.theory_id);
    if (card && Array.isArray(card.match_terms)) {
      for (const term of card.match_terms) {
        addKw(term);
      }
    }

    for (const kw of CORE_PHILOSOPHY_KEYWORDS) {
      addKw(kw);
    }

    return Array.from(kwMap.values()).sort((a, b) => b.length - a.length);
  }

  function highlightKeywordsHtml(rawText, keywords) {
    const text = String(rawText || "").normalize("NFC");
    if (!keywords || !keywords.length) {
      return escapeHtml(text);
    }
    let regex;
    try {
      const pattern = keywords.map(escapeRegex).join("|");
      regex = new RegExp(`(?<![\\p{L}\\p{N}])(${pattern})(?![\\p{L}\\p{N}])`, "gui");
    } catch {
      return escapeHtml(text);
    }

    let out = "";
    let lastIndex = 0;
    for (const m of text.matchAll(regex)) {
      const idx = m.index ?? 0;
      if (idx > lastIndex) {
        out += escapeHtml(text.slice(lastIndex, idx));
      }
      out += `<mark class="kw-highlight">${escapeHtml(m[0])}</mark>`;
      lastIndex = idx + m[0].length;
    }
    if (lastIndex < text.length) {
      out += escapeHtml(text.slice(lastIndex));
    }
    return out;
  }

  function buildStudyQueue() {
    flushPersonalNoteSave();
    resetRequeue();
    const scopeQs = getScopeQuestions();
    let pool = scopeQs.filter((q) => {
      const st = getStatus(q.id);
      if (state.studyStatusFilter === "todo") return st === "unseen" || st === "wrong";
      if (state.studyStatusFilter === "wrong") return st === "wrong";
      if (state.studyStatusFilter === "correct") return st === "correct";
      if (state.studyStatusFilter === "warn") return hasCurriculumWarn(q.id);
      if (state.studyStatusFilter === "pinned") return isPinned(q.id);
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
    const warnBadgeEl = $("scope-warn-badge");
    if (warnBadgeEl) warnBadgeEl.textContent = String(stats.warnCount);
    const pinnedBadgeEl = $("scope-pinned-badge");
    if (pinnedBadgeEl) pinnedBadgeEl.textContent = String(stats.pinnedCount);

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
        const isWarn = hasCurriculumWarn(item.qid);
        const pinned = isPinned(item.qid);
        const cls = [
          "gplx-cell",
          st === "correct" ? "status-correct" : st === "wrong" ? "status-wrong" : "",
          isWarn ? "has-warn" : "",
          pinned ? "has-pin" : "",
          idx === state.studyIndex ? "current" : "",
        ]
          .filter(Boolean)
          .join(" ");
        const label = state.studyChapter === "all" ? idx + 1 : q.number;
        const warnTitle = isWarn ? " • Lệch giáo trình" : "";
        const pinTitle = pinned ? " • Đã ghim" : "";
        return `<button type="button" class="${cls}" data-idx="${idx}" title="Chương ${q.chapter} • Câu ${q.number}${warnTitle}${pinTitle}">${label}</button>`;
      })
      .join("");
    grid.innerHTML = html;

    const activeCell = grid.querySelector(".gplx-cell.current");
    if (activeCell && (containerId === "gplx-grid-desktop" || scrollIntoViewMobile)) {
      activeCell.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
  }

  function renderPersonalNote(question, answered, isWrong) {
    const reminderEl = $("study-note-reminder");
    const reminderTextEl = $("study-note-reminder-text");
    const input = $("study-note-input");
    const statusEl = $("study-note-status");
    const clearBtn = $("btn-study-note-clear");

    if (!answered || !question) {
      reminderEl.hidden = true;
      return;
    }

    const savedNote = state.notes[question.id] || "";
    if (savedNote) {
      reminderTextEl.textContent = savedNote;
      reminderEl.hidden = false;
      reminderEl.classList.toggle("is-wrong", Boolean(isWrong));
    } else {
      reminderEl.hidden = true;
      reminderEl.classList.remove("is-wrong");
    }

    const isDifferentQid = input.dataset.qid !== question.id;
    if (isDifferentQid) {
      if (state.noteSaveTimer !== null) {
        clearTimeout(state.noteSaveTimer);
        state.noteSaveTimer = null;
      }
      input.dataset.qid = question.id;
      input.value = savedNote;
      statusEl.hidden = true;
    } else if (document.activeElement !== input) {
      input.value = savedNote;
    }
    clearBtn.hidden = !savedNote;
  }

  function matchProfilesForQuestion(q) {
    if (!q || !Array.isArray(state.profiles) || !state.profiles.length) return [];
    const qText = String(q.question || "").normalize("NFC").toLowerCase();
    const optText = Object.values(q.options || {})
      .join(" ")
      .normalize("NFC")
      .toLowerCase();

    const scored = [];
    for (const profile of state.profiles) {
      const terms = Array.isArray(profile.match_terms) ? profile.match_terms : [];
      let score = 0;
      for (const rawTerm of terms) {
        const term = String(rawTerm || "").normalize("NFC").trim().toLowerCase();
        if (!term) continue;
        let rx;
        try {
          rx = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(term)}(?![\\p{L}\\p{N}])`, "u");
        } catch {
          rx = null;
        }
        const inQ = rx ? rx.test(qText) : qText.includes(term);
        const inOpt = rx ? rx.test(optText) : optText.includes(term);
        if (inQ) score += 3;
        if (inOpt) score += 1;
      }
      if (score > 0) {
        scored.push({ profile, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 2).map((s) => s.profile);
  }

  function renderProfilesInnerHtml(profiles) {
    if (!profiles || !profiles.length) return "";
    const itemsHtml = profiles
      .map((p) => {
        const points = Array.isArray(p.key_points)
          ? p.key_points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")
          : "";
        return `
          <div class="profile-entry">
            <div class="profile-name">${escapeHtml(p.name)}</div>
            <ul class="profile-meta-list">
              <li><strong>Trường phái:</strong> ${escapeHtml(p.school)}</li>
              <li><strong>Vai trò:</strong> ${escapeHtml(p.role)}</li>
              <li><strong>Chống lại:</strong> ${escapeHtml(p.opposes)}</li>
              ${points ? `<li><strong>Ý cần nhớ:</strong><ul class="profile-points">${points}</ul></li>` : ""}
            </ul>
          </div>
        `;
      })
      .join("");

    return `
      <div class="profile-link-head">👤 Liên hệ nhanh</div>
      <div class="profile-entries">${itemsHtml}</div>
    `;
  }

  function renderProfilesBoxHtml(profiles) {
    if (!profiles || !profiles.length) return "";
    return `<div class="profile-link-box">${renderProfilesInnerHtml(profiles)}</div>`;
  }

  function renderProfilesInto(elId, q) {
    const el = $(elId);
    if (!el) return;
    const matched = matchProfilesForQuestion(q);
    if (!matched.length) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }
    el.innerHTML = renderProfilesInnerHtml(matched);
    el.hidden = false;
  }

  function renderReviewOptionsHtml(q, selectedKey = null) {
    if (!q || !q.options) return "";
    const rows = Object.entries(q.options)
      .map(([key, text]) => {
        const isCorrect = key === q.answer;
        const isUserWrong = selectedKey !== null && key === selectedKey && key !== q.answer;
        const cls = isCorrect ? "is-correct" : isUserWrong ? "is-wrong" : "is-neutral";
        const tagHtml = isCorrect
          ? `<span class="review-opt-tag">✓ Đúng</span>`
          : isUserWrong
            ? `<span class="review-opt-tag">✕ Bạn chọn</span>`
            : "";
        return `
          <div class="review-opt ${cls}">
            <span class="review-opt-key">${escapeHtml(key)}</span>
            <span class="review-opt-text">${escapeHtml(text)}</span>
            ${tagHtml}
          </div>
        `;
      })
      .join("");
    return `<div class="review-options">${rows}</div>`;
  }

  function renderHintAndExplanation(question, answered, isWrong) {
    const hintBox = $("study-hint-box");
    const explainBox = $("study-explain-box");
    const exp = state.explanationsById[question.id];
    const card = state.theoryById.get(question.theory_id);

    if (!answered) {
      explainBox.hidden = true;
      $("study-note-reminder").hidden = true;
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
        trapEl.hidden = true;
      } else {
        trapEl.hidden = true;
      }
      explainBox.hidden = false;
      renderProfilesInto("study-profile-box", question);
      renderPersonalNote(question, answered, isWrong);
      renderAskDeeperState(question.id);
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
      renderProfilesInto("study-profile-box", question);
      renderPersonalNote(question, answered, isWrong);
      renderAskDeeperState(question.id);
    } else {
      $("study-explain-title").textContent = `Giải thích câu ${question.number} (Chương ${question.chapter})`;
      $("study-explain-body").textContent = "";
      kwEl.innerHTML = "";
      trapEl.hidden = true;
      explainBox.hidden = false;
      renderProfilesInto("study-profile-box", question);
      renderPersonalNote(question, answered, isWrong);
      renderAskDeeperState(question.id);
    }
  }

  function renderStudyCard() {
    const emptyEl = $("study-empty");
    const wrapEl = $("study-card-wrap");
    const item = getCurrentStudyItem();
    if (!item) {
      emptyEl.hidden = false;
      wrapEl.hidden = true;
      const msgMap = {
        wrong: "Tuyệt vời! Bạn không còn câu nào đang bị sai trong phạm vi này.",
        todo: "Xuất sắc! Bạn đã trả lời đúng tất cả các câu trong phạm vi này.",
        correct: "Chưa có câu nào làm đúng trong phạm vi này. Hãy bắt đầu ôn tập ngay!",
        warn: "Không có câu lệch giáo trình nào trong phạm vi này.",
        pinned: "Chưa có câu nào được ghim trong phạm vi này. Bấm \"📌 Ghim\" hoặc phím G ở câu dễ nhầm để lưu lại!",
        all: "Không có câu hỏi nào phù hợp.",
      };
      $("study-empty-msg").textContent = msgMap[state.studyStatusFilter] || msgMap.all;
      return;
    }

    emptyEl.hidden = true;
    wrapEl.hidden = false;

    const q = state.questionsById.get(item.qid);
    const prog = getProg(q.id);
    const isRequeueMode = Boolean(state.activeRequeueItem);

    $("study-pos").textContent = state.studyQueue.length
      ? `${state.studyIndex + 1} / ${state.studyQueue.length}`
      : "Ôn lại";
    $("study-qid").textContent = `Chương ${q.chapter} • Câu ${q.number}`;
    const isWarn = hasCurriculumWarn(q.id);
    $("study-question-card").classList.toggle("is-curriculum-warn", isWarn);
    $("study-warn-badge").hidden = !isWarn;
    $("study-requeue-badge").hidden = !isRequeueMode;
    const pinBtn = $("btn-study-pin");
    if (pinBtn) {
      const pinned = isPinned(q.id);
      pinBtn.classList.toggle("is-pinned", pinned);
      pinBtn.setAttribute("aria-pressed", pinned ? "true" : "false");
      pinBtn.textContent = pinned ? "📌 Đã ghim" : "📌 Ghim";
    }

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

    const answered = item.selectedKey !== null;
    const isWrong = answered && item.selectedKey !== q.answer;
    const shouldHighlight = answered && state.highlightEnabled;
    const questionKeywords = shouldHighlight ? extractKeywordsForQuestion(q) : [];

    if (shouldHighlight) {
      $("study-question-text").innerHTML = highlightKeywordsHtml(q.question, questionKeywords);
    } else {
      $("study-question-text").textContent = q.question;
    }

    const inlineWarnEl = $("study-inline-warn");
    const exp = state.explanationsById[q.id];
    if (answered && exp?.warn) {
      inlineWarnEl.innerHTML = `⚠️ <strong>Lưu ý / Bẫy:</strong> ${escapeHtml(exp.warn)}`;
      inlineWarnEl.hidden = false;
    } else {
      inlineWarnEl.hidden = true;
      inlineWarnEl.innerHTML = "";
    }

    const optsEl = $("study-options");
    optsEl.innerHTML = "";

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

      const optTextHtml =
        shouldHighlight && origKey === q.answer
          ? highlightKeywordsHtml(q.options[origKey], questionKeywords)
          : escapeHtml(q.options[origKey]);

      btn.innerHTML = `
        <span class="option-key">${displayLetter(idx)}</span>
        <span class="option-text">${optTextHtml}</span>
      `;
      btn.addEventListener("click", () => handleStudyAnswer(origKey));
      optsEl.appendChild(btn);
    });

    const hasMoreMain = state.studyIndex < state.studyQueue.length - 1;
    const hasRequeuePending = state.requeueEnabled && state.requeueList.length > 0;
    $("btn-study-prev").disabled = state.studyIndex === 0 && !isRequeueMode;
    $("btn-study-next").disabled = !hasMoreMain && !hasRequeuePending;

    if (!answered) {
      $("btn-toggle-hint").textContent = state.showHint ? "🙈 Ẩn gợi ý (H)" : "💡 Gợi ý (H)";
    } else {
      $("btn-toggle-hint").textContent = state.showExplain ? "🙈 Ẩn giải thích (H)" : "📚 Xem giải thích (H)";
    }

    renderHintAndExplanation(q, answered, isWrong);
  }

  function handleStudyAnswer(origKey) {
    const item = getCurrentStudyItem();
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
      state.requeueList = state.requeueList.filter((r) => r.qid !== q.id);
    } else {
      prog.status = "wrong";
      prog.wrongCount = (prog.wrongCount || 0) + 1;
      prog.streak = 0;
      prog.mastered = false;
      scheduleRequeue(q.id);
    }

    state.showHint = false;
    state.showExplain = true;
    if (!state.activeRequeueItem) {
      recordLastPosition(q.id);
    }
    saveProgress();
    renderStudyCard();
    renderGplxPanels();
    $("study-question-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function jumpToStudyIndex(idx) {
    if (idx < 0 || idx >= state.studyQueue.length) return;
    flushPersonalNoteSave();
    state.activeRequeueItem = null;
    state.studyIndex = idx;
    const item = state.studyQueue[state.studyIndex];
    state.showHint = false;
    state.showExplain = item.selectedKey !== null;
    recordLastPosition(item.qid);
    renderStudyCard();
    renderGplxPanels();
  }

  function studyNext() {
    flushPersonalNoteSave();
    if (state.requeueEnabled && state.requeueList.length > 0) {
      for (const r of state.requeueList) {
        r.delay -= 1;
      }
      const dueIdx = state.requeueList.findIndex((r) => r.delay <= 0);
      if (dueIdx >= 0) {
        const [due] = state.requeueList.splice(dueIdx, 1);
        if (openRequeueQuestion(due.qid)) return;
      }
    }

    const wasRequeue = Boolean(state.activeRequeueItem);
    state.activeRequeueItem = null;

    if (state.studyIndex < state.studyQueue.length - 1) {
      jumpToStudyIndex(state.studyIndex + 1);
      return;
    }

    if (state.requeueEnabled && state.requeueList.length > 0) {
      const nextQueued = state.requeueList.shift();
      if (nextQueued && openRequeueQuestion(nextQueued.qid)) return;
    }

    if (wasRequeue) {
      const item = state.studyQueue[state.studyIndex];
      state.showHint = false;
      state.showExplain = item ? item.selectedKey !== null : false;
      renderStudyCard();
      renderGplxPanels();
    }
  }

  function studyPrev() {
    flushPersonalNoteSave();
    if (state.activeRequeueItem) {
      state.activeRequeueItem = null;
      const item = state.studyQueue[state.studyIndex];
      state.showHint = false;
      state.showExplain = item ? item.selectedKey !== null : false;
      renderStudyCard();
      renderGplxPanels();
      return;
    }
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
      const allOptsText = Object.values(q.options || {}).join(" ");
      const exp = state.explanationsById[q.id];
      const card = state.theoryById.get(q.theory_id);
      const extraText = exp
        ? `${exp.why || ""} ${exp.tip || ""}`
        : card
          ? `${card.title} ${(card.keywords || []).join(" ")}`
          : "";
      return `${q.question} ${allOptsText} ${extraText}`.toLowerCase().includes(qLower);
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
        const isWarn = hasCurriculumWarn(q.id);
        const st = getStatus(q.id);
        const stBadge =
          st === "correct"
            ? '<span class="badge badge-success">✓ Đã đúng</span>'
            : st === "wrong"
              ? '<span class="badge badge-danger">✗ Đang sai</span>'
              : "";
        const warnBadge = isWarn
          ? '<span class="badge badge-warn-special">⚠ Câu đặc biệt (lệch giáo trình)</span>'
          : "";

        let noteHtml = "";
        if (exp?.why) {
          noteHtml = `<div class="speed-keywords"><strong>Giải thích:</strong> ${escapeHtml(exp.why)}${exp.tip ? `<br><strong>⚡ Mẹo nhớ:</strong> ${escapeHtml(exp.tip)}` : ""
            }${exp.warn ? `<br><span style="color: var(--warn)">⚠️ <strong>Lưu ý:</strong> ${escapeHtml(exp.warn)}</span>` : ""
            }</div>`;
        } else if (card) {
          noteHtml = `<div class="speed-keywords"><strong>${escapeHtml(card.title)}:</strong> ${escapeHtml(
            (card.keywords || []).slice(0, 2).join(" • ")
          )}</div>`;
        }
        const profilesHtml = renderProfilesBoxHtml(matchProfilesForQuestion(q));

        return `
          <article class="speed-item ${isWarn ? "is-curriculum-warn" : ""}">
            <div class="speed-item-head">
              <div class="q-badges">
                <span class="badge badge-chapter">Chương ${q.chapter} • Câu ${q.number}</span>
                ${warnBadge}
              </div>
              ${stBadge}
            </div>
            <p class="speed-q">${escapeHtml(q.question)}</p>
            ${renderReviewOptionsHtml(q, null)}
            ${noteHtml}
            ${profilesHtml}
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

  // ---------------- TAB 3: MOCK EXAM (50Q / 40M — FLEXIBLE MULTI-CHAPTER) ----------------
  const CHAPTER_TOTALS = { 1: 168, 2: 155, 3: 188 };

  function computeExamDistribution(chapters, total = 50) {
    const clean = [...new Set(chapters)].filter((c) => c === 1 || c === 2 || c === 3).sort((a, b) => a - b);
    const counts = {};
    if (!clean.length) return counts;
    if (clean.length === 1) {
      counts[clean[0]] = total;
      return counts;
    }
    if (clean.length === 3 && total === 50) {
      return { 1: 16, 2: 15, 3: 19 };
    }

    const getChapterPoolSize = (ch) => {
      if (state.questions.length) {
        return state.questions.filter((q) => q.chapter === ch).length || CHAPTER_TOTALS[ch];
      }
      return CHAPTER_TOTALS[ch];
    };

    const weights = clean.map((ch) => ({ ch, size: getChapterPoolSize(ch) }));
    const sumSize = weights.reduce((acc, w) => acc + w.size, 0);
    const quotas = weights.map((w) => {
      const exact = (total * w.size) / sumSize;
      const base = Math.floor(exact);
      return { ch: w.ch, base, rem: exact - base };
    });

    let remaining = total - quotas.reduce((acc, q) => acc + q.base, 0);
    const byRem = [...quotas].sort((a, b) => b.rem - a.rem || a.ch - b.ch);
    for (let i = 0; i < remaining; i++) {
      byRem[i % byRem.length].base += 1;
    }

    for (const q of quotas) {
      counts[q.ch] = q.base;
    }
    return counts;
  }

  function getExamScopeLabel(chapters) {
    const clean = [...new Set(chapters)].filter((c) => c === 1 || c === 2 || c === 3).sort((a, b) => a - b);
    if (!clean.length) return "Chưa chọn chương";
    if (clean.length === 3) return "Full 3 chương (50 câu)";
    return `${clean.map((c) => `Chương ${c}`).join(" + ")} (50 câu)`;
  }

  function syncExamChapterUI() {
    const selected = [];
    [1, 2, 3].forEach((ch) => {
      const cb = $(`exam-ch-${ch}`);
      if (!cb) return;
      const card = cb.closest(".exam-chapter-card");
      if (cb.checked) selected.push(ch);
      if (card) card.classList.toggle("active", cb.checked);
    });

    state.examChapters = selected;
    const startBtn = $("btn-start-exam");
    const summaryEl = $("exam-scope-summary");
    const selectAllBtn = $("btn-exam-select-all");

    if (selectAllBtn) {
      selectAllBtn.disabled = selected.length === 3;
    }

    if (!selected.length) {
      if (startBtn) startBtn.disabled = true;
      if (summaryEl) {
        summaryEl.textContent = "Vui lòng chọn ít nhất 1 chương để bắt đầu làm bài.";
        summaryEl.classList.add("is-error");
      }
      return;
    }

    if (startBtn) startBtn.disabled = false;
    const dist = computeExamDistribution(selected, 50);
    const breakdown = selected.map((ch) => `${dist[ch]} C${ch}`).join(" + ");
    if (summaryEl) {
      summaryEl.textContent = `Đề 50 câu: ${breakdown}`;
      summaryEl.classList.remove("is-error");
    }
  }

  function startMockExam() {
    if (!state.examChapters.length) {
      syncExamChapterUI();
      return;
    }
    stopExamTimer();
    const pickChapter = (ch, count) => {
      const pool = state.questions.filter((q) => q.chapter === ch);
      return shuffleArray(pool).slice(0, count);
    };

    const dist = computeExamDistribution(state.examChapters, 50);
    const picked = [];
    for (const ch of state.examChapters) {
      if (dist[ch] > 0) {
        picked.push(...pickChapter(ch, dist[ch]));
      }
    }
    const chosen = shuffleArray(picked);
    state.examActiveLabel = getExamScopeLabel(state.examChapters);

    state.examItems = chosen.map((q) => ({
      qid: q.id,
      optionOrder: buildOptionOrder(q, true),
      selectedKey: null,
    }));
    state.examIndex = 0;
    state.examSecondsLeft = 40 * 60;
    state.examStatus = "active";

    $("exam-mode-label").textContent = state.examActiveLabel;
    $("exam-intro").hidden = true;
    $("exam-result").hidden = true;
    $("exam-active").hidden = false;
    closeExamMobileMap();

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

  function buildExamLegendHtml() {
    if (state.examGradingMode === "instant") {
      return `
        <span><i class="dot dot-unseen"></i> Chưa làm</span>
        <span><i class="dot dot-correct"></i> Đúng</span>
        <span><i class="dot dot-wrong"></i> Sai</span>
        <span><i class="dot dot-current"></i> Đang xem</span>
      `;
    }
    return `
      <span><i class="dot dot-unseen"></i> Chưa làm</span>
      <span><i class="dot dot-answered"></i> Đã chọn</span>
      <span><i class="dot dot-current"></i> Đang xem</span>
    `;
  }

  function renderExamGridInto(containerId, scrollCurrent) {
    const grid = $(containerId);
    if (!grid) return;
    const isInstant = state.examGradingMode === "instant";

    grid.innerHTML = "";
    state.examItems.forEach((it, idx) => {
      const q = state.questionsById.get(it.qid);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gplx-cell";
      if (it.selectedKey !== null) {
        if (isInstant) {
          btn.classList.add(it.selectedKey === q?.answer ? "status-correct" : "status-wrong");
        } else {
          btn.classList.add("status-selected");
        }
      }
      if (idx === state.examIndex) {
        btn.classList.add("current");
      }
      btn.textContent = String(idx + 1);
      btn.title = `Câu ${idx + 1}`;
      btn.addEventListener("click", () => {
        state.examIndex = idx;
        renderExamMinimap();
        renderExamCard();
        if (containerId === "exam-minimap-mobile") {
          closeExamMobileMap();
        }
      });
      grid.appendChild(btn);
    });

    if (scrollCurrent) {
      grid.querySelector(".gplx-cell.current")?.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
  }

  function renderExamMinimap() {
    const total = state.examItems.length || 50;
    let answeredCount = 0;
    let correctCount = 0;
    let wrongCount = 0;

    for (const it of state.examItems) {
      if (it.selectedKey !== null) {
        answeredCount++;
        const q = state.questionsById.get(it.qid);
        if (q && it.selectedKey === q.answer) {
          correctCount++;
        } else {
          wrongCount++;
        }
      }
    }

    const isInstant = state.examGradingMode === "instant";
    $("exam-answered-count").textContent = `Đã chọn: ${answeredCount}/${total}`;
    $("exam-map-progress").textContent = `${answeredCount}/${total}`;

    const instantBadge = $("exam-instant-stats");
    if (isInstant) {
      const score10 = ((correctCount / total) * 10).toFixed(2);
      instantBadge.textContent = `Đúng ${correctCount} • Sai ${wrongCount} • ${score10}/10`;
      instantBadge.hidden = false;
      $("exam-map-stats-mobile").textContent = `Đã làm ${answeredCount}/${total} • Đúng ${correctCount} • Sai ${wrongCount} • ${score10}/10`;
    } else {
      instantBadge.hidden = true;
      $("exam-map-stats-mobile").textContent = `Đã chọn: ${answeredCount}/${total}`;
    }

    const legendHtml = buildExamLegendHtml();
    $("exam-map-legend-desktop").innerHTML = legendHtml;
    $("exam-map-legend-mobile").innerHTML = legendHtml;

    renderExamGridInto("exam-minimap", true);
    if (!$("exam-map-drawer-backdrop").hidden) {
      renderExamGridInto("exam-minimap-mobile", true);
    }
  }

  function renderExamExplanation(q, show) {
    const box = $("exam-explain-box");
    if (!show || !q) {
      box.hidden = true;
      return;
    }

    const exp = state.explanationsById[q.id];
    const card = state.theoryById.get(q.theory_id);
    const kwEl = $("exam-explain-keywords");
    const trapEl = $("exam-explain-trap");

    if (exp && exp.why) {
      $("exam-explain-title").textContent = `Giải thích câu ${q.number} (Chương ${q.chapter})`;
      $("exam-explain-body").textContent = exp.why;
      kwEl.innerHTML = exp.tip
        ? `<span class="keyword-chip">⚡ Chốt nhanh: ${escapeHtml(exp.tip)}</span>`
        : "";
      if (exp.warn) {
        trapEl.innerHTML = `⚠️ <strong>Lưu ý / Bẫy:</strong> ${escapeHtml(exp.warn)}`;
        trapEl.hidden = false;
      } else {
        trapEl.hidden = true;
      }
    } else if (card) {
      $("exam-explain-title").textContent = card.title;
      $("exam-explain-body").textContent = card.summary;
      kwEl.innerHTML = (card.keywords || [])
        .map((kw) => `<span class="keyword-chip">${escapeHtml(kw)}</span>`)
        .join("");
      if (card.trap) {
        trapEl.innerHTML = `⚠️ <strong>Bẫy hay nhầm:</strong> ${escapeHtml(card.trap)}`;
        trapEl.hidden = false;
      } else {
        trapEl.hidden = true;
      }
    } else {
      $("exam-explain-title").textContent = `Đáp án đúng: ${q.answer}`;
      $("exam-explain-body").textContent = `${q.answer}. ${q.options[q.answer] || ""}`;
      kwEl.innerHTML = "";
      trapEl.hidden = true;
    }
    renderProfilesInto("exam-profile-box", q);
    box.hidden = false;
  }

  function handleExamAnswer(origKey) {
    if (state.examStatus !== "active") return;
    const item = state.examItems[state.examIndex];
    if (!item) return;

    const isInstant = state.examGradingMode === "instant";
    if (isInstant && item.selectedKey !== null) {
      return; // Locked after first choice in instant grading mode
    }

    item.selectedKey = origKey;
    renderExamMinimap();
    renderExamCard();

    if (isInstant) {
      $("exam-question-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderExamCard() {
    const item = state.examItems[state.examIndex];
    if (!item) return;
    const q = state.questionsById.get(item.qid);
    const isInstant = state.examGradingMode === "instant";
    const isLocked = isInstant && item.selectedKey !== null;

    $("exam-pos").textContent = `Câu ${state.examIndex + 1} / ${state.examItems.length}`;
    $("exam-qid").textContent = `Chương ${q.chapter}`;
    $("exam-question-text").textContent = q.question;

    const optsEl = $("exam-options");
    optsEl.innerHTML = "";
    item.optionOrder.forEach((origKey, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.disabled = isLocked;

      if (isLocked) {
        if (origKey === q.answer) {
          btn.classList.add("correct");
        } else if (origKey === item.selectedKey) {
          btn.classList.add("wrong");
        }
      } else if (item.selectedKey === origKey) {
        btn.classList.add("selected");
      }

      btn.innerHTML = `
        <span class="option-key">${displayLetter(idx)}</span>
        <span class="option-text">${escapeHtml(q.options[origKey])}</span>
      `;
      btn.addEventListener("click", () => handleExamAnswer(origKey));
      optsEl.appendChild(btn);
    });

    renderExamExplanation(q, isLocked);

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
    closeExamMobileMap();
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
    const titleEl = $("exam-result-title");
    if (titleEl) {
      titleEl.textContent = `Kết quả bài thi thử — ${state.examActiveLabel}`;
    }
    $("exam-result-detail").textContent = `${state.examActiveLabel} • Đúng ${correctCount} • Sai/Bỏ trống ${total - correctCount} • Thời gian: ${usedMin}p ${usedRem}s`;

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
        const isUnanswered = it.selectedKey === null;
        const isWarn = hasCurriculumWarn(q.id);
        const exp = state.explanationsById[q.id];
        const card = state.theoryById.get(q.theory_id);
        const warnBadge = isWarn
          ? `<span class="badge badge-warn-special">⚠ Câu đặc biệt (lệch giáo trình)</span>`
          : "";
        const statusLabel = isCorrect ? "✓ Đúng" : isUnanswered ? "✗ Bỏ trống" : "✗ Sai";

        let explainHtml = "";
        if (exp?.why) {
          explainHtml = `<div class="speed-keywords"><strong>📚 Giải thích:</strong> ${escapeHtml(exp.why)}${exp.tip ? `<br><strong>⚡ Chốt nhanh:</strong> ${escapeHtml(exp.tip)}` : ""
            }${exp.warn ? `<br><span style="color: var(--warn)">⚠️ <strong>Lưu ý / Bẫy:</strong> ${escapeHtml(exp.warn)}</span>` : ""
            }</div>`;
        } else if (card) {
          explainHtml = `<div class="speed-keywords">
            <strong>📚 ${escapeHtml(card.title)}:</strong> ${escapeHtml(card.summary)}<br>
            <strong>Từ khóa:</strong> ${escapeHtml((card.keywords || []).join(" • "))}
            ${card.trap ? `<br><span style="color: var(--warn)">⚠️ <strong>Bẫy:</strong> ${escapeHtml(card.trap)}</span>` : ""}
          </div>`;
        }
        const profilesHtml = renderProfilesBoxHtml(matchProfilesForQuestion(q));

        return `
          <article class="speed-item ${isWarn ? "is-curriculum-warn" : ""}">
            <div class="speed-item-head">
              <div class="q-badges">
                <span class="badge badge-neutral">Đề câu #${it.idx + 1}</span>
                <span class="badge badge-chapter">Chương ${q.chapter} • Câu ${q.number}</span>
                ${warnBadge}
              </div>
              <span class="badge ${isCorrect ? "badge-success" : "badge-danger"}">
                ${statusLabel}
              </span>
            </div>
            <p class="speed-q">${escapeHtml(q.question)}</p>
            ${renderReviewOptionsHtml(q, it.selectedKey)}
            ${explainHtml}
            ${profilesHtml}
          </article>
        `;
      })
      .join("");
  }

  // ---------------- EXPORT / IMPORT / RESET & CLOUD SYNC ----------------
  function countAnsweredProgress(progressMap = state.progress) {
    if (!progressMap || typeof progressMap !== "object") return 0;
    let count = 0;
    for (const p of Object.values(progressMap)) {
      if (p && (p.status === "correct" || p.status === "wrong")) {
        count++;
      }
    }
    return count;
  }

  function buildExportPayload() {
    return {
      version: 3,
      exportedAt: new Date().toISOString(),
      progress: state.progress,
      lastPosition: state.lastPosition,
      notes: state.notes,
      pins: state.pins,
      settings: {
        requeueEnabled: state.requeueEnabled,
        highlightEnabled: state.highlightEnabled,
      },
    };
  }

  function applyPayloadData(parsed) {
    const incoming = parsed && parsed.progress && typeof parsed.progress === "object" ? parsed.progress : parsed;
    if (!incoming || typeof incoming !== "object") {
      throw new Error("Invalid format");
    }

    state.suppressAutoSync = true;
    try {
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
      if (parsed && parsed.notes && typeof parsed.notes === "object" && !Array.isArray(parsed.notes)) {
        state.notes = sanitizeNotesMap(parsed.notes);
        saveNotes();
      }
      if (parsed && parsed.pins && typeof parsed.pins === "object") {
        state.pins = sanitizePinsMap(parsed.pins);
        savePins();
      }
      if (parsed && parsed.settings && typeof parsed.settings === "object") {
        if (typeof parsed.settings.requeueEnabled === "boolean") {
          state.requeueEnabled = parsed.settings.requeueEnabled;
          const reqEl = $("opt-requeue");
          if (reqEl) reqEl.checked = state.requeueEnabled;
        }
        if (typeof parsed.settings.highlightEnabled === "boolean") {
          state.highlightEnabled = parsed.settings.highlightEnabled;
          const hlEl = $("opt-highlight-kw");
          if (hlEl) hlEl.checked = state.highlightEnabled;
        }
        saveStudyPrefs();
      }
      saveProgress();
      buildStudyQueue();
      if (state.activeTab === "speed") renderSpeedList();
    } finally {
      state.suppressAutoSync = false;
    }
  }

  function exportProgress() {
    closeDataMenu();
    flushPersonalNoteSave();
    const payload = buildExportPayload();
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
        applyPayloadData(parsed);
        touchLocalUpdatedAt();
        scheduleAutoPush();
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

  function getSyncApi() {
    return window.TrietSync || null;
  }

  function formatHHmm(ts) {
    try {
      return new Date(ts).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    } catch {
      return "";
    }
  }

  function formatSyncCompareTime(ts) {
    const num = Number(ts);
    if (!Number.isFinite(num) || num <= 0) return "Chưa rõ thời gian";
    try {
      return new Date(num).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return "Chưa rõ thời gian";
    }
  }

  function setSyncStatus(text, tone = "muted") {
    const el = $("sync-status");
    if (!el) return;
    el.textContent = text;
    el.className = `sync-status is-${tone}`;
  }

  function initSyncUI() {
    const api = getSyncApi();
    const input = $("sync-code-input");
    const pullBtn = $("btn-sync-pull");
    const pushBtn = $("btn-sync-push");
    if (!input || !pullBtn || !pushBtn) return;

    if (!api || !api.isConfigured()) {
      pullBtn.disabled = true;
      pushBtn.disabled = true;
      setSyncStatus("Chưa cấu hình", "muted");
      return;
    }

    pullBtn.disabled = false;
    pushBtn.disabled = false;

    const savedCode = api.getSavedCode();
    if (savedCode && !input.value) {
      input.value = savedCode;
    }
    const check = api.validateCode(input.value);
    setSyncStatus(check.valid ? "Sẵn sàng" : "Chưa bật", "muted");
  }

  function scheduleAutoPush() {
    if (state.suppressAutoSync) return;
    const api = getSyncApi();
    if (!api || !api.isConfigured()) return;

    const raw = $("sync-code-input")?.value || api.getSavedCode();
    const check = api.validateCode(raw);
    if (!check.valid) return;

    if (state.syncAutoTimer !== null) {
      clearTimeout(state.syncAutoTimer);
    }
    state.syncAutoTimer = setTimeout(() => {
      state.syncAutoTimer = null;
      pushToCloud(check.code, true);
    }, 2500);
  }

  async function pushToCloud(rawCode, isAuto = false) {
    const api = getSyncApi();
    if (!api || !api.isConfigured()) {
      if (!isAuto) setSyncStatus("Chưa cấu hình", "muted");
      return;
    }

    flushPersonalNoteSave();
    const check = api.validateCode(rawCode);
    if (!check.valid) {
      if (!isAuto) setSyncStatus(check.error, "err");
      return;
    }

    if (state.syncBusy) return;
    state.syncBusy = true;
    api.setSavedCode(check.code);
    if ($("sync-code-input")) $("sync-code-input").value = check.code;
    setSyncStatus("Đang đồng bộ...", "busy");

    try {
      const updatedAt = state.localUpdatedAt || Date.now();
      const res = await api.upsertRoom(check.code, {
        answeredCount: countAnsweredProgress(),
        updatedAt,
        payload: buildExportPayload(),
      });
      if (!res.ok) {
        setSyncStatus("Lỗi mạng", "err");
      } else {
        setSyncStatus(`Đã lưu ${formatHHmm(Date.now())}`, "ok");
      }
    } catch {
      setSyncStatus("Lỗi mạng", "err");
    } finally {
      state.syncBusy = false;
    }
  }

  function closeSyncConflictModal() {
    $("sync-conflict-backdrop").hidden = true;
    state.pendingCloudRoom = null;
  }

  async function connectAndPullRoom() {
    const api = getSyncApi();
    if (!api || !api.isConfigured()) {
      setSyncStatus("Chưa cấu hình", "muted");
      return;
    }

    flushPersonalNoteSave();
    const input = $("sync-code-input");
    const check = api.validateCode(input?.value || "");
    if (!check.valid) {
      setSyncStatus(check.error, "err");
      return;
    }

    if (state.syncBusy) return;
    state.syncBusy = true;
    api.setSavedCode(check.code);
    if (input) input.value = check.code;
    setSyncStatus("Đang đồng bộ...", "busy");

    try {
      const res = await api.fetchRoom(check.code);
      if (!res.ok) {
        setSyncStatus("Lỗi mạng", "err");
        return;
      }

      if (!res.data) {
        state.syncBusy = false;
        await pushToCloud(check.code, false);
        return;
      }

      const row = res.data;
      const cloudCount =
        Number.isFinite(Number(row.answered_count))
          ? Number(row.answered_count)
          : countAnsweredProgress(row.payload?.progress || row.payload);
      const localCount = countAnsweredProgress();

      state.pendingCloudRoom = { code: check.code, row };
      $("sync-cloud-count").textContent = `${cloudCount} câu đã làm`;
      $("sync-cloud-time").textContent = `Cập nhật: ${formatSyncCompareTime(row.updated_at)}`;
      $("sync-local-count").textContent = `${localCount} câu đã làm`;
      $("sync-local-time").textContent = state.localUpdatedAt
        ? `Cập nhật: ${formatSyncCompareTime(state.localUpdatedAt)}`
        : "Chưa có thay đổi cục bộ";

      $("sync-conflict-backdrop").hidden = false;
      setSyncStatus("Chờ xác nhận", "busy");
    } catch {
      setSyncStatus("Lỗi mạng", "err");
    } finally {
      state.syncBusy = false;
    }
  }

  function applyCloudRoom() {
    const pending = state.pendingCloudRoom;
    if (!pending?.row) {
      closeSyncConflictModal();
      return;
    }

    try {
      const row = pending.row;
      if (row.payload && typeof row.payload === "object") {
        applyPayloadData(row.payload);
      }
      touchLocalUpdatedAt(Number(row.updated_at) || Date.now());
      closeSyncConflictModal();
      setSyncStatus(`Đã tải ${formatHHmm(Date.now())}`, "ok");
    } catch {
      closeSyncConflictModal();
      setSyncStatus("Dữ liệu Cloud lỗi", "err");
    }
  }

  async function pushLocalOverCloud() {
    const pending = state.pendingCloudRoom;
    const code = pending?.code || $("sync-code-input")?.value || "";
    closeSyncConflictModal();
    await pushToCloud(code, false);
  }

  // ---------------- PHASE 3: GEMINI AI CONFIG & SMART CALLER ----------------
  function getTodayDateKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function loadAiDailyUsage() {
    const today = getTodayDateKey();
    let count = 0;
    try {
      const raw = localStorage.getItem(AI_USAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.date === today && Number.isFinite(Number(parsed.count))) {
          count = Math.max(0, Math.floor(Number(parsed.count)));
        }
      }
    } catch {
      count = 0;
    }
    state.aiDailyUsage = { date: today, count };
    renderAiDailyUsage();
  }

  function saveAiDailyUsage() {
    try {
      localStorage.setItem(AI_USAGE_KEY, JSON.stringify(state.aiDailyUsage));
    } catch {
      // Ignore quota errors
    }
  }

  function incrementAiDailyUsage() {
    const today = getTodayDateKey();
    if (state.aiDailyUsage.date !== today) {
      state.aiDailyUsage = { date: today, count: 0 };
    }
    state.aiDailyUsage.count += 1;
    saveAiDailyUsage();
    renderAiDailyUsage();
  }

  function renderAiDailyUsage() {
    const today = getTodayDateKey();
    if (state.aiDailyUsage.date !== today) {
      state.aiDailyUsage = { date: today, count: 0 };
      saveAiDailyUsage();
    }
    const el = $("ai-daily-usage");
    if (el) {
      el.textContent = `Hôm nay đã gọi: ${state.aiDailyUsage.count} lượt`;
    }
  }

  function loadAiConfig() {
    try {
      const raw = localStorage.getItem(AI_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          state.aiConfig = {
            apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
            models: Array.isArray(parsed.models) ? parsed.models.filter((m) => typeof m === "string") : [],
            extraModels: Array.isArray(parsed.extraModels)
              ? parsed.extraModels.filter((m) => typeof m === "string")
              : [],
            showAllModels: Boolean(parsed.showAllModels),
            primaryModel: typeof parsed.primaryModel === "string" ? parsed.primaryModel : "",
            fallbackModel: typeof parsed.fallbackModel === "string" ? parsed.fallbackModel : "",
          };
        }
      }
    } catch {
      state.aiConfig = {
        apiKey: "",
        models: [],
        extraModels: [],
        showAllModels: false,
        primaryModel: "",
        fallbackModel: "",
      };
    }

    try {
      const rawDiag = localStorage.getItem(AI_DIAG_CACHE_KEY);
      if (rawDiag) {
        const parsedDiag = JSON.parse(rawDiag);
        if (parsedDiag && typeof parsedDiag.text === "string" && parsedDiag.text.trim()) {
          state.aiLastDiag = parsedDiag;
        }
      }
    } catch {
      state.aiLastDiag = null;
    }

    loadAiDailyUsage();
  }

  function saveAiConfig() {
    try {
      localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(state.aiConfig));
    } catch {
      // Ignore quota errors
    }
  }

  function saveAiLastDiag(entry) {
    state.aiLastDiag = entry;
    try {
      localStorage.setItem(AI_DIAG_CACHE_KEY, JSON.stringify(entry));
    } catch {
      // Ignore quota errors
    }
  }

  function setStatusBox(elId, message, type) {
    const el = $(elId);
    if (!message) {
      el.hidden = true;
      el.textContent = "";
      el.className = "ai-status-box";
      return;
    }
    el.hidden = false;
    el.textContent = message;
    el.className = `ai-status-box ai-status-${type || "info"}`;
  }

  function normalizeModelForMatch(modelId) {
    return String(modelId || "")
      .toLowerCase()
      .replace(/(-preview|-it)(?=-|$)/g, "");
  }

  function matchFreeTierMeta(modelId) {
    const lower = String(modelId || "").toLowerCase();
    if (!lower.startsWith("gemini-") && !lower.startsWith("gemma-")) return null;
    if (AI_ZERO_QUOTA_KEYWORDS.some((kw) => lower.includes(kw))) return null;

    const norm = normalizeModelForMatch(lower);
    for (const entry of AI_FREE_TIER_MATCH_ORDER) {
      if (norm === entry.key || norm.startsWith(`${entry.key}-`) || norm.includes(entry.key)) {
        return entry;
      }
    }
    return null;
  }

  function filterTextModels(rawModels) {
    const seen = new Set();
    const freeEntries = [];
    const extraModels = [];

    for (const m of rawModels) {
      if (!m || typeof m !== "object") continue;
      const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      if (!methods.includes("generateContent")) continue;

      const rawName = String(m.name || "").trim();
      const id = rawName.startsWith("models/") ? rawName.slice(7) : rawName;
      const lower = id.toLowerCase();

      if (!lower.startsWith("gemini-") && !lower.startsWith("gemma-")) continue;
      if (AI_NON_TEXT_KEYWORDS.some((kw) => lower.includes(kw))) continue;
      if (seen.has(id)) continue;
      seen.add(id);

      const meta = matchFreeTierMeta(id);
      if (meta) {
        freeEntries.push({ id, priority: meta.priority });
      } else {
        extraModels.push(id);
      }
    }

    freeEntries.sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
    extraModels.sort((a, b) => a.localeCompare(b));

    return {
      freeModels: freeEntries.map((e) => e.id),
      extraModels,
    };
  }

  function pickPreferredPrimaryModel(models) {
    if (!models.length) return "";
    const pref = models.find((id) => matchFreeTierMeta(id)?.key === "gemini-3.5-flash-lite");
    return pref || models[0];
  }

  function pickPreferredFallbackModel(models, primaryModel) {
    if (!models.length) return "";
    const lite31 = models.find((id) => matchFreeTierMeta(id)?.key === "gemini-3.1-flash-lite" && id !== primaryModel);
    if (lite31) return lite31;
    const gemma31b = models.find((id) => matchFreeTierMeta(id)?.key === "gemma-4-31b" && id !== primaryModel);
    if (gemma31b) return gemma31b;
    const other = models.find((id) => id !== primaryModel);
    return other || models[0];
  }

  function getVisibleAiModels() {
    const freeList = state.aiConfig.models || [];
    const extraList = state.aiConfig.extraModels || [];
    return state.aiConfig.showAllModels ? [...freeList, ...extraList] : [...freeList];
  }

  function formatModelOptionLabel(modelId) {
    const meta = matchFreeTierMeta(modelId);
    if (meta) {
      return `${modelId} (${meta.label})`;
    }
    return `${modelId} (Ngoài danh sách Free • nâng cao)`;
  }

  function renderAiModelSelects() {
    const primarySel = $("ai-primary-model");
    const fallbackSel = $("ai-fallback-model");
    const models = getVisibleAiModels();

    if (!models.length) {
      const emptyOpt = `<option value="">-- Bấm "Kiểm tra Key &amp; Tải Model Free" để nạp --</option>`;
      primarySel.innerHTML = emptyOpt;
      fallbackSel.innerHTML = emptyOpt;
      return;
    }

    const optsHtml = models
      .map((id) => `<option value="${escapeHtml(id)}">${escapeHtml(formatModelOptionLabel(id))}</option>`)
      .join("");
    primarySel.innerHTML = optsHtml;
    fallbackSel.innerHTML = optsHtml;

    if (!state.aiConfig.primaryModel || !models.includes(state.aiConfig.primaryModel)) {
      state.aiConfig.primaryModel = pickPreferredPrimaryModel(models);
    }
    if (!state.aiConfig.fallbackModel || !models.includes(state.aiConfig.fallbackModel)) {
      state.aiConfig.fallbackModel = pickPreferredFallbackModel(models, state.aiConfig.primaryModel);
    }

    primarySel.value = state.aiConfig.primaryModel;
    fallbackSel.value = state.aiConfig.fallbackModel;
    saveAiConfig();
  }

  function openAiConfigModal() {
    closeDataMenu();
    $("ai-api-key").value = state.aiConfig.apiKey || "";
    $("ai-api-key").type = "password";
    $("btn-ai-toggle-key").textContent = "👁️";
    $("ai-show-all-models").checked = Boolean(state.aiConfig.showAllModels);
    renderAiDailyUsage();
    renderAiModelSelects();
    setStatusBox("ai-config-status", "", "info");
    $("ai-config-backdrop").hidden = false;
    $("ai-api-key").focus();
  }

  function closeAiConfigModal() {
    $("ai-config-backdrop").hidden = true;
  }

  async function testKeyAndLoadModels() {
    const apiKey = $("ai-api-key").value.trim();
    state.aiConfig.apiKey = apiKey;
    saveAiConfig();

    if (!apiKey) {
      setStatusBox("ai-config-status", "✗ Vui lòng nhập Gemini API Key trước khi kiểm tra.", "err");
      return;
    }

    const btn = $("btn-ai-test-models");
    btn.disabled = true;
    setStatusBox("ai-config-status", "⏳ Đang kiểm tra API Key và lọc danh sách model Free Tier...", "info");

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=100`;
      const res = await fetch(url);
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        const errMsg = data?.error?.message || res.statusText || "Không thể kết nối API";
        setStatusBox("ai-config-status", `✗ HTTP ${res.status}: ${errMsg}`, "err");
        return;
      }

      const { freeModels, extraModels } = filterTextModels(data?.models || []);
      if (!freeModels.length && !extraModels.length) {
        setStatusBox(
          "ai-config-status",
          "✗ Kết nối thành công nhưng không tìm thấy model tạo văn bản (generateContent) phù hợp.",
          "err"
        );
        return;
      }

      state.aiConfig.models = freeModels;
      state.aiConfig.extraModels = extraModels;

      const visible = getVisibleAiModels();
      const targetPool = visible.length ? visible : extraModels;
      if (!visible.length && extraModels.length) {
        state.aiConfig.showAllModels = true;
        $("ai-show-all-models").checked = true;
      }

      state.aiConfig.primaryModel = pickPreferredPrimaryModel(targetPool);
      state.aiConfig.fallbackModel = pickPreferredFallbackModel(targetPool, state.aiConfig.primaryModel);

      saveAiConfig();
      renderAiModelSelects();
      setStatusBox(
        "ai-config-status",
        `✓ Kết nối thành công! Đã nạp ${freeModels.length} model Free Tier${extraModels.length ? ` (ẩn ${extraModels.length} model ngoài danh sách Free)` : ""
        }.`,
        "ok"
      );
    } catch (err) {
      setStatusBox(
        "ai-config-status",
        `✗ Lỗi mạng khi kiểm tra API Key: ${err?.message || "Không thể gửi yêu cầu"}`,
        "err"
      );
    } finally {
      btn.disabled = false;
    }
  }

  async function invokeGeminiModel(apiKey, modelId, promptText) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: promptText }] }],
        generationConfig: {
          temperature: 0.4,
        },
      }),
    });

    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (!res.ok) {
      const errMsg = data?.error?.message || res.statusText || "Lỗi không xác định";
      return { ok: false, status: res.status, message: errMsg };
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const text = parts
      .map((p) => (typeof p?.text === "string" ? p.text : ""))
      .join("")
      .trim();

    if (!text) {
      const reason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || "EMPTY";
      return {
        ok: false,
        status: res.status,
        message: `Model không trả về nội dung văn bản (lý do: ${reason}).`,
      };
    }

    return { ok: true, text, modelUsed: modelId };
  }

  async function callGeminiWithFallback(promptText, onStatus) {
    const apiKey = (state.aiConfig.apiKey || "").trim();
    const primaryModel = (state.aiConfig.primaryModel || state.aiConfig.models?.[0] || "").trim();
    const fallbackModel = (state.aiConfig.fallbackModel || "").trim();

    if (!apiKey) {
      throw new Error("Chưa nhập Gemini API Key. Hãy mở 💾 Dữ liệu → 🤖 Cấu hình Gemini AI để thiết lập.");
    }
    if (!primaryModel) {
      throw new Error("Chưa chọn Model AI. Hãy bấm '🔍 Kiểm tra Key & Tải Model' trong mục Cấu hình Gemini AI.");
    }

    const first = await invokeGeminiModel(apiKey, primaryModel, promptText);
    if (first.ok) {
      incrementAiDailyUsage();
      return { text: first.text, modelUsed: primaryModel, usedFallback: false };
    }

    if (first.status === 503 || first.status === 429) {
      const retryModel = fallbackModel || primaryModel;
      if (typeof onStatus === "function") {
        onStatus(
          `⚠️ Model chính (${primaryModel}) gặp HTTP ${first.status}. Đang đợi 1.5 giây và chuyển sang model dự phòng (${retryModel})...`,
          "warn"
        );
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const second = await invokeGeminiModel(apiKey, retryModel, promptText);
      if (second.ok) {
        incrementAiDailyUsage();
        return { text: second.text, modelUsed: retryModel, usedFallback: true };
      }
      throw new Error(`HTTP ${second.status}: ${second.message}`);
    }

    throw new Error(`HTTP ${first.status}: ${first.message}`);
  }

  // ---------------- SAFE BASIC MARKDOWN RENDERER ----------------
  function formatInlineMarkdown(escapedLine) {
    return escapedLine
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  }

  function renderBasicMarkdown(rawText) {
    const safe = escapeHtml(String(rawText || "").replace(/\r\n/g, "\n"));
    const lines = safe.split("\n");
    const html = [];
    let listType = null; // 'ul' | 'ol' | null
    let paraLines = [];

    const flushPara = () => {
      if (paraLines.length) {
        html.push(`<p>${paraLines.map(formatInlineMarkdown).join("<br>")}</p>`);
        paraLines = [];
      }
    };

    const closeList = () => {
      if (listType) {
        html.push(`</${listType}>`);
        listType = null;
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        flushPara();
        closeList();
        continue;
      }

      const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        flushPara();
        closeList();
        const level = Math.min(hMatch[1].length + 1, 4);
        html.push(`<h${level}>${formatInlineMarkdown(hMatch[2])}</h${level}>`);
        continue;
      }

      const ulMatch = line.match(/^[-*•]\s+(.+)$/);
      if (ulMatch) {
        flushPara();
        if (listType !== "ul") {
          closeList();
          html.push("<ul>");
          listType = "ul";
        }
        html.push(`<li>${formatInlineMarkdown(ulMatch[1])}</li>`);
        continue;
      }

      const olMatch = line.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        flushPara();
        if (listType !== "ol") {
          closeList();
          html.push("<ol>");
          listType = "ol";
        }
        html.push(`<li>${formatInlineMarkdown(olMatch[1])}</li>`);
        continue;
      }

      closeList();
      paraLines.push(line);
    }

    flushPara();
    closeList();
    return html.join("");
  }

  // ---------------- FEATURE 3: AI WEAKNESS DIAGNOSIS ----------------
  function buildDiagnosisData(source) {
    const chStats = {
      1: { total: 0, done: 0, correct: 0, wrong: 0 },
      2: { total: 0, done: 0, correct: 0, wrong: 0 },
      3: { total: 0, done: 0, correct: 0, wrong: 0 },
    };

    for (const q of state.questions) {
      const bucket = chStats[q.chapter];
      if (!bucket) continue;
      bucket.total++;
      const st = getStatus(q.id);
      if (st === "correct") {
        bucket.done++;
        bucket.correct++;
      } else if (st === "wrong") {
        bucket.done++;
        bucket.wrong++;
      }
    }

    let weakQuestions = [];
    let sourceLabel = "Toàn bộ tiến độ ôn tập";

    if (source === "exam") {
      sourceLabel = `Bài thi thử vừa nộp (${state.examActiveLabel})`;
      weakQuestions = state.examItems
        .map((it) => state.questionsById.get(it.qid))
        .filter((q, idx) => q && state.examItems[idx].selectedKey !== q.answer)
        .slice(0, 20);
    } else {
      const candidates = state.questions.filter((q) => {
        const p = state.progress[q.id];
        return p && (p.status === "wrong" || (p.wrongCount || 0) > 0);
      });
      candidates.sort((a, b) => {
        const pa = state.progress[a.id];
        const pb = state.progress[b.id];
        const wa = pa?.status === "wrong" ? 1 : 0;
        const wb = pb?.status === "wrong" ? 1 : 0;
        if (wb !== wa) return wb - wa;
        const wcDiff = (pb?.wrongCount || 0) - (pa?.wrongCount || 0);
        if (wcDiff !== 0) return wcDiff;
        if (a.chapter !== b.chapter) return a.chapter - b.chapter;
        return a.number - b.number;
      });
      weakQuestions = candidates.slice(0, 20);
    }

    const chapterSummary = [1, 2, 3]
      .map((ch) => {
        const s = chStats[ch];
        return `- Chương ${ch}: Đã làm ${s.done}/${s.total} | Đúng ${s.correct} | Sai ${s.wrong}`;
      })
      .join("\n");

    const compactQuestions = weakQuestions
      .map((q) => `- [${q.id}] ${q.question} | Đáp án đúng: ${q.answer}. ${q.options[q.answer]}`)
      .join("\n");

    return { chapterSummary, weakQuestions, compactQuestions, sourceLabel };
  }

  function buildDiagnosisPrompt(data) {
    return [
      "Bạn là giảng viên Triết học Mác - Lênin đang hướng dẫn sinh viên ôn thi cuối kỳ cấp tốc.",
      `Nguồn dữ liệu phân tích: ${data.sourceLabel}.`,
      "",
      "Thống kê tiến độ hiện tại theo từng chương:",
      data.chapterSummary,
      "",
      `Danh sách ${data.weakQuestions.length} câu yếu / sai tiêu biểu nhất:`,
      data.compactQuestions,
      "",
      "Hãy trả lời ngắn gọn, súc tích bằng tiếng Việt theo ĐÚNG 3 phần sau (dùng tiêu đề Markdown ##):",
      "## 1. Lỗ hổng lớn nhất",
      "- Gom các câu sai trên thành 2–3 nhóm kiến thức trọng tâm sinh viên đang hay mất điểm.",
      "## 2. Phân biệt nhanh các cặp hay nhầm",
      "- Chỉ rõ bẫy từ khóa giữa các khái niệm liên quan đến các câu sai đó (dạng gạch đầu dòng súc tích).",
      "## 3. Kế hoạch ôn vá ngay",
      "- Gợi ý đúng 3 bước cụ thể sinh viên nên làm tiếp ngay trên web này (ôn chương nào trước, bật bộ lọc nào, làm đề nào).",
    ].join("\n");
  }

  function formatTimestampVi(isoStr) {
    try {
      const d = new Date(isoStr);
      return d.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return "";
    }
  }

  function updateDiagHistoryButton() {
    $("btn-ai-diag-history").hidden = !state.aiLastDiag;
  }

  function closeAiDiagModal() {
    $("ai-diag-backdrop").hidden = true;
  }

  function renderDiagnosisEntry(entry, fromCache) {
    state.aiDiagRawText = entry.text;
    $("ai-diag-content").innerHTML = renderBasicMarkdown(entry.text);
    const timeStr = entry.createdAt ? ` • ${formatTimestampVi(entry.createdAt)}` : "";
    const tag = fromCache ? " (Đã lưu cục bộ)" : "";
    $("ai-diag-meta").textContent = `${entry.sourceLabel || "Chẩn đoán"} • Model: ${entry.modelUsed || "Gemini"}${timeStr}${tag}`;
    $("btn-ai-diag-copy").disabled = false;
    updateDiagHistoryButton();
  }

  async function runAiDiagnosis(source, forceRerun = false) {
    state.aiDiagSource = source || state.aiDiagSource || "study";
    $("ai-diag-backdrop").hidden = false;
    updateDiagHistoryButton();

    if (state.aiDiagRunning) return;

    const data = buildDiagnosisData(state.aiDiagSource);
    $("ai-diag-meta").textContent = data.sourceLabel;

    if (!data.weakQuestions.length) {
      state.aiDiagRawText = "";
      $("btn-ai-diag-copy").disabled = true;
      setStatusBox(
        "ai-diag-status",
        "Bạn chưa có câu sai nào để phân tích, hãy làm thêm bài rồi quay lại nhé!",
        "info"
      );
      $("ai-diag-content").innerHTML = "";
      return;
    }

    if (
      !forceRerun &&
      state.aiDiagSource === "study" &&
      state.aiLastDiag &&
      state.aiLastDiag.sourceLabel === data.sourceLabel &&
      state.aiLastDiag.wrongCount === data.weakQuestions.length
    ) {
      setStatusBox(
        "ai-diag-status",
        "🕘 Hiển thị lại lần phân tích gần nhất (số câu sai chưa thay đổi, không tốn thêm request). Bấm '🔄 Phân tích lại' để tạo bản mới.",
        "info"
      );
      renderDiagnosisEntry(state.aiLastDiag, true);
      return;
    }

    if (!state.aiConfig.apiKey || !state.aiConfig.primaryModel) {
      state.aiDiagRawText = "";
      $("btn-ai-diag-copy").disabled = true;
      setStatusBox(
        "ai-diag-status",
        "Chưa cấu hình Gemini API Key hoặc chưa tải danh sách Model. Bấm '⚙️ Cài đặt API' bên dưới để thiết lập nhanh.",
        "warn"
      );
      $("ai-diag-content").innerHTML = "";
      return;
    }

    state.aiDiagRunning = true;
    $("btn-ai-diag-rerun").disabled = true;
    $("btn-ai-diag-copy").disabled = true;
    $("ai-diag-content").innerHTML = "";
    setStatusBox(
      "ai-diag-status",
      `⏳ Đang gửi ${data.weakQuestions.length} câu yếu nhất lên ${state.aiConfig.primaryModel} để chẩn đoán...`,
      "info"
    );

    try {
      const prompt = buildDiagnosisPrompt(data);
      const res = await callGeminiWithFallback(prompt, (msg, level) => {
        setStatusBox("ai-diag-status", msg, level || "warn");
      });

      const entry = {
        text: res.text,
        modelUsed: res.modelUsed,
        createdAt: new Date().toISOString(),
        sourceLabel: data.sourceLabel,
        wrongCount: data.weakQuestions.length,
      };
      saveAiLastDiag(entry);
      renderDiagnosisEntry(entry, false);

      if (res.usedFallback) {
        setStatusBox(
          "ai-diag-status",
          `✓ Hoàn tất bằng model dự phòng (${res.modelUsed}). Kết quả đã được lưu tự động.`,
          "ok"
        );
      } else {
        setStatusBox("ai-diag-status", "", "info");
      }
    } catch (err) {
      setStatusBox("ai-diag-status", `✗ ${err?.message || "Lỗi gọi Gemini API"}`, "err");
    } finally {
      state.aiDiagRunning = false;
      $("btn-ai-diag-rerun").disabled = false;
    }
  }

  function showLastAiDiagnosis() {
    if (!state.aiLastDiag) return;
    setStatusBox("ai-diag-status", "🕘 Đang hiển thị kết quả phân tích gần nhất (không tốn thêm request).", "info");
    renderDiagnosisEntry(state.aiLastDiag, true);
  }

  async function copyAiDiagnosis() {
    if (!state.aiDiagRawText) return;
    const btn = $("btn-ai-diag-copy");
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(state.aiDiagRawText);
      } else {
        const ta = document.createElement("textarea");
        ta.value = state.aiDiagRawText;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      const prev = btn.textContent;
      btn.textContent = "✓ Đã copy!";
      setTimeout(() => {
        btn.textContent = prev;
      }, 1500);
    } catch {
      setStatusBox("ai-diag-status", "Không thể copy tự động, bạn có thể bôi đen nội dung để copy.", "warn");
    }
  }

  // ---------------- FEATURE 4: ASK DEEPER (STUDY EXPLANATION) ----------------
  function renderAskDeeperState(qid) {
    const deepBox = $("study-ai-deep-box");
    const btn = $("btn-ai-ask-deeper");
    const cached = state.askDeeperCache.get(qid);

    btn.disabled = false;
    if (state.askDeeperOpenQid === qid && cached) {
      deepBox.hidden = false;
      $("study-ai-deep-meta").textContent = `Model: ${cached.modelUsed}`;
      $("study-ai-deep-status").hidden = true;
      $("study-ai-deep-content").innerHTML = renderBasicMarkdown(cached.text);
      btn.textContent = "🙈 Ẩn giải thích sâu";
    } else {
      deepBox.hidden = true;
      $("study-ai-deep-status").hidden = true;
      $("study-ai-deep-content").innerHTML = "";
      btn.textContent = cached ? "🤖 Hỏi sâu hơn (đã lưu)" : "🤖 Hỏi sâu hơn";
    }
  }

  async function handleAskDeeper() {
    const item = getCurrentStudyItem();
    if (!item || item.selectedKey === null) return;
    const q = state.questionsById.get(item.qid);
    if (!q) return;

    const deepBox = $("study-ai-deep-box");
    const statusEl = $("study-ai-deep-status");
    const contentEl = $("study-ai-deep-content");
    const metaEl = $("study-ai-deep-meta");
    const btn = $("btn-ai-ask-deeper");

    // Toggle hide if currently open for this question
    if (state.askDeeperOpenQid === q.id && !deepBox.hidden) {
      state.askDeeperOpenQid = null;
      renderAskDeeperState(q.id);
      return;
    }

    // Serve from session Map cache immediately
    const cached = state.askDeeperCache.get(q.id);
    if (cached) {
      state.askDeeperOpenQid = q.id;
      renderAskDeeperState(q.id);
      return;
    }

    deepBox.hidden = false;
    contentEl.innerHTML = "";
    metaEl.textContent = "";

    if (!state.aiConfig.apiKey || !state.aiConfig.primaryModel) {
      statusEl.hidden = false;
      statusEl.className = "ai-inline-status ai-status-warn";
      statusEl.textContent =
        "Chưa cấu hình Gemini API Key. Hãy mở 💾 Dữ liệu → 🤖 Cấu hình Gemini AI để thiết lập.";
      return;
    }

    const qid = q.id;
    btn.disabled = true;
    btn.textContent = "⏳ Đang hỏi AI...";
    statusEl.hidden = false;
    statusEl.className = "ai-inline-status ai-status-info";
    statusEl.textContent = `⏳ Đang phân tích câu ${q.number} bằng ${state.aiConfig.primaryModel}...`;

    const optionsText = Object.entries(q.options)
      .map(([k, v]) => `${k}. ${v}`)
      .join("\n");

    const prompt = [
      "Bạn là giảng viên Triết học Mác - Lênin. Hãy giải thích ngắn gọn, dễ hiểu câu trắc nghiệm sau bằng tiếng Việt:",
      `Câu hỏi: ${q.question}`,
      optionsText,
      `Đáp án đúng: ${q.answer}. ${q.options[q.answer]}`,
      "",
      "Yêu cầu trình bày ngắn gọn gồm đúng 2 ý:",
      "1. **Ví dụ đời thường dễ hiểu** minh họa cho bản chất đáp án đúng.",
      "2. **Vì sao các đáp án nhiễu còn lại bị sai** (mỗi đáp án nhiễu 1 gạch đầu dòng rất ngắn).",
    ].join("\n");

    try {
      const res = await callGeminiWithFallback(prompt, (msg) => {
        const cur = getCurrentStudyItem();
        if (cur && cur.qid === qid) {
          statusEl.hidden = false;
          statusEl.className = "ai-inline-status ai-status-warn";
          statusEl.textContent = msg;
        }
      });

      state.askDeeperCache.set(qid, { text: res.text, modelUsed: res.modelUsed });

      const cur = getCurrentStudyItem();
      if (cur && cur.qid === qid) {
        state.askDeeperOpenQid = qid;
        renderAskDeeperState(qid);
      }
    } catch (err) {
      const cur = getCurrentStudyItem();
      if (cur && cur.qid === qid) {
        statusEl.hidden = false;
        statusEl.className = "ai-inline-status ai-status-err";
        statusEl.textContent = `✗ ${err?.message || "Lỗi gọi Gemini API"}`;
        btn.disabled = false;
        btn.textContent = "🤖 Thử hỏi lại";
      }
    }
  }

  function isAnyModalOpen() {
    return (
      !$("ai-config-backdrop").hidden ||
      !$("ai-diag-backdrop").hidden ||
      !$("map-drawer-backdrop").hidden ||
      !$("exam-map-drawer-backdrop").hidden ||
      !$("sync-conflict-backdrop").hidden
    );
  }

  // ---------------- KEYBOARD CONTROLS ----------------
  function handleKeydown(e) {
    const activeEl = document.activeElement;
    const tag = activeEl?.tagName;
    const isEditing =
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      Boolean(activeEl?.isContentEditable);

    if (e.key === "Escape") {
      if (isEditing && activeEl && typeof activeEl.blur === "function") {
        e.preventDefault();
        activeEl.blur();
        return;
      }
      closeDataMenu();
      closeMobileMap();
      closeExamMobileMap();
      closeAiConfigModal();
      closeAiDiagModal();
      if (!$("sync-conflict-backdrop").hidden) {
        closeSyncConflictModal();
        setSyncStatus("Sẵn sàng", "muted");
      }
      return;
    }

    if (isEditing) {
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isAnyModalOpen()) return;

    const key = e.key.toLowerCase();

    // Study mode keyboard controls
    const currentStudyItem = getCurrentStudyItem();
    if (state.activeTab === "study" && currentStudyItem) {
      const item = currentStudyItem;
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

      if (key === "g") {
        e.preventDefault();
        togglePin(item.qid);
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
          handleExamAnswer(item.optionOrder[idx]);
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
      e.target.blur();
      buildStudyQueue();
    });
    $("opt-shuffle-a").addEventListener("change", (e) => {
      state.shuffleOptions = e.target.checked;
      e.target.blur();
      // Preserve current question position when toggling option shuffle
      for (const item of state.studyQueue) {
        if (item.selectedKey === null) {
          const q = state.questionsById.get(item.qid);
          item.optionOrder = buildOptionOrder(q, state.shuffleOptions);
        }
      }
      if (state.activeRequeueItem && state.activeRequeueItem.selectedKey === null) {
        const q = state.questionsById.get(state.activeRequeueItem.qid);
        if (q) {
          state.activeRequeueItem.optionOrder = buildOptionOrder(q, state.shuffleOptions);
        }
      }
      renderStudyCard();
    });
    $("opt-requeue").addEventListener("change", (e) => {
      state.requeueEnabled = e.target.checked;
      e.target.blur();
      saveStudyPrefs();
      if (!state.requeueEnabled) {
        resetRequeue();
        renderStudyCard();
      }
    });
    $("opt-highlight-kw").addEventListener("change", (e) => {
      state.highlightEnabled = e.target.checked;
      e.target.blur();
      saveStudyPrefs();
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
    $("btn-study-pin")?.addEventListener("click", (e) => {
      const item = getCurrentStudyItem();
      if (item) togglePin(item.qid);
      e.currentTarget.blur();
    });
    $("btn-toggle-hint").addEventListener("click", () => {
      const item = getCurrentStudyItem();
      if (!item) return;
      if (item.selectedKey === null) {
        state.showHint = !state.showHint;
      } else {
        state.showExplain = !state.showExplain;
      }
      renderStudyCard();
    });

    // Personal note auto-save & clear
    $("study-note-input").addEventListener("input", (e) => {
      const input = e.target;
      const qid = input.dataset.qid;
      if (!qid) return;
      const statusEl = $("study-note-status");
      statusEl.textContent = "Đang lưu...";
      statusEl.hidden = false;
      if (state.noteSaveTimer !== null) {
        clearTimeout(state.noteSaveTimer);
      }
      state.noteSaveTimer = setTimeout(() => {
        state.noteSaveTimer = null;
        setNote(qid, input.value);
        const savedNote = state.notes[qid] || "";
        const curItem = getCurrentStudyItem();
        if (curItem && curItem.qid === qid) {
          const reminderEl = $("study-note-reminder");
          const reminderTextEl = $("study-note-reminder-text");
          if (savedNote) {
            reminderTextEl.textContent = savedNote;
            reminderEl.hidden = false;
          } else {
            reminderEl.hidden = true;
          }
          $("btn-study-note-clear").hidden = !savedNote;
          statusEl.textContent = savedNote ? "✓ Đã lưu" : "Đã xóa";
        }
      }, 300);
    });
    $("study-note-input").addEventListener("blur", flushPersonalNoteSave);
    $("btn-study-note-clear").addEventListener("click", () => {
      if (state.noteSaveTimer !== null) {
        clearTimeout(state.noteSaveTimer);
        state.noteSaveTimer = null;
      }
      const input = $("study-note-input");
      const qid = input.dataset.qid;
      if (!qid) return;
      setNote(qid, "");
      input.value = "";
      $("study-note-reminder").hidden = true;
      $("btn-study-note-clear").hidden = true;
      const statusEl = $("study-note-status");
      statusEl.textContent = "Đã xóa ghi chú";
      statusEl.hidden = false;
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

    // Mock Exam Chapter Checkboxes & Grading Pills & Actions
    $("exam-chapter-checks").addEventListener("change", () => {
      syncExamChapterUI();
    });
    $("btn-exam-select-all").addEventListener("click", () => {
      [1, 2, 3].forEach((ch) => {
        const cb = $(`exam-ch-${ch}`);
        if (cb) cb.checked = true;
      });
      syncExamChapterUI();
    });

    $("exam-grading-pills").addEventListener("click", (e) => {
      const btn = e.target.closest(".exam-mode-btn");
      if (!btn) return;
      state.examGradingMode = btn.dataset.grading === "instant" ? "instant" : "defer";
      $("exam-grading-pills")
        .querySelectorAll(".exam-mode-btn")
        .forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle("active", isActive);
          b.setAttribute("aria-checked", String(isActive));
        });
    });

    $("btn-open-exam-map-mobile").addEventListener("click", openExamMobileMap);
    $("btn-close-exam-map-mobile").addEventListener("click", closeExamMobileMap);
    $("exam-map-drawer-backdrop").addEventListener("click", (e) => {
      if (e.target === $("exam-map-drawer-backdrop")) closeExamMobileMap();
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

    // Phase 3: Gemini AI Config Modal
    $("btn-open-ai-config").addEventListener("click", openAiConfigModal);
    $("btn-close-ai-config").addEventListener("click", closeAiConfigModal);
    $("btn-ai-config-done").addEventListener("click", closeAiConfigModal);
    $("ai-config-backdrop").addEventListener("click", (e) => {
      if (e.target === $("ai-config-backdrop")) closeAiConfigModal();
    });
    $("ai-api-key").addEventListener("input", (e) => {
      state.aiConfig.apiKey = e.target.value.trim();
      saveAiConfig();
    });
    $("btn-ai-toggle-key").addEventListener("click", () => {
      const inp = $("ai-api-key");
      const show = inp.type === "password";
      inp.type = show ? "text" : "password";
      $("btn-ai-toggle-key").textContent = show ? "🙈" : "👁️";
    });
    $("btn-ai-test-models").addEventListener("click", testKeyAndLoadModels);
    $("ai-show-all-models").addEventListener("change", (e) => {
      state.aiConfig.showAllModels = e.target.checked;
      saveAiConfig();
      renderAiModelSelects();
    });
    $("ai-primary-model").addEventListener("change", (e) => {
      state.aiConfig.primaryModel = e.target.value;
      saveAiConfig();
    });
    $("ai-fallback-model").addEventListener("change", (e) => {
      state.aiConfig.fallbackModel = e.target.value;
      saveAiConfig();
    });

    // Phase 3: AI Weakness Diagnosis Modal
    $("btn-ai-diag-study").addEventListener("click", () => runAiDiagnosis("study"));
    $("btn-ai-diag-exam").addEventListener("click", () => runAiDiagnosis("exam"));
    $("btn-close-ai-diag").addEventListener("click", closeAiDiagModal);
    $("ai-diag-backdrop").addEventListener("click", (e) => {
      if (e.target === $("ai-diag-backdrop")) closeAiDiagModal();
    });
    $("btn-ai-diag-history").addEventListener("click", showLastAiDiagnosis);
    $("btn-ai-diag-open-config").addEventListener("click", () => {
      closeAiDiagModal();
      openAiConfigModal();
    });
    $("btn-ai-diag-copy").addEventListener("click", copyAiDiagnosis);
    $("btn-ai-diag-rerun").addEventListener("click", () => runAiDiagnosis(state.aiDiagSource, true));

    // Phase 3: Ask Deeper in Study Explanation Box
    $("btn-ai-ask-deeper").addEventListener("click", handleAskDeeper);

    // Supabase Room Sync
    $("btn-sync-pull").addEventListener("click", connectAndPullRoom);
    $("btn-sync-push").addEventListener("click", () => {
      pushToCloud($("sync-code-input").value, false);
    });
    $("sync-code-input").addEventListener("input", (e) => {
      const api = getSyncApi();
      if (!api || !api.isConfigured()) return;
      const check = api.validateCode(e.target.value);
      if (check.valid) {
        api.setSavedCode(check.code);
        setSyncStatus("Sẵn sàng", "muted");
      } else if (!e.target.value.trim()) {
        api.setSavedCode("");
        setSyncStatus("Chưa bật", "muted");
      }
    });
    $("sync-code-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        connectAndPullRoom();
      }
    });
    $("btn-close-sync-conflict").addEventListener("click", () => {
      closeSyncConflictModal();
      setSyncStatus("Sẵn sàng", "muted");
    });
    $("btn-sync-conflict-cancel").addEventListener("click", () => {
      closeSyncConflictModal();
      setSyncStatus("Sẵn sàng", "muted");
    });
    $("sync-conflict-backdrop").addEventListener("click", (e) => {
      if (e.target === $("sync-conflict-backdrop")) {
        closeSyncConflictModal();
        setSyncStatus("Sẵn sàng", "muted");
      }
    });
    $("btn-sync-use-cloud").addEventListener("click", applyCloudRoom);
    $("btn-sync-use-local").addEventListener("click", pushLocalOverCloud);
    window.addEventListener("triet-sync-ready", initSyncUI);

    // Auto-blur clicked buttons so Space/Enter never re-triggers the last clicked button
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (btn && typeof btn.blur === "function") {
        btn.blur();
      }
    });

    // Global keyboard shortcuts attached to window
    window.addEventListener("keydown", handleKeydown);
  }

  // ---------------- BOOTSTRAP ----------------
  async function init() {
    initTheme();
    loadProgress();
    loadStudyPrefs();
    loadNotes();
    loadPins();
    loadAiConfig();
    bindEvents();
    initSyncUI();

    try {
      const [qRes, tRes, eRes, pRes] = await Promise.all([
        fetch("./data/questions.json"),
        fetch("./data/theory_cards.json"),
        fetch("./data/explanations.json").catch(() => null),
        fetch("./data/profiles.json").catch(() => null),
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
      if (pRes && pRes.ok) {
        try {
          const profJson = await pRes.json();
          if (Array.isArray(profJson)) {
            state.profiles = profJson;
          }
        } catch {
          state.profiles = [];
        }
      }

      state.questions = questions;
      state.questionsById = new Map(questions.map((q) => [q.id, q]));
      state.theoryById = new Map(cards.map((c) => [c.id, c]));

      $("status-banner").hidden = true;
      $("main-content").hidden = false;

      updateHeaderStats();
      syncExamChapterUI();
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
