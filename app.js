(function () {
  "use strict";

  const Data = window.TimetableData;
  if (!Data) return;

  const {
    SUBJECTS,
    DAYS,
    DEFAULT_SETTINGS,
    STORAGE_KEYS,
    clone,
    mergeSettings,
    getSchedule,
    dayLabel,
    subjectName,
    makeAnswer
  } = Data;

  const DAY_ALIASES = {
    monday: ["monday", "mondays"],
    tuesday: ["tuesday", "tuesdays"],
    wednesday: ["wednesday", "wednesdays"],
    thursday: ["thursday", "thursdays"],
    friday: ["friday", "fridays"]
  };

  const READING_PRACTICE = {
    feelings: [
      { id: "good", en: "good", ja: "元気", sentence: "I'm good." },
      { id: "happy", en: "happy", ja: "うれしい", sentence: "I'm happy." },
      { id: "sleepy", en: "sleepy", ja: "ねむい", sentence: "I'm sleepy." },
      { id: "hungry", en: "hungry", ja: "おなかがすいた", sentence: "I'm hungry." },
      { id: "tired", en: "tired", ja: "つかれた", sentence: "I'm tired." },
      { id: "fine", en: "fine", ja: "調子がいい", sentence: "I'm fine." },
      { id: "great", en: "great", ja: "とても元気", sentence: "I'm great." },
      { id: "excited", en: "excited", ja: "わくわくしている", sentence: "I'm excited." },
      { id: "okay", en: "okay", ja: "まあまあ", sentence: "I'm okay." },
      { id: "hot", en: "hot", ja: "暑い", sentence: "I'm hot." }
    ],
    likes: [
      { en: "soccer", ja: "サッカー" },
      { en: "baseball", ja: "野球" },
      { en: "basketball", ja: "バスケットボール" },
      { en: "dodgeball", ja: "ドッジボール" },
      { en: "swimming", ja: "水泳" },
      { en: "running", ja: "走ること" },
      { en: "music", ja: "音楽" },
      { en: "drawing", ja: "絵をかくこと" },
      { en: "reading", ja: "読書" },
      { en: "games", ja: "ゲーム" },
      { en: "animals", ja: "動物" },
      { en: "cooking", ja: "料理" },
      { en: "science", ja: "理科" },
      { en: "English", ja: "英語" },
      { en: "math", ja: "算数" },
      { en: "arts and crafts", ja: "図工" },
      { en: "anime", ja: "アニメ" },
      { en: "movies", ja: "映画" },
      { en: "camping", ja: "キャンプ" },
      { en: "computers", ja: "コンピュータ" }
    ],
    months: [
      { en: "January", ja: "1月" },
      { en: "February", ja: "2月" },
      { en: "March", ja: "3月" },
      { en: "April", ja: "4月" },
      { en: "May", ja: "5月" },
      { en: "June", ja: "6月" },
      { en: "July", ja: "7月" },
      { en: "August", ja: "8月" },
      { en: "September", ja: "9月" },
      { en: "October", ja: "10月" },
      { en: "November", ja: "11月" },
      { en: "December", ja: "12月" }
    ],
    days: Array.from({ length: 31 }, (_, index) => {
      const n = index + 1;
      const suffix = n === 1 || n === 21 || n === 31 ? "st" : n === 2 || n === 22 ? "nd" : n === 3 || n === 23 ? "rd" : "th";
      return { en: `${n}${suffix}`, ja: `${n}日` };
    })
  };

  const STATE_LABELS = {
    idle: "準備OK",
    speakingQuestion: "読み上げ中",
    preparing: "準備中",
    listening: "聞いています",
    processing: "確認中",
    showingResult: "結果表示",
    practicingWord: "部分練習",
    completed: "完了",
    error: "確認が必要"
  };

  const ALT_TEST_BLOCKS = [
    {
      id: "feeling",
      title: "How are you?",
      question: "Hello! How are you?",
      hint: "I'm good. / I'm happy. / I'm sleepy. など、自分の気持ちを1つ選んで答えます。"
    },
    {
      id: "like",
      title: "What do you like?",
      question: "What do you like?",
      hint: "I like soccer. の形で、自分の好きなものを1つ答えます。"
    },
    {
      id: "birthday",
      title: "When is your birthday?",
      question: "When is your birthday?",
      hint: "My birthday is May 10th. の形で、月日まで答えます。"
    },
    {
      id: "timetable",
      title: "Timetable",
      question: "",
      hint: "I have math, P.E., ... on Monday. の形で、1時間目から順番に答えます。"
    }
  ];

  const PRAISE_CARDS = [
    { id: "good", word: "Good!", ja: "いいね", rarity: "normal" },
    { id: "great", word: "Great!", ja: "よくできた", rarity: "normal" },
    { id: "nice", word: "Nice!", ja: "すてき", rarity: "normal" },
    { id: "well-done", word: "Well done!", ja: "よくやったね", rarity: "normal" },
    { id: "nice-try", word: "Nice try!", ja: "いいチャレンジ", rarity: "normal" },
    { id: "keep-going", word: "Keep going!", ja: "その調子", rarity: "normal" },
    { id: "you-did-it", word: "You did it!", ja: "できたね", rarity: "normal" },
    { id: "good-job", word: "Good job!", ja: "よくできました", rarity: "normal" },
    { id: "cool", word: "Cool!", ja: "かっこいい", rarity: "normal" },
    { id: "smile", word: "Smile!", ja: "笑顔でいこう", rarity: "normal" },
    { id: "try-again", word: "Try again!", ja: "もう一度やってみよう", rarity: "normal" },
    { id: "go-for-it", word: "Go for it!", ja: "がんばって", rarity: "normal" },
    { id: "nice-speaking", word: "Nice speaking!", ja: "話し方がいいね", rarity: "normal" },
    { id: "clear-voice", word: "Clear voice!", ja: "聞きやすい声", rarity: "normal" },
    { id: "big-smile", word: "Big smile!", ja: "いい笑顔", rarity: "normal" },
    { id: "wonderful", word: "Wonderful!", ja: "すばらしい", rarity: "rare" },
    { id: "excellent", word: "Excellent!", ja: "たいへんよい", rarity: "rare" },
    { id: "amazing", word: "Amazing!", ja: "びっくりするほどいい", rarity: "super" },
    { id: "fantastic", word: "Fantastic!", ja: "とてもすばらしい", rarity: "super" },
    { id: "super-speaker", word: "Super Speaker!", ja: "話す力がすごい", rarity: "hyper" }
  ];

  const CARD_STORAGE_KEY = "matsu5PraiseCards.v1";

  const RARITY_LABELS = {
    normal: "ノーマル",
    rare: "レア",
    super: "スーパーレア",
    hyper: "ハイパーレア"
  };

  const GACHA_PROBABILITY_TEXT = "ノーマル 20/30、レア 6/30（5分の1）、スーパーレア 3/30、ハイパーレア 1/30";
  const HYPER_REWARD_TEXT = "ハイパーレアが出たら、シール係からシールをプレゼント";

  function normalizeText(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/\bi\s*['’]?\s*m\b/g, "i am")
      .replace(/\bp\s*\.?\s*e\.?\b/g, "pe")
      .replace(/\bhome\s+room\b/g, "homeroom")
      .replace(/[^a-z0-9\s']/g, " ")
      .replace(/'/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenize(text) {
    const normalized = normalizeText(text);
    return normalized ? normalized.split(" ") : [];
  }

  let aliasMatchersCache = null;
  function buildAliasMatchers() {
    if (aliasMatchersCache) return aliasMatchersCache;
    const matchers = [];
    Object.values(SUBJECTS).forEach((subject) => {
      subject.aliases.forEach((alias) => {
        const tokens = tokenize(alias);
        if (!tokens.length) return;
        matchers.push({
          id: subject.id,
          alias: normalizeText(alias),
          tokens,
          length: tokens.length
        });
      });
    });
    matchers.sort((a, b) => b.length - a.length || b.alias.length - a.alias.length);
    aliasMatchersCache = matchers;
    return matchers;
  }

  function extractSubjects(text) {
    const words = tokenize(text);
    const matchers = buildAliasMatchers();
    const found = [];
    let index = 0;
    while (index < words.length) {
      const match = matchers.find((candidate) => {
        if (index + candidate.tokens.length > words.length) return false;
        return candidate.tokens.every((token, offset) => words[index + offset] === token);
      });
      if (match) {
        found.push({
          id: match.id,
          start: index,
          end: index + match.tokens.length - 1,
          text: words.slice(index, index + match.tokens.length).join(" ")
        });
        index += match.tokens.length;
      } else {
        index += 1;
      }
    }
    return found;
  }

  function countById(sequence) {
    return sequence.reduce((map, id) => {
      map[id] = (map[id] || 0) + 1;
      return map;
    }, {});
  }

  function lcsPairs(expected, spoken) {
    const rows = expected.length + 1;
    const cols = spoken.length + 1;
    const dp = Array.from({ length: rows }, () => Array(cols).fill(0));
    for (let i = 1; i < rows; i += 1) {
      for (let j = 1; j < cols; j += 1) {
        dp[i][j] = expected[i - 1] === spoken[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    const pairs = [];
    let i = expected.length;
    let j = spoken.length;
    while (i > 0 && j > 0) {
      if (expected[i - 1] === spoken[j - 1]) {
        pairs.unshift({ expectedIndex: i - 1, spokenIndex: j - 1, id: expected[i - 1] });
        i -= 1;
        j -= 1;
      } else if (dp[i - 1][j] >= dp[i][j - 1]) {
        i -= 1;
      } else {
        j -= 1;
      }
    }
    return pairs;
  }

  function isSameMultiset(a, b) {
    const ac = countById(a);
    const bc = countById(b);
    const keys = new Set([...Object.keys(ac), ...Object.keys(bc)]);
    return [...keys].every((key) => (ac[key] || 0) === (bc[key] || 0));
  }

  function isOneAdjacentSwap(expected, spoken) {
    if (expected.length !== spoken.length || !isSameMultiset(expected, spoken)) return false;
    const diffs = [];
    expected.forEach((id, index) => {
      if (spoken[index] !== id) diffs.push(index);
    });
    if (diffs.length !== 2) return false;
    const [first, second] = diffs;
    return second === first + 1
      && spoken[first] === expected[second]
      && spoken[second] === expected[first];
  }

  function getMissingAndExtra(expected, spoken) {
    const expectedCounts = countById(expected);
    const spokenCounts = countById(spoken);
    const missing = [];
    const extra = [];
    Object.keys(expectedCounts).forEach((id) => {
      const count = expectedCounts[id] - (spokenCounts[id] || 0);
      for (let i = 0; i < count; i += 1) missing.push(id);
    });
    Object.keys(spokenCounts).forEach((id) => {
      const count = spokenCounts[id] - (expectedCounts[id] || 0);
      for (let i = 0; i < count; i += 1) extra.push(id);
    });
    return { missing, extra };
  }

  function hasStartPhrase(normalized) {
    return /\b(i|we) have\b/.test(normalized);
  }

  function dayMention(normalized, dayId) {
    return DAY_ALIASES[dayId].some((alias) => new RegExp(`\\b${alias}\\b`).test(normalized));
  }

  function hasOnDayPhrase(normalized, dayId) {
    return DAY_ALIASES[dayId].some((alias) => new RegExp(`\\bon ${alias}\\b`).test(normalized));
  }

  function detectOtherDay(spokenIds, currentDay, settings) {
    if (!spokenIds.length) return null;
    const schedule = getSchedule(settings);
    let best = null;
    DAYS.forEach((day) => {
      if (day.id === currentDay) return;
      const expected = schedule[day.id];
      const pairs = lcsPairs(expected, spokenIds);
      const exact = expected.length === spokenIds.length && expected.every((id, i) => id === spokenIds[i]);
      const sameSubjects = isSameMultiset(expected, spokenIds);
      const score = (exact ? 100 : 0) + (sameSubjects ? 30 : 0) + pairs.length;
      if (!best || score > best.score) best = { dayId: day.id, score, exact, sameSubjects };
    });
    if (best && (best.exact || (best.sameSubjects && best.score >= 34))) return best;
    return null;
  }

  function makePeriodStatuses(expected, spoken, missingIds, extraIds) {
    const exactOrder = expected.length === spoken.length && expected.every((id, index) => spoken[index] === id);
    if (isSameMultiset(expected, spoken) && !exactOrder) {
      return expected.map((id, index) => ({
        period: index + 1,
        id,
        status: spoken[index] === id ? "conveyed" : "order"
      }));
    }
    // 重複教科は左から順に照合し、1回目だけ聞こえた場合の不足時限を正確に出す。
    let spokenCursor = 0;
    return expected.map((id, index) => {
      const foundAt = spoken.indexOf(id, spokenCursor);
      if (foundAt >= 0) {
        spokenCursor = foundAt + 1;
        return { period: index + 1, id, status: "conveyed" };
      }
      return { period: index + 1, id, status: "missing" };
    }).map((entry) => {
      if (entry.status === "missing" && !missingIds.includes(entry.id)) {
        return { ...entry, status: "order" };
      }
      return entry;
    });
  }

  function analyzeUtterance(text, dayId, settings) {
    const activeSettings = mergeSettings(settings);
    const schedule = getSchedule(activeSettings);
    const expected = schedule[dayId] || [];
    const normalized = normalizeText(text);
    const extracted = extractSubjects(text);
    const spoken = extracted.map((item) => item.id);
    const { missing, extra } = getMissingAndExtra(expected, spoken);
    const orderCorrect = expected.length === spoken.length && expected.every((id, index) => spoken[index] === id);
    const contentComplete = missing.length === 0;
    const oneSwap = isOneAdjacentSwap(expected, spoken);
    const otherDay = detectOtherDay(spoken, dayId, activeSettings);
    const startOk = hasStartPhrase(normalized);
    const dayOk = dayMention(normalized, dayId);
    const onDayOk = hasOnDayPhrase(normalized, dayId);
    const andOk = /\band\b/.test(normalized);
    const statuses = makePeriodStatuses(expected, spoken, missing, extra);
    const orderIssueCount = orderCorrect ? 0 : statuses.filter((entry) => entry.status === "order").length || (spoken.length ? 2 : 0);
    const contentScore = (!otherDay && contentComplete && extra.length === 0) ? 3 : (missing.length + extra.length === 1 ? 2 : 1);
    const orderScore = orderCorrect ? 3 : (oneSwap || orderIssueCount <= 2 ? 2 : 1);
    const formScore = startOk && dayOk ? 3 : (startOk || dayOk ? 2 : 1);
    const totalScore = contentScore + orderScore + formScore;
    const finalLabel = totalScore >= 8 ? "よくできた" : totalScore >= 5 ? "できた" : "もう一度練習しよう";
    let level = 4;
    if (contentComplete && extra.length === 0 && orderCorrect && startOk && dayOk) {
      level = 1;
    } else if (contentComplete && extra.length === 0 && orderCorrect) {
      level = 2;
    } else if (missing.length === 1 || extra.length === 1 || oneSwap) {
      level = 3;
    }
    if (otherDay || spoken.length === 0 || missing.length >= 2) level = 4;

    return {
      input: text || "",
      normalized,
      dayId,
      expected,
      extracted,
      spoken,
      missing,
      extra,
      statuses,
      orderCorrect,
      contentComplete,
      oneSwap,
      orderIssueCount,
      startOk,
      dayOk,
      onDayOk,
      andOk,
      otherDay,
      level,
      auto: {
        content: contentScore,
        order: orderScore,
        form: formScore,
        total: totalScore,
        label: finalLabel
      }
    };
  }

  function candidateScore(analysis, confidence) {
    const base = analysis.auto.content * 90 + analysis.auto.order * 55 + analysis.auto.form * 25;
    const subjectScore = analysis.statuses.filter((entry) => entry.status === "conveyed").length * 18;
    const penalties = analysis.extra.length * 12 + analysis.missing.length * 18 + (analysis.otherDay ? 70 : 0);
    return base + subjectScore - penalties + (Number(confidence) || 0) * 10;
  }

  function chooseBestCandidate(candidates, dayId, settings) {
    const normalizedCandidates = (candidates || []).map((item) => typeof item === "string"
      ? { transcript: item, confidence: 0 }
      : { transcript: item.transcript || "", confidence: item.confidence || 0 });
    if (!normalizedCandidates.length) normalizedCandidates.push({ transcript: "", confidence: 0 });
    const scored = normalizedCandidates.slice(0, 5).map((candidate) => {
      const analysis = analyzeUtterance(candidate.transcript, dayId, settings);
      return { ...candidate, analysis, score: candidateScore(analysis, candidate.confidence) };
    });
    scored.sort((a, b) => b.score - a.score || (b.confidence || 0) - (a.confidence || 0));
    return scored[0];
  }

  function listSubjectNames(ids) {
    return ids.map(subjectName).join("、");
  }

  window.TimetableLogic = {
    normalizeText,
    extractSubjects,
    lcsPairs,
    analyzeUtterance,
    chooseBestCandidate,
    isOneAdjacentSwap,
    getMissingAndExtra
  };

  const root = document.getElementById("app");
  if (!root) return;

  const statePill = document.getElementById("statePill");
  const liveRegion = document.getElementById("liveRegion");

  const app = {
    settings: loadSettings(),
    view: "readingPractice",
    appState: "idle",
    selectedDay: "monday",
    showSchedule: false,
    showPattern: false,
    transcript: "",
    interim: "",
    result: null,
    readAloudText: "",
    readAloudHeard: "",
    reading: {
      feeling: "good",
      like: "soccer",
      month: "May",
      day: "10th",
      timetableDay: "monday"
    },
    recorder: null,
    recordingStream: null,
    recordingChunks: [],
    recordingKey: "",
    recordingUrls: {},
    recordingBlobs: {},
    listenedBlocks: {},
    gachaTickets: 0,
    cardCollection: loadCardCollection(),
    testCompleted: false,
    gachaCard: null,
    activeFocus: null,
    testSession: null,
    timers: [],
    recognition: null,
    finalCandidates: [],
    listenStartedAt: 0,
    manualStopListening: false,
    listenContext: null
  };

  const Speech = {
    voices: [],
    ready: false,
    loadVoices() {
      this.voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      this.ready = this.voices.length > 0;
    },
    selectVoice(lang) {
      this.loadVoices();
      const voices = this.voices;
      const english = voices.filter((voice) => /^en-/i.test(voice.lang));
      if (lang === "ja-JP") {
        return voices.find((voice) => /^ja/i.test(voice.lang)) || null;
      }
      return english.find((voice) => /^en-US/i.test(voice.lang) && /natural|google|premium/i.test(voice.name))
        || english.find((voice) => /^en-US/i.test(voice.lang))
        || english.find((voice) => /^en-GB/i.test(voice.lang) && /natural|google|premium/i.test(voice.name))
        || english.find((voice) => /^en-GB/i.test(voice.lang))
        || english[0]
        || null;
    },
    stop() {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    },
    speak(text, options = {}) {
      if (!window.speechSynthesis || !text) return Promise.resolve();
      this.stop();
      setAppState(options.state || "speakingQuestion");
      return new Promise((resolve) => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = options.lang || "en-US";
        utterance.rate = options.rate || 0.85;
        utterance.pitch = options.pitch || 1;
        const voice = this.selectVoice(utterance.lang);
        if (voice) utterance.voice = voice;
        utterance.onend = () => {
          setAppState("idle");
          resolve();
        };
        utterance.onerror = () => {
          setAppState("idle");
          resolve();
        };
        window.speechSynthesis.speak(utterance);
      });
    }
  };

  if (window.speechSynthesis) {
    Speech.loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", () => Speech.loadVoices());
  }

  function h(tag, attrs = {}, children = []) {
    const element = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      if (value === false || value === null || value === undefined) return;
      if (key === "className") element.className = value;
      else if (key === "text") element.textContent = value;
      else if (key === "htmlFor") element.htmlFor = value;
      else if (key.startsWith("on") && typeof value === "function") element.addEventListener(key.slice(2).toLowerCase(), value);
      else element.setAttribute(key, value === true ? "" : String(value));
    });
    const list = Array.isArray(children) ? children : [children];
    list.flat().forEach((child) => {
      if (child === null || child === undefined || child === false) return;
      element.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return element;
  }

  function icon(name) {
    const span = h("span", { "aria-hidden": "true", className: "button-icon", text: name });
    return span;
  }

  function setAppState(next) {
    app.appState = next;
    if (statePill) statePill.textContent = STATE_LABELS[next] || next;
    if (liveRegion) liveRegion.textContent = STATE_LABELS[next] || next;
  }

  function announce(message) {
    if (liveRegion) liveRegion.textContent = message;
  }

  function loadSettings() {
    try {
      return mergeSettings(JSON.parse(localStorage.getItem(STORAGE_KEYS.settings)));
    } catch (error) {
      return mergeSettings(null);
    }
  }

  function saveSettings(settings) {
    app.settings = mergeSettings(settings);
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(app.settings));
  }

  function clearTimers() {
    app.timers.forEach((timer) => clearInterval(timer));
    app.timers = [];
  }

  function stopRecognition() {
    if (app.recognition) {
      try {
        app.recognition.onend = null;
        app.recognition.onerror = null;
        app.recognition.onresult = null;
        app.recognition.stop();
      } catch (error) {
        try { app.recognition.abort(); } catch (ignore) {}
      }
      app.recognition = null;
    }
  }

  function stopActivity() {
    Speech.stop();
    stopRecognition();
    stopRecording(true);
    clearTimers();
    setAppState("idle");
  }

  function navigate(view) {
    stopActivity();
    app.view = view;
    app.transcript = "";
    app.interim = "";
    app.result = null;
    render();
  }

  function render() {
    root.replaceChildren();
    const content = {
      start: renderStart,
      practice: renderPractice,
      readingPractice: renderReadingPractice,
      testIntro: renderTestIntro,
      cards: renderCards,
      test: renderTest,
      testResults: renderTestResults,
      settings: renderSettings,
      micCheck: renderMicCheck
    }[app.view]();
    root.appendChild(content);
    root.focus({ preventScroll: true });
  }

  function renderStart() {
    return h("section", { className: "app-shell hero", "aria-labelledby": "homeTitle" }, [
      h("div", {}, [
        h("h1", { id: "homeTitle", text: "5年松組 Timetable Speaking Test" }),
        h("p", { className: "subtitle", text: "聞いて、思い出して、英語で伝えよう" }),
        h("p", { className: "lead", text: "音読練習では、自分で選んだ答えを英文にして聞いたり録音したりできます。テストでは、ALTの質問にヒントなしで答える練習をします。" }),
        h("div", { className: "button-grid" }, [
          h("button", { className: "primary", onClick: () => navigate("readingPractice") }, [icon("A"), " 音読練習"]),
          h("button", { className: "secondary", onClick: () => startAltTest() }, [icon("●"), " テスト"])
        ]),
        h("p", { className: "privacy-note" }, [
          h("strong", { text: "プライバシー：" }),
          "このアプリは、録音した音声を保存しません。音声認識結果は、学習のフィードバックにだけ使用します。"
        ])
      ]),
      renderHeroBoard()
    ]);
  }

  function renderHeroBoard() {
    return h("div", { className: "hero-board", "aria-label": "時間割のイメージ" }, [
      h("div", { className: "hero-row" }, [
        h("div", { className: "hero-cell day", text: "Mon" }),
        h("div", { className: "hero-cell ask", lang: "en", text: "What do you have on Monday?" })
      ]),
      h("div", { className: "hero-row" }, [
        h("div", { className: "hero-cell day", text: "Thu" }),
        h("div", { className: "hero-cell", text: "math" }),
        h("div", { className: "hero-cell", text: "integrated" }),
        h("div", { className: "hero-cell", text: "integrated" }),
        h("div", { className: "hero-cell", text: "Japanese" }),
        h("div", { className: "hero-cell", text: "arts" })
      ]),
      h("div", { className: "hero-row" }, [
        h("div", { className: "hero-cell day", text: "Fri" }),
        h("div", { className: "hero-cell ask", lang: "en", text: "I have math, Japanese, English..." })
      ])
    ]);
  }

  function renderModeTabs(active) {
    const tabs = [
      ["readingPractice", "音読練習"],
      ["testIntro", "テスト"],
      ["cards", "カード"]
    ];
    return h("nav", { className: "mode-tabs no-print", "aria-label": "画面切り替え" },
      tabs.map(([view, label]) => h("button", {
        className: active === view ? "active" : "ghost",
        onClick: () => navigate(view),
        "aria-current": active === view ? "page" : false
      }, label))
    );
  }

  function questionFor(dayId) {
    return `What do you have on ${dayLabel(dayId)}?`;
  }

  function renderDaySelector() {
    return h("div", { className: "day-select", role: "group", "aria-label": "曜日を選ぶ" },
      DAYS.map((day) => h("button", {
        className: app.selectedDay === day.id ? "active" : "",
        onClick: () => {
          app.selectedDay = day.id;
          app.showSchedule = false;
          app.result = null;
          render();
        }
      }, `${day.label}\n${day.ja}`))
    );
  }

  function renderPractice() {
    const dayId = app.selectedDay;
    const question = questionFor(dayId);
    return h("section", { className: "app-shell", "aria-labelledby": "practiceTitle" }, [
      renderModeTabs("practice"),
      h("div", { className: "screen-head" }, [
        h("div", {}, [
          h("h1", { id: "practiceTitle", className: "screen-title", text: "練習モード" }),
          h("p", { className: "small-ja", text: "ヒントやお手本を使って、最後は全文で言ってみよう。" })
        ])
      ]),
      renderDaySelector(),
      h("div", { className: "question-card panel" }, [
        h("p", { className: "question-text", lang: "en", text: question }),
        h("div", { className: "action-row no-print" }, [
          h("button", { className: "secondary", disabled: app.appState === "listening", onClick: () => playQuestion(dayId, false) }, "質問を聞く"),
          h("button", { className: "ghost", disabled: app.appState === "listening", onClick: () => playQuestion(dayId, true) }, "ゆっくり聞く"),
          h("button", { className: "ghost", onClick: () => { app.showSchedule = !app.showSchedule; render(); } }, app.showSchedule ? "時間割をかくす" : "時間割を見る"),
          h("button", { className: "ghost", onClick: () => { app.showPattern = !app.showPattern; render(); } }, app.showPattern ? "型をかくす" : "答え方の型"),
          h("button", { className: "success-soft", onClick: () => playAnswer(dayId) }, "全文のお手本")
        ])
      ]),
      app.showSchedule ? renderTimetablePanel(dayId, true) : null,
      app.showPattern ? renderPatternPanel(dayId) : null,
      renderChunkPanel(dayId),
      renderSpeakingPanel(dayId, "practice"),
      app.result ? renderFeedback(app.result, { mode: "practice" }) : null
    ]);
  }

  function renderReadingPractice() {
    const lines = getReadingLines();
    const fullText = lines.map((line) => line.en).join(" ");
    return h("section", { className: "app-shell", "aria-labelledby": "readingTitle" }, [
      renderModeTabs("readingPractice"),
      h("div", { className: "screen-head" }, [
        h("div", {}, [
          h("h1", { id: "readingTitle", className: "screen-title", text: "音読練習" }),
          h("p", { className: "small-ja", text: "採点ではなく、英文を作って聞いて、まねして読む練習です。" })
        ])
      ]),
      h("section", { className: "panel" }, [
        renderSectionTitle("How are you?", "Hello! How are you?"),
        h("div", { className: "choice-buttons", role: "group", "aria-label": "気分を選ぶ" },
          READING_PRACTICE.feelings.map((item) => h("button", {
            className: app.reading.feeling === item.id ? "active choice-button" : "choice-button",
            onClick: () => {
              app.reading.feeling = item.id;
              render();
              Speech.speak(item.sentence, { lang: "en-US", rate: 0.78, state: "practicingWord" });
            }
          }, [
            h("span", { className: "choice-en", lang: "en", text: item.en }),
            h("span", { className: "choice-ja", text: item.ja })
          ]))
        )
      ]),
      h("section", { className: "panel" }, [
        renderSectionTitle("What do you like?", "What do you like?"),
        h("div", { className: "choice-buttons", role: "group", "aria-label": "好きなものを選ぶ" },
          READING_PRACTICE.likes.map((item) => h("button", {
            className: app.reading.like === item.en ? "active choice-button" : "choice-button",
            onClick: () => {
              app.reading.like = item.en;
              render();
              Speech.speak(`I like ${item.en}.`, { lang: "en-US", rate: 0.78, state: "practicingWord" });
            }
          }, [
            h("span", { className: "choice-en", lang: "en", text: item.en }),
            h("span", { className: "choice-ja", text: item.ja })
          ]))
        )
      ]),
      h("section", { className: "panel" }, [
        renderSectionTitle("When is your birthday?", "When is your birthday?"),
        h("p", { className: "small-ja", text: "月だけではなく、月日まで答えます。" }),
        h("div", { className: "form-grid" }, [
          h("div", { className: "field" }, [
            h("label", { htmlFor: "readingMonth", text: "月" }),
            h("select", {
              id: "readingMonth",
              onChange: (event) => { app.reading.month = event.currentTarget.value; render(); }
            }, READING_PRACTICE.months.map((month) => h("option", {
              value: month.en,
              selected: month.en === app.reading.month,
              text: `${month.en.toUpperCase()} / ${month.ja}`
            })))
          ]),
          h("div", { className: "field" }, [
            h("label", { htmlFor: "readingDay", text: "日" }),
            h("select", {
              id: "readingDay",
              onChange: (event) => { app.reading.day = event.currentTarget.value; render(); }
            }, READING_PRACTICE.days.map((day) => h("option", {
              value: day.en,
              selected: day.en === app.reading.day,
              text: `${day.en} / ${day.ja}`
            })))
          ])
        ]),
        h("div", { className: "inline-actions no-print" }, [
          soundIconButton("誕生日の答えを聞く", getBirthdaySentence().en, 0.78),
          soundIconButton("誕生日の答えをゆっくり聞く", getBirthdaySentence().en, 0.58, true)
        ])
      ]),
      renderReadingTimetablePanel(),
      h("section", { className: "panel" }, [
        h("h2", { text: "読む英文" }),
        h("div", { className: "reading-lines" },
          lines.map((line) => h("div", { className: "reading-line-block" }, [
            h("span", { className: `speaker-badge ${line.role}`, text: line.role === "teacher" ? "先生・ALT" : "自分" }),
            h("p", { className: "reading-line", lang: "en", text: line.en }),
            h("p", { className: "reading-ja", text: line.ja }),
            h("div", { className: "block-tools no-print" }, [
              soundIconButton("このブロックを聞く", line.en, 0.74, false, () => markBlockListened(line.id)),
              soundIconButton("このブロックをゆっくり聞く", line.en, 0.56, true, () => markBlockListened(line.id)),
              line.role === "student" ? renderMiniRecorder(`block-${line.id}`) : null
            ])
          ]))
        ),
        h("div", { className: "action-row no-print" }, [
          h("button", { className: "secondary", onClick: () => Speech.speak(fullText, { lang: "en-US", rate: 0.82 }) }, "全文を聞く"),
          h("button", { className: "ghost", onClick: () => Speech.speak(fullText, { lang: "en-US", rate: 0.62 }) }, "ゆっくり聞く"),
          h("button", { className: "success-soft", onClick: () => playReadingLines(lines.map((line) => line.en)) }, "1文ずつ聞く")
        ]),
        renderRecorderPanel("reading-full", "自分の音声を録音して聞く"),
        renderGachaPanel(),
        h("p", { className: "privacy-note", text: "録音はこの画面で聞き返すためだけに使います。録音ファイルとして保存したり、外部へ送信したりしません。" })
      ])
    ]);
  }

  function renderSectionTitle(title, speechText) {
    return h("div", { className: "section-title-row" }, [
      h("h2", { text: title }),
      h("div", { className: "icon-button-row no-print" }, [
        soundIconButton(`${title} を聞く`, speechText, 0.82),
        soundIconButton(`${title} をゆっくり聞く`, speechText, 0.58, true)
      ])
    ]);
  }

  function soundIconButton(label, text, rate, slow, afterPlay) {
    return h("button", {
      className: slow ? "icon-sound slow" : "icon-sound",
      "aria-label": label,
      title: label,
      onClick: () => {
        if (afterPlay) afterPlay();
        Speech.speak(text, { lang: "en-US", rate, state: "practicingWord" });
      }
    }, [
      h("span", { "aria-hidden": "true", text: slow ? "♪" : "🔊" }),
      h("span", { className: "sr-only", text: label })
    ]);
  }

  function getReadingLines() {
    const feeling = READING_PRACTICE.feelings.find((item) => item.id === app.reading.feeling) || READING_PRACTICE.feelings[0];
    const like = READING_PRACTICE.likes.find((item) => item.en === app.reading.like) || READING_PRACTICE.likes[0];
    const month = READING_PRACTICE.months.find((item) => item.en === app.reading.month) || READING_PRACTICE.months[4];
    const day = READING_PRACTICE.days.find((item) => item.en === app.reading.day) || READING_PRACTICE.days[9];
    const birthday = getBirthdaySentence();
    const birthdayJa = `${month.ja}${day.ja}`;
    const timetableAnswer = makeAnswer(app.reading.timetableDay, app.settings);
    return [
      { id: "hello", role: "teacher", en: "Hello! How are you?", ja: "先生・ALT：こんにちは。元気ですか。" },
      { id: "feeling", role: "student", en: feeling.sentence, ja: `自分：私は${feeling.ja}です。` },
      { id: "like-question", role: "teacher", en: "What do you like?", ja: "先生・ALT：あなたは何が好きですか。" },
      { id: "like-answer", role: "student", en: `I like ${like.en}.`, ja: `自分：私は${like.ja}が好きです。` },
      { id: "birthday-question", role: "teacher", en: "When is your birthday?", ja: "先生・ALT：あなたの誕生日はいつですか。" },
      { id: "birthday-answer", role: "student", en: birthday.en, ja: `自分：私の誕生日は${birthdayJa}です。` },
      { id: "timetable-question", role: "teacher", en: questionFor(app.reading.timetableDay), ja: `先生・ALT：${dayLabel(app.reading.timetableDay)}の時間割は何ですか。` },
      { id: "timetable-answer", role: "student", en: timetableAnswer, ja: `自分：${dayLabel(app.reading.timetableDay)}の時間割を1時間目から順番に言います。` }
    ];
  }

  function getBirthdaySentence() {
    const month = READING_PRACTICE.months.find((item) => item.en === app.reading.month) || READING_PRACTICE.months[4];
    const day = READING_PRACTICE.days.find((item) => item.en === app.reading.day) || READING_PRACTICE.days[9];
    return {
      en: `My birthday is ${month.en} ${day.en}.`,
      ja: `${month.ja}${day.ja}`
    };
  }

  function markBlockListened(id) {
    if (app.listenedBlocks[id]) return;
    app.listenedBlocks[id] = true;
    render();
  }

  function allBlocksListened() {
    return getReadingLines().every((line) => app.listenedBlocks[line.id]);
  }

  function gachaUnlocked() {
    return app.gachaTickets > 0;
  }

  function drawGachaCard() {
    if (app.gachaTickets <= 0) return;
    const roll = Math.floor(Math.random() * 30) + 1;
    let pool = PRAISE_CARDS.filter((card) => card.rarity === "normal");
    if (roll === 30) pool = PRAISE_CARDS.filter((card) => card.rarity === "hyper");
    else if (roll >= 27) pool = PRAISE_CARDS.filter((card) => card.rarity === "super");
    else if (roll >= 21) pool = PRAISE_CARDS.filter((card) => card.rarity === "rare");
    app.gachaCard = pool[Math.floor(Math.random() * pool.length)] || PRAISE_CARDS[0];
    app.gachaTickets -= 1;
    app.cardCollection.push({ ...app.gachaCard, acquiredAt: new Date().toISOString() });
    saveCardCollection();
    render();
    Speech.speak(app.gachaCard.word, { lang: "en-US", rate: 0.82, state: "completed" });
  }

  function renderGachaPanel() {
    const unlocked = gachaUnlocked();
    return h("section", { className: unlocked ? "gacha-panel unlocked" : "gacha-panel" }, [
      h("div", { className: "section-title-row" }, [
        h("h3", { text: "ごほうびカードガチャ" }),
        h("button", {
          className: unlocked ? "primary" : "ghost",
          disabled: !unlocked,
          onClick: drawGachaCard
        }, `ガチャをひく${app.gachaTickets ? `（${app.gachaTickets}回）` : ""}`)
      ]),
      h("p", { className: "small-ja", text: `カードは全${PRAISE_CARDS.length}種類です。` }),
      unlocked
        ? h("p", { className: "small-ja", text: "ガチャ券があります。1枚につき1回だけカードを引けます。" })
        : h("p", { className: "small-ja", text: "録音を1回すると、ガチャ券が1枚もらえます。テストを1回最後までやっても1枚もらえます。" }),
      h("p", { className: "probability-note", text: `確率：${GACHA_PROBABILITY_TEXT}` }),
      h("p", { className: "sticker-note", text: HYPER_REWARD_TEXT }),
      app.gachaCard ? renderPraiseCard(app.gachaCard) : null,
      h("button", { className: "ghost", onClick: () => navigate("cards") }, "集めたカードを見る")
    ]);
  }

  function renderPraiseCard(card) {
    return h("article", { className: `praise-card ${card.rarity}` }, [
      h("span", { className: "rarity", text: RARITY_LABELS[card.rarity] }),
      h("p", { className: "praise-word", lang: "en", text: card.word }),
      h("p", { className: "praise-ja", text: card.ja }),
      card.rarity === "hyper" ? h("p", { className: "sticker-note", text: "シール係からシールをプレゼント！" }) : null,
      soundIconButton(`${card.word} を聞く`, card.word, 0.8)
    ]);
  }

  function loadCardCollection() {
    try {
      const saved = JSON.parse(localStorage.getItem(CARD_STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      return [];
    }
  }

  function saveCardCollection() {
    localStorage.setItem(CARD_STORAGE_KEY, JSON.stringify(app.cardCollection));
  }

  function renderCards() {
    const counts = app.cardCollection.reduce((map, card) => {
      map[card.id] = (map[card.id] || 0) + 1;
      return map;
    }, {});
    return h("section", { className: "app-shell", "aria-labelledby": "cardsTitle" }, [
      renderModeTabs("cards"),
      h("div", { className: "screen-head" }, [
        h("div", {}, [
          h("h1", { id: "cardsTitle", className: "screen-title", text: "カードコレクション" }),
          h("p", { className: "small-ja", text: `全${PRAISE_CARDS.length}種類 / 集めたカード：${app.cardCollection.length}枚` })
        ]),
        h("button", { className: "primary", disabled: app.gachaTickets <= 0, onClick: drawGachaCard }, `ガチャをひく${app.gachaTickets ? `（${app.gachaTickets}回）` : ""}`)
      ]),
      h("section", { className: "panel" }, [
        h("h2", { text: "カード一覧" }),
        h("p", { className: "probability-note", text: `ガチャ確率：${GACHA_PROBABILITY_TEXT}` }),
        h("p", { className: "sticker-note", text: HYPER_REWARD_TEXT }),
        h("div", { className: "card-collection-grid" },
          PRAISE_CARDS.map((card) => {
            const count = counts[card.id] || 0;
            return h("article", { className: count ? `collection-card ${card.rarity}` : "collection-card locked" }, [
              h("span", { className: "rarity", text: RARITY_LABELS[card.rarity] }),
              h("p", { className: "collection-word", lang: "en", text: count ? card.word : "???" }),
              h("p", { className: "praise-ja", text: count ? card.ja : "まだ出ていません" }),
              h("p", { className: "small-ja", text: `持っている数：${count}` }),
              count ? soundIconButton(`${card.word} を聞く`, card.word, 0.8) : null
            ]);
          })
        )
      ])
    ]);
  }

  function renderReadingTimetablePanel() {
    const dayId = app.reading.timetableDay;
    const schedule = getSchedule(app.settings)[dayId];
    return h("section", { className: "panel" }, [
      h("h2", { text: "時間割も練習する" }),
      h("p", { className: "small-ja", text: "曜日を選ぶと、1時間目から順番に日本語と英語で出ます。" }),
      h("div", { className: "day-select", role: "group", "aria-label": "時間割の曜日を選ぶ" },
        DAYS.map((day) => h("button", {
          className: dayId === day.id ? "active" : "",
          onClick: () => { app.reading.timetableDay = day.id; render(); }
        }, `${day.label}\n${day.ja}`))
      ),
      h("div", { className: "timetable-grid" },
        schedule.map((id, index) => renderSubjectCard(id, index + 1, false))
      ),
      h("div", { className: "timetable-sound-row no-print" }, [
        h("div", { className: "sound-label" }, [
          h("span", { className: "speaker-badge teacher", text: "先生・ALT" }),
          h("span", { lang: "en", text: questionFor(dayId) })
        ]),
        h("div", { className: "icon-button-row" }, [
          soundIconButton("時間割の質問を聞く", questionFor(dayId), 0.82),
          soundIconButton("時間割の質問をゆっくり聞く", questionFor(dayId), 0.58, true)
        ]),
        h("div", { className: "sound-label" }, [
          h("span", { className: "speaker-badge student", text: "自分" }),
          h("span", { lang: "en", text: makeAnswer(dayId, app.settings) })
        ]),
        h("div", { className: "icon-button-row" }, [
          soundIconButton("時間割の答えを聞く", makeAnswer(dayId, app.settings), 0.74),
          soundIconButton("時間割の答えをゆっくり聞く", makeAnswer(dayId, app.settings), 0.56, true)
        ])
      ])
    ]);
  }

  async function playReadingLines(lines) {
    for (const line of lines) {
      await Speech.speak(line, { lang: "en-US", rate: 0.72, state: "practicingWord" });
      await wait(250);
    }
  }

  function renderTimetablePanel(dayId, withPronunciation) {
    const schedule = getSchedule(app.settings)[dayId];
    return h("section", { className: "panel", "aria-labelledby": `table-${dayId}` }, [
      h("h2", { id: `table-${dayId}`, text: `${dayLabel(dayId)} の時間割` }),
      h("div", { className: "timetable-grid" },
        schedule.map((id, index) => renderSubjectCard(id, index + 1, withPronunciation))
      )
    ]);
  }

  function renderSubjectCard(id, period, withPronunciation) {
    const subject = SUBJECTS[id];
    return h("article", { className: "period-card" }, [
      h("span", { className: "period-number", text: `${period}時間目` }),
      h("div", { className: "subject-line" }, [
        h("span", { className: `subject-icon ${subject.category}`, "aria-hidden": "true", text: subject.icon }),
        h("div", {}, [
          h("p", { className: "subject-name", lang: "en", text: subject.display }),
          h("p", { className: "subject-ja", text: subject.ja })
        ])
      ]),
      withPronunciation ? h("button", {
        className: "mini-button",
        "aria-label": `${subject.display} の発音を聞く`,
        onClick: () => Speech.speak(subject.speak, { lang: "en-US", rate: 0.78, state: "practicingWord" })
      }, "発音を聞く") : null
    ]);
  }

  function renderPatternPanel(dayId) {
    const count = getSchedule(app.settings)[dayId].length;
    const blanks = Array(count).fill("＿＿");
    const sentence = `I have ${blanks.slice(0, -1).join(", ")}, and ${blanks[count - 1]} on ${dayLabel(dayId)}.`;
    return h("section", { className: "panel" }, [
      h("h2", { text: "答え方の型" }),
      h("p", { className: "sentence-pattern", lang: "en", text: sentence })
    ]);
  }

  function answerChunks(dayId) {
    const schedule = getSchedule(app.settings)[dayId];
    const chunks = ["I have " + subjectName(schedule[0]) + ","];
    schedule.slice(1, -1).forEach((id) => chunks.push(subjectName(id) + ","));
    chunks.push("and " + subjectName(schedule[schedule.length - 1]));
    chunks.push("on " + dayLabel(dayId) + ".");
    return chunks;
  }

  function renderChunkPanel(dayId) {
    const chunks = answerChunks(dayId);
    return h("section", { className: "panel" }, [
      h("h2", { text: "区切って聞く" }),
      h("div", { className: "chunks" },
        chunks.map((chunk, index) => h("div", { className: "chunk-row" }, [
          h("span", { lang: "en", text: chunk }),
          h("button", {
            className: "mini-button",
            "aria-label": `${index + 1}番目の区切りを聞く`,
            onClick: () => Speech.speak(chunk, { lang: "en-US", rate: 0.72, state: "practicingWord" })
          }, "聞く")
        ]))
      ),
      h("div", { className: "inline-actions no-print" }, [
        h("button", { className: "success-soft", onClick: () => playChunks(dayId) }, "順番に聞く"),
        h("button", { className: "primary", onClick: () => startListening(dayId, "practice") }, "まねして全文を言う")
      ])
    ]);
  }

  function renderSpeakingPanel(dayId, mode) {
    const disabled = app.appState === "speakingQuestion" || app.appState === "processing";
    return h("section", { className: "panel", "aria-labelledby": `${mode}-speak-title` }, [
      h("h2", { id: `${mode}-speak-title`, text: "マイクで答える" }),
      h("div", { className: "action-row no-print" }, [
        h("button", {
          className: "mic-button",
          disabled,
          onClick: () => startListening(dayId, mode)
        }, [
          app.appState === "listening" ? "聞いています……" : "マイクで答える",
          app.appState === "listening" ? renderWave() : null
        ]),
        h("button", { className: "ghost", disabled: app.appState !== "listening", onClick: finishListening }, "話し終わる"),
        h("button", { className: "danger-soft", onClick: () => { app.transcript = ""; app.interim = ""; app.result = null; render(); } }, "やり直す")
      ]),
      h("div", { className: "recognition-box", "aria-live": "polite" }, [
        h("p", { className: "transcript-final", lang: "en", text: app.transcript || "ここに聞こえた英語が表示されます。" }),
        h("p", { className: "transcript-interim", lang: "en", text: app.interim })
      ])
    ]);
  }

  function renderWave() {
    return h("span", { className: "listening", "aria-hidden": "true" }, [
      h("span", { className: "bar" }),
      h("span", { className: "bar" }),
      h("span", { className: "bar" }),
      h("span", { className: "bar" })
    ]);
  }

  function renderRecorderPanel(key, label) {
    const isRecording = app.appState === "listening" && app.recordingKey === key && app.recorder;
    return h("section", { className: "recorder-panel", "aria-label": label }, [
      h("h3", { text: label }),
      h("div", { className: "action-row no-print" }, [
        h("button", {
          className: isRecording ? "danger-soft" : "primary",
          onClick: () => isRecording ? stopRecording(false) : startRecording(key)
        }, isRecording ? ["録音を止める", renderWave()] : "録音する"),
        h("button", {
          className: "ghost",
          disabled: !app.recordingUrls[key],
          onClick: () => playRecording(key, "normal")
        }, "普通に聞く"),
        h("button", {
          className: "ghost",
          disabled: !app.recordingUrls[key],
          onClick: () => playRecording(key, "squirrel")
        }, "リス風で聞く"),
        h("button", {
          className: "ghost",
          disabled: !app.recordingUrls[key],
          onClick: () => playRecording(key, "robot")
        }, "ロボット風で聞く")
      ]),
      app.recordingUrls[key]
        ? h("audio", { className: "recording-audio", controls: true, src: app.recordingUrls[key], "aria-label": "録音した音声" })
        : h("p", { className: "small-ja", text: "録音すると、ここで自分の声を聞き返せます。" })
    ]);
  }

  function renderMiniRecorder(key) {
    const isRecording = app.appState === "listening" && app.recordingKey === key && app.recorder;
    return h("div", { className: "mini-recorder" }, [
      h("button", {
        className: isRecording ? "mini-button danger-soft" : "mini-button",
        "aria-label": isRecording ? "録音を止める" : "このブロックを録音する",
        title: isRecording ? "録音を止める" : "このブロックを録音する",
        onClick: () => isRecording ? stopRecording(false) : startRecording(key)
      }, isRecording ? "■" : "●"),
      h("button", {
        className: "mini-button",
        disabled: !app.recordingUrls[key],
        "aria-label": "このブロックの録音を聞く",
        title: "このブロックの録音を聞く",
        onClick: () => playRecording(key, "normal")
      }, "▶"),
      h("button", {
        className: "mini-button",
        disabled: !app.recordingUrls[key],
        "aria-label": "このブロックの録音をリス風で聞く",
        title: "このブロックの録音をリス風で聞く",
        onClick: () => playRecording(key, "squirrel")
      }, "R"),
      h("button", {
        className: "mini-button",
        disabled: !app.recordingUrls[key],
        "aria-label": "このブロックの録音をロボット風で聞く",
        title: "このブロックの録音をロボット風で聞く",
        onClick: () => playRecording(key, "robot")
      }, "B")
    ]);
  }

  async function startRecording(key) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      showError("このブラウザでは録音を使用できません。Google Chromeで開いてください。");
      return;
    }
    stopActivity();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      app.recordingStream = stream;
      app.recordingChunks = [];
      app.recordingKey = key;
      app.recorder = new MediaRecorder(stream);
      app.recorder.ondataavailable = (event) => {
        if (event.data && event.data.size) app.recordingChunks.push(event.data);
      };
      app.recorder.onstop = () => {
        const blob = new Blob(app.recordingChunks, { type: app.recorder?.mimeType || "audio/webm" });
        if (app.recordingUrls[key]) URL.revokeObjectURL(app.recordingUrls[key]);
        app.recordingBlobs[key] = blob;
        app.recordingUrls[key] = URL.createObjectURL(blob);
        if (blob.size > 0) {
          app.gachaTickets += 1;
          announce("録音できました。ガチャ券を1枚もらいました。");
        }
        if (app.recordingStream) app.recordingStream.getTracks().forEach((track) => track.stop());
        app.recorder = null;
        app.recordingStream = null;
        app.recordingChunks = [];
        app.recordingKey = "";
        setAppState("idle");
        render();
      };
      app.recorder.start();
      setAppState("listening");
      render();
    } catch (error) {
      showError("マイクの使用が許可されていません。アドレスバー付近のマイク設定を確認してください。");
    }
  }

  function stopRecording(silent) {
    if (!app.recorder) return;
    try {
      if (app.recorder.state !== "inactive") app.recorder.stop();
    } catch (error) {
      if (!silent) showError("録音を止められませんでした。もう一度試してください。");
    }
  }

  function playRecording(key, mode = "normal") {
    const url = app.recordingUrls[key];
    if (!url) return;
    const audio = new Audio(url);
    if (mode === "squirrel") {
      audio.playbackRate = 1.45;
      audio.preservesPitch = false;
      audio.mozPreservesPitch = false;
      audio.webkitPreservesPitch = false;
    }
    if (mode === "robot") {
      audio.playbackRate = 0.88;
    }
    audio.play().catch(() => announce("録音を再生できませんでした。"));
  }

  function playQuestion(dayId, slow) {
    if (app.appState === "listening") return;
    Speech.speak(questionFor(dayId), { lang: "en-US", rate: slow ? 0.65 : 0.85 });
  }

  function playAnswer(dayId) {
    Speech.speak(makeAnswer(dayId, app.settings), { lang: "en-US", rate: 0.78 });
  }

  async function playChunks(dayId) {
    for (const chunk of answerChunks(dayId)) {
      await Speech.speak(chunk, { lang: "en-US", rate: 0.68, state: "practicingWord" });
      await wait(350);
    }
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function recognitionSupported() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function startListening(dayId, mode, options = {}) {
    if (app.appState === "speakingQuestion" || app.appState === "processing") return;
    if (!recognitionSupported()) {
      showError("このブラウザでは音声入力を使用できません。Google Chromeで開いてください。");
      return;
    }
    stopActivity();
    app.listenStartedAt = Date.now();
    app.manualStopListening = false;
    app.listenContext = { dayId, mode, options };
    app.finalCandidates = [];
    app.transcript = "";
    app.interim = "";
    if (mode === "free") app.readAloudHeard = "";
    if (!beginRecognition(dayId, mode, options)) return;
    setAppState("listening");
    render();
    announce("聞いています。ゆっくり最後まで読んでください。");
    const maxTimer = setTimeout(() => {
      app.manualStopListening = true;
      finishListening();
    }, 25000);
    app.timers.push(maxTimer);
  }

  function beginRecognition(dayId, mode, options = {}) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new Recognition();
    app.recognition = recognition;
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = mode !== "test";
    recognition.maxAlternatives = 5;
    recognition.onresult = (event) => handleRecognitionResult(event);
    recognition.onerror = (event) => handleRecognitionError(event);
    recognition.onend = () => {
      if (app.appState !== "listening") return;
      const elapsed = Date.now() - app.listenStartedAt;
      const hasText = Boolean((app.transcript || app.interim || "").trim());
      if (!app.manualStopListening && mode !== "test" && elapsed < 24500) {
        try {
          if (beginRecognition(dayId, mode, options)) return;
        } catch (error) {
          if (!hasText) showError("音声認識を開始できませんでした。少し待って、もう一度試してください。");
          else processRecognition(dayId, mode);
          return;
        }
      }
      processRecognition(dayId, mode);
    };
    try {
      recognition.start();
      return true;
    } catch (error) {
      showError("音声認識を開始できませんでした。少し待って、もう一度試してください。");
      return false;
    }
  }

  function handleRecognitionResult(event) {
    const finals = [];
    const interims = [];
    const combinations = [""];
    for (let i = 0; i < event.results.length; i += 1) {
      const result = event.results[i];
      if (result.isFinal) {
        const alternatives = Array.from(result).slice(0, 5);
        const base = combinations.splice(0, combinations.length);
        base.forEach((prefix) => {
          alternatives.forEach((alt) => {
            if (combinations.length < 5) combinations.push(`${prefix} ${alt.transcript}`.trim());
          });
        });
        finals.push(result[0].transcript);
      } else {
        interims.push(result[0].transcript);
      }
    }
    app.finalCandidates = combinations.filter(Boolean).slice(0, 5).map((transcript, index) => ({
      transcript,
      confidence: event.results[event.results.length - 1]?.[index]?.confidence || 0
    }));
    app.transcript = finals.join(" ").trim();
    app.interim = interims.join(" ").trim();
    updateTranscriptOnly();
  }

  function updateTranscriptOnly() {
    const finalEl = root.querySelector(".transcript-final");
    const interimEl = root.querySelector(".transcript-interim");
    if (finalEl) finalEl.textContent = app.transcript || "聞いています……";
    if (interimEl) interimEl.textContent = app.interim;
  }

  function handleRecognitionError(event) {
    if (event.error === "no-speech" && app.appState === "listening" && !app.manualStopListening) {
      const elapsed = Date.now() - app.listenStartedAt;
      if (elapsed < 24500) return;
    }
    const messages = {
      "not-allowed": "マイクの使用が許可されていません。アドレスバー付近のマイク設定を確認してください。",
      "service-not-allowed": "マイクの使用が許可されていません。アドレスバー付近のマイク設定を確認してください。",
      "audio-capture": "マイクを確認できませんでした。端末のマイクまたはイヤホンマイクを確認してください。",
      "no-speech": "うまく聞き取れなかったよ。マイクに少し近づいて、もう一度言ってみよう。",
      network: "音声認識を開始できませんでした。少し待って、もう一度試してください。"
    };
    showError(messages[event.error] || "音声認識を開始できませんでした。少し待って、もう一度試してください。");
  }

  function finishListening() {
    clearTimers();
    app.manualStopListening = true;
    if (app.recognition) {
      try {
        app.recognition.stop();
      } catch (error) {
        const context = app.listenContext || { dayId: app.selectedDay, mode: "practice" };
        processRecognition(context.dayId, context.mode);
      }
    }
  }

  function processRecognition(dayId, mode) {
    stopRecognition();
    setAppState("processing");
    const candidates = app.finalCandidates.length ? app.finalCandidates : [{ transcript: app.transcript || app.interim, confidence: 0 }];
    if (mode === "free") {
      app.readAloudHeard = candidates[0]?.transcript || app.transcript || app.interim || "うまく聞き取れなかったよ。もう一度ゆっくり読んでみよう。";
      app.transcript = app.readAloudHeard;
      app.interim = "";
      setAppState("idle");
      render();
      return;
    }
    const best = chooseBestCandidate(candidates, dayId, app.settings);
    app.transcript = best.transcript;
    app.interim = "";
    app.result = best.analysis;
    setAppState("showingResult");
    if (mode === "test") {
      recordTestResult(best.analysis);
    } else {
      render();
      speakShortFeedback(best.analysis);
    }
  }

  function showError(message) {
    stopRecognition();
    setAppState("error");
    app.interim = "";
    app.transcript = message;
    announce(message);
    render();
  }

  function speakShortFeedback(analysis) {
    const english = analysis.level <= 2 ? "Great!" : "Nice try!";
    const japanese = analysis.level <= 2
      ? "全部、順番どおり伝わったよ。"
      : makeJapaneseAdvice(analysis);
    Speech.speak(english, { lang: "en-US", rate: 0.85, state: "showingResult" })
      .then(() => Speech.speak(japanese, { lang: "ja-JP", rate: 0.95, state: "showingResult" }));
    if (analysis.level === 1) showConfetti();
  }

  function makeJapaneseAdvice(analysis) {
    if (analysis.missing.length) {
      const firstMissing = analysis.missing[0];
      const period = analysis.statuses.find((entry) => entry.status === "missing" && entry.id === firstMissing)?.period;
      return `${period ? `${period}時間目の` : ""}${subjectName(firstMissing)}を付け足してみよう。`;
    }
    if (!analysis.orderCorrect) return "時間割の順番でもう一度言ってみよう。";
    if (!analysis.dayOk) return `最後に on ${dayLabel(analysis.dayId)} を付けてみよう。`;
    return "もう一度ゆっくり言ってみよう。";
  }

  function showConfetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = h("div", { className: "confetti", "aria-hidden": "true" });
    for (let i = 0; i < 16; i += 1) {
      layer.appendChild(h("span", {
        className: "star",
        text: "★",
        style: `left:${5 + Math.random() * 90}%; animation-delay:${Math.random() * 260}ms;`
      }));
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 1500);
  }

  function renderFeedback(analysis, options = {}) {
    const titles = {
      1: ["Perfect!", "level-perfect", "1時間目から最後まで、順番どおり英語で伝えられたよ。長い英文を最後まで言えたね。"],
      2: ["Great!", "level-great", `教科は全部、順番どおり伝わったよ。次は ${analysis.startOk ? "" : "I have と"}${analysis.dayOk ? "" : ` on ${dayLabel(analysis.dayId)}`} も付けてみよう。`],
      3: ["Almost!", "level-almost", buildAlmostMessage(analysis)],
      4: ["Nice try!", "level-retry", buildRetryMessage(analysis)]
    };
    const [title, className, message] = titles[analysis.level];
    return h("section", { className: "result-card", "aria-labelledby": "feedbackTitle" }, [
      h("h2", { id: "feedbackTitle", className: `feedback-title ${className}`, text: title }),
      h("p", { text: message }),
      h("h3", { text: "こう聞こえたよ" }),
      h("p", { className: "sentence-pattern", lang: "en", text: analysis.input || "No speech was recognized." }),
      renderResultPeriods(analysis),
      renderAnalysisNotes(analysis),
      analysis.missing.length || analysis.statuses.some((entry) => entry.status !== "conveyed")
        ? renderPartialPractice(analysis)
        : null,
      options.mode === "test" ? renderAutoScore(analysis) : null
    ]);
  }

  function buildAlmostMessage(analysis) {
    if (analysis.missing.length) return `${listSubjectNames(analysis.expected.filter((id) => !analysis.missing.includes(id)))}は、しっかり伝わったよ。${subjectName(analysis.missing[0])}を付け足してみよう。`;
    if (analysis.extra.length) return `${subjectName(analysis.extra[0])}も聞こえたよ。時間割にある教科だけを順番に言ってみよう。`;
    return "教科は全部伝わったよ。時間割の順番でもう一度言ってみよう。";
  }

  function buildRetryMessage(analysis) {
    if (analysis.otherDay) return `${dayLabel(analysis.otherDay.dayId)}の時間割に近く聞こえたよ。質問された曜日をもう一度確かめよう。`;
    if (!analysis.spoken.length) return "聞こえた教科がまだ少なかったよ。お手本を聞いて、もう一度ゆっくり言ってみよう。";
    return "聞こえた教科もあったよ。お手本を聞いて、もう一度ゆっくり言ってみよう。";
  }

  function renderResultPeriods(analysis) {
    const labels = {
      conveyed: ["✓", "伝わった", "status-conveyed"],
      missing: ["＋", "もう一度練習", "status-missing"],
      order: ["↕", "順番を確認", "status-order"]
    };
    return h("div", { className: "result-period-grid" },
      analysis.statuses.map((entry) => {
        const subject = SUBJECTS[entry.id];
        const [mark, label, className] = labels[entry.status] || labels.missing;
        return h("article", { className: "period-card" }, [
          h("span", { className: "period-number", text: `${entry.period}時間目` }),
          h("div", { className: "subject-line" }, [
            h("span", { className: `subject-icon ${subject.category}`, "aria-hidden": "true", text: subject.icon }),
            h("div", {}, [
              h("p", { className: "subject-name", lang: "en", text: subject.display }),
              h("p", { className: "subject-ja", text: subject.ja })
            ])
          ]),
          h("span", { className: `status-chip ${className}`, text: `${mark} ${label}` })
        ]);
      })
    );
  }

  function renderAnalysisNotes(analysis) {
    const notes = [];
    if (!analysis.startOk) notes.push("文の始まりは “I have” を使ってみよう。");
    if (!analysis.dayOk) notes.push(`最後に “on ${dayLabel(analysis.dayId)}” を付けてみよう。`);
    else if (!analysis.onDayOk) notes.push(`曜日は聞こえたよ。より自然に “on ${dayLabel(analysis.dayId)}” と言えるといいね。`);
    if (!analysis.andOk && analysis.contentComplete) notes.push("最後の教科の前に “and” を入れると、もっと自然に聞こえるよ。");
    if (analysis.extra.length) notes.push(`時間割にない教科として ${listSubjectNames(analysis.extra)} が聞こえたよ。`);
    if (analysis.dayId === "thursday" && analysis.missing.includes("integrated")) {
      notes.push("integrated studiesは2時間続いているよ。2回続けて言ってみよう。");
    }
    if (!notes.length) notes.push("伝えたい内容がよく届いているよ。");
    return h("ul", {}, notes.map((note) => h("li", { text: note })));
  }

  function renderPartialPractice(analysis) {
    const targets = analysis.statuses.filter((entry) => entry.status !== "conveyed").map((entry) => entry.id);
    const uniqueTargets = [...new Set(targets.length ? targets : analysis.missing)];
    return h("section", { className: "mini-panel panel" }, [
      h("h3", { text: "もう一度練習する言葉" }),
      uniqueTargets.map((id) => renderWordPractice(id, analysis.dayId)),
      h("div", { className: "inline-actions no-print" }, [
        h("button", { className: "primary", onClick: () => startListening(analysis.dayId, "practice") }, "最後に全文を言う")
      ])
    ]);
  }

  function renderWordPractice(id, dayId) {
    const subject = SUBJECTS[id];
    const schedule = getSchedule(app.settings)[dayId];
    const index = schedule.indexOf(id);
    const prev = index > 0 ? subjectName(schedule[index - 1]) : "";
    const next = index < schedule.length - 1 ? subjectName(schedule[index + 1]) : "";
    const connected = [prev, subject.display, next].filter(Boolean).join(", ");
    return h("div", { className: "chunk-row" }, [
      h("span", { lang: "en", text: subject.display }),
      h("div", { className: "inline-actions" }, [
        h("button", { className: "mini-button", onClick: () => Speech.speak(subject.speak, { lang: "en-US", rate: 0.8, state: "practicingWord" }) }, "発音"),
        h("button", { className: "mini-button", onClick: () => Speech.speak(subject.speak, { lang: "en-US", rate: 0.62, state: "practicingWord" }) }, "ゆっくり"),
        h("button", { className: "mini-button", onClick: () => Speech.speak(connected, { lang: "en-US", rate: 0.72, state: "practicingWord" }) }, "つなげる")
      ])
    ]);
  }

  function renderAutoScore(analysis) {
    return h("section", { className: "panel" }, [
      h("h3", { text: "自動判定" }),
      h("p", { className: "info-note", text: "自動判定は、ブラウザが聞き取った英語をもとにした参考結果です。最終的な評価は、先生が話し方を聞いて確認します。" }),
      h("div", { className: "score-grid" }, [
        scoreBox("内容", analysis.auto.content),
        scoreBox("順序", analysis.auto.order),
        scoreBox("英文の形", analysis.auto.form),
        scoreBox("合計", `${analysis.auto.total}/9`, analysis.auto.label)
      ])
    ]);
  }

  function scoreBox(label, value, sub = "") {
    return h("div", { className: "score-card" }, [
      h("strong", { text: label }),
      h("div", { className: "score-number", text: String(value) }),
      sub ? h("p", { text: sub }) : null
    ]);
  }

  function renderMicCheck() {
    return h("section", { className: "app-shell", "aria-labelledby": "micTitle" }, [
      renderModeTabs("start"),
      h("h1", { id: "micTitle", className: "screen-title", text: "マイク確認" }),
      h("p", { className: "lead", lang: "en", text: "Say “Hello.”" }),
      h("p", { className: "small-ja", text: "短い英語を話して、文字が表示されるか確認します。" }),
      renderSpeakingPanel("monday", "practice")
    ]);
  }

  function renderTestIntro() {
    return h("section", { className: "app-shell", "aria-labelledby": "testIntroTitle" }, [
      renderModeTabs("testIntro"),
      h("h1", { id: "testIntroTitle", className: "screen-title", text: "テスト" }),
      h("p", { className: "lead", text: "ALTが1つずつ質問します。自分で選んだ答えや時間割は、最初は表示しません。必要なときだけヒントを開けます。" }),
      h("section", { className: "panel" }, [
        h("h2", { text: "テストの流れ" }),
        h("ol", {}, [
          h("li", { text: "ALTの質問を聞く" }),
          h("li", { text: "ヒントなしで答える" }),
          h("li", { text: "必要ならヒントを開く" }),
          h("li", { text: "自分の声を録音して聞き返す" })
        ]),
        h("p", { className: "privacy-note", text: "録音は端末内で一時的に聞き返すためだけに使います。保存や送信はしません。" }),
        h("div", { className: "action-row no-print" }, [
          h("button", { className: "primary", onClick: () => startAltTest() }, "テストを始める"),
          h("button", { className: "ghost", onClick: () => navigate("readingPractice") }, "音読練習へ")
        ])
      ])
    ]);
  }

  function startAltTest() {
    const day = DAYS[Math.floor(Math.random() * DAYS.length)].id;
    app.testSession = {
      mode: "alt",
      index: 0,
      dayId: day,
      hints: {},
      rewardGiven: false,
      startedAt: new Date().toISOString()
    };
    app.view = "test";
    render();
    playAltQuestion();
  }

  function field(id, label, type, required) {
    return h("div", { className: "field" }, [
      h("label", { htmlFor: id, text: label }),
      h("input", { id, name: id, type, required })
    ]);
  }

  function buildTestDays() {
    const test = app.settings.test;
    let days = [];
    if (test.dayMode === "single") days = [test.selectedDays[0] || "monday"];
    else if (test.dayMode === "selected") days = test.selectedDays.length ? [...test.selectedDays] : ["monday"];
    else if (test.dayMode === "all") days = DAYS.map((day) => day.id);
    else days = [DAYS[Math.floor(Math.random() * DAYS.length)].id];
    if (test.order === "weekday") {
      const order = DAYS.map((day) => day.id);
      days.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    } else {
      days.sort(() => Math.random() - 0.5);
    }
    return days;
  }

  function startTestSession(formData) {
    const days = buildTestDays();
    app.testSession = {
      studentNumber: String(formData.get("studentNumber") || ""),
      studentName: String(formData.get("studentName") || ""),
      days,
      index: 0,
      attemptsUsed: 0,
      replayUsed: 0,
      prepLeft: app.settings.test.prepSeconds,
      results: [],
      startedAt: new Date().toISOString(),
      canAnswer: false
    };
    app.selectedDay = days[0];
    app.view = "test";
    render();
    playTestQuestion();
  }

  function renderTest() {
    const session = app.testSession;
    if (session?.mode === "alt") return renderAltTest();
    const dayId = session.days[session.index];
    const progress = ((session.index) / session.days.length) * 100;
    return h("section", { className: "app-shell", "aria-labelledby": "testTitle" }, [
      h("div", { className: "screen-head" }, [
        h("div", {}, [
          h("h1", { id: "testTitle", className: "screen-title", text: "テスト中" }),
          h("p", { className: "small-ja", text: `${session.index + 1} / ${session.days.length} 問目` })
        ]),
        h("div", { className: "countdown", "aria-label": "準備時間", text: String(session.prepLeft) })
      ]),
      h("div", { className: "progress-line", "aria-hidden": "true" }, [
        h("div", { className: "progress-fill", style: `width:${progress}%` })
      ]),
      h("div", { className: "question-card panel" }, [
        h("p", { className: "small-ja", text: `${dayLabel(dayId)} / ${DAYS.find((day) => day.id === dayId).ja}` }),
        h("p", { className: "question-text", lang: "en", text: questionFor(dayId) }),
        h("div", { className: "action-row no-print" }, [
          h("button", {
            className: "ghost",
            disabled: !app.settings.test.replayAllowed || session.replayUsed >= 1 || app.appState === "listening",
            onClick: () => { session.replayUsed += 1; playTestQuestion(false); }
          }, "質問をもう一度聞く"),
          h("button", {
            className: "mic-button",
            disabled: !session.canAnswer || app.appState === "speakingQuestion",
            onClick: () => startListening(dayId, "test")
          }, app.appState === "listening" ? ["聞いています……", renderWave()] : "マイクで答える"),
          h("button", { className: "ghost", disabled: app.appState !== "listening", onClick: finishListening }, "話し終わる")
        ])
      ]),
      h("section", { className: "panel" }, [
        h("h2", { text: "空欄の時間割カード" }),
        h("div", { className: "timetable-grid" },
          getSchedule(app.settings)[dayId].map((_, index) => h("div", { className: "period-card blank-card" }, [
            h("span", { className: "period-number", text: `${index + 1}時間目` }),
            h("span", { className: "blank-line", "aria-hidden": "true" })
          ]))
        )
      ]),
      renderSpeakingPanel(dayId, "test"),
      app.result ? renderFeedback(app.result, { mode: "test" }) : null
    ]);
  }

  function renderAltTest() {
    const session = app.testSession || { index: 0, dayId: "monday", hints: {} };
    const block = ALT_TEST_BLOCKS[session.index] || ALT_TEST_BLOCKS[0];
    const isLast = session.index >= ALT_TEST_BLOCKS.length - 1;
    const question = block.id === "timetable" ? questionFor(session.dayId) : block.question;
    const progress = ((session.index + 1) / ALT_TEST_BLOCKS.length) * 100;
    return h("section", { className: "app-shell", "aria-labelledby": "altTestTitle" }, [
      renderModeTabs("testIntro"),
      h("div", { className: "screen-head" }, [
        h("div", {}, [
          h("h1", { id: "altTestTitle", className: "screen-title", text: "ALT テスト" }),
          h("p", { className: "small-ja", text: `${session.index + 1} / ${ALT_TEST_BLOCKS.length} ブロック` })
        ])
      ]),
      h("div", { className: "progress-line", "aria-hidden": "true" }, [
        h("div", { className: "progress-fill", style: `width:${progress}%` })
      ]),
      h("section", { className: "question-card panel" }, [
        h("p", { className: "small-ja", text: `ALT asks: ${block.title}` }),
        h("p", { className: "question-text", lang: "en", text: question }),
        block.id === "timetable" ? h("p", { className: "small-ja", text: `${dayLabel(session.dayId)} / ${DAYS.find((day) => day.id === session.dayId).ja}` }) : null,
        h("div", { className: "action-row no-print" }, [
          h("button", { className: "secondary", onClick: () => Speech.speak(question, { lang: "en-US", rate: 0.82 }) }, "ALTの質問を聞く"),
          h("button", {
            className: "ghost",
            onClick: () => {
              session.hints[block.id] = !session.hints[block.id];
              render();
            }
          }, session.hints[block.id] ? "ヒントを閉じる" : "ヒント"),
          h("button", { className: isLast ? "success-soft" : "primary", onClick: () => isLast ? completeAltTest() : nextAltBlock() }, isLast ? "テスト完了" : "次の質問")
        ])
      ]),
      session.hints[block.id] ? renderAltHint(block, session.dayId) : null,
      h("section", { className: "panel" }, [
        h("h2", { text: "自分の答えを録音する" }),
        h("p", { className: "small-ja", text: "答えは画面に出ません。自分の声を聞き返して、先生やALTに届く話し方か確認します。" }),
        renderRecorderPanel(`alt-${block.id}`, "録音して聞く")
      ])
    ]);
  }

  function renderAltHint(block, dayId) {
    if (block.id === "timetable") {
      return h("section", { className: "panel" }, [
        h("h2", { text: "ヒント" }),
        h("p", { className: "sentence-pattern", lang: "en", text: block.hint }),
        h("div", { className: "timetable-grid" },
          getSchedule(app.settings)[dayId].map((id, index) => renderSubjectCard(id, index + 1, false))
        )
      ]);
    }
    return h("section", { className: "panel" }, [
      h("h2", { text: "ヒント" }),
      h("p", { className: "sentence-pattern", lang: "en", text: block.hint })
    ]);
  }

  function nextAltBlock() {
    app.testSession.index += 1;
    render();
    playAltQuestion();
  }

  function completeAltTest() {
    if (!app.testSession.rewardGiven) {
      app.gachaTickets += 1;
      app.testSession.rewardGiven = true;
    }
    app.testCompleted = true;
    app.view = "readingPractice";
    render();
  }

  function playAltQuestion() {
    const session = app.testSession;
    const block = ALT_TEST_BLOCKS[session.index] || ALT_TEST_BLOCKS[0];
    const question = block.id === "timetable" ? questionFor(session.dayId) : block.question;
    Speech.speak(question, { lang: "en-US", rate: 0.82 });
  }

  function playTestQuestion(resetPrep = true) {
    const session = app.testSession;
    const dayId = session.days[session.index];
    session.canAnswer = false;
    if (resetPrep) session.prepLeft = app.settings.test.prepSeconds;
    render();
    Speech.speak(questionFor(dayId), { lang: "en-US", rate: 0.85 })
      .then(() => startPrepCountdown());
  }

  function startPrepCountdown() {
    const session = app.testSession;
    setAppState("preparing");
    render();
    if (session.prepLeft <= 0) {
      session.canAnswer = true;
      setAppState("idle");
      render();
      return;
    }
    const timer = setInterval(() => {
      session.prepLeft -= 1;
      if (session.prepLeft <= 0) {
        clearInterval(timer);
        session.canAnswer = true;
        setAppState("idle");
      }
      render();
    }, 1000);
    app.timers.push(timer);
  }

  function recordTestResult(analysis) {
    const session = app.testSession;
    session.attemptsUsed += 1;
    session.results.push({
      dayId: analysis.dayId,
      analysis,
      attempt: session.attemptsUsed,
      teacher: { content: analysis.auto.content, order: analysis.auto.order, form: analysis.auto.form, delivery: 3 }
    });
    const shouldRetry = session.attemptsUsed < app.settings.test.attempts && analysis.level > 2;
    if (shouldRetry) {
      app.result = analysis;
      render();
      speakShortFeedback(analysis);
      return;
    }
    session.attemptsUsed = 0;
    session.index += 1;
    if (session.index >= session.days.length) {
      finishTest();
    } else if (app.settings.test.resultTiming === "perQuestion") {
      app.result = analysis;
      render();
      speakShortFeedback(analysis);
      setTimeout(() => nextTestQuestion(), 1200);
    } else {
      nextTestQuestion();
    }
  }

  function nextTestQuestion() {
    const session = app.testSession;
    session.replayUsed = 0;
    session.prepLeft = app.settings.test.prepSeconds;
    session.canAnswer = false;
    app.selectedDay = session.days[session.index];
    app.transcript = "";
    app.interim = "";
    app.result = null;
    app.view = "test";
    render();
    playTestQuestion();
  }

  function finishTest() {
    setAppState("completed");
    app.view = "testResults";
    if (app.settings.test.saveResults) saveResultToLocalStorage(app.testSession);
    render();
  }

  function saveResultToLocalStorage(session) {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.results) || "[]");
    saved.push({
      savedAt: new Date().toISOString(),
      studentNumber: session.studentNumber,
      studentName: session.studentName,
      results: session.results.map((item) => ({
        dayId: item.dayId,
        transcript: item.analysis.input,
        auto: item.analysis.auto,
        teacher: item.teacher
      }))
    });
    localStorage.setItem(STORAGE_KEYS.results, JSON.stringify(saved));
  }

  function renderTestResults() {
    const session = app.testSession;
    return h("section", { className: "app-shell", "aria-labelledby": "resultsTitle" }, [
      h("h1", { id: "resultsTitle", className: "screen-title", text: "結果" }),
      h("p", { className: "info-note", text: "自動判定は、ブラウザが聞き取った英語をもとにした参考結果です。最終的な評価は、先生が話し方を聞いて確認します。" }),
      h("div", { className: "panel" }, [
        h("p", { text: `出席番号：${session.studentNumber || "なし"}` }),
        h("p", { text: `名前：${session.studentName || "なし"}` }),
        h("p", { text: `実施日時：${new Date(session.startedAt).toLocaleString("ja-JP")}` })
      ]),
      session.results.map((result, index) => renderTeacherResult(result, index)),
      h("div", { className: "action-row no-print" }, [
        h("button", { className: "secondary", onClick: () => window.print() }, "結果を印刷"),
        h("button", { className: "ghost", onClick: copyResultsText }, "結果をテキストでコピー"),
        h("button", { className: "ghost", onClick: downloadCsv }, "CSVで保存"),
        h("button", { className: "success-soft", onClick: () => navigate("practice") }, "もう一度練習する"),
        h("button", { className: "primary", onClick: () => navigate("testIntro") }, "次の児童へ")
      ])
    ]);
  }

  function renderTeacherResult(result, index) {
    const analysis = result.analysis;
    const teacherTotal = result.teacher.content + result.teacher.order + result.teacher.form + result.teacher.delivery;
    return h("article", { className: "result-card" }, [
      h("h2", { text: `${index + 1}. ${dayLabel(result.dayId)}` }),
      h("p", { lang: "en", text: `認識英文：${analysis.input || "No speech was recognized."}` }),
      h("p", { lang: "en", text: `模範回答：${makeAnswer(result.dayId, app.settings)}` }),
      renderFeedback(analysis, { mode: "test" }),
      h("section", { className: "panel" }, [
        h("h3", { text: "先生の確認" }),
        h("div", { className: "score-grid" }, [
          teacherSelect(result, "content", "内容"),
          teacherSelect(result, "order", "順序"),
          teacherSelect(result, "form", "英文の形"),
          teacherSelect(result, "delivery", "聞き手を意識した話し方")
        ]),
        h("h3", { text: "最終結果" }),
        h("p", { className: "score-number", text: `${teacherTotal}/12` }),
        h("p", { text: nextPracticeText(analysis) })
      ])
    ]);
  }

  function teacherSelect(result, key, label) {
    return h("div", { className: "field" }, [
      h("label", { text: label }),
      h("select", {
        value: result.teacher[key],
        onChange: (event) => {
          result.teacher[key] = Number(event.currentTarget.value);
          render();
        }
      }, [3, 2, 1].map((value) => h("option", { value, text: String(value), selected: result.teacher[key] === value })))
    ]);
  }

  function nextPracticeText(analysis) {
    if (analysis.missing.length) return `次は ${subjectName(analysis.missing[0])} を入れて全文を練習しよう。`;
    if (!analysis.orderCorrect) return "次は時間割の順番で全文を練習しよう。";
    if (!analysis.startOk || !analysis.dayOk) return "次は “I have” と “on 曜日” を付けて練習しよう。";
    return "次も落ち着いて、聞き手に届く声で話そう。";
  }

  function resultText() {
    const session = app.testSession;
    return session.results.map((result) => {
      const a = result.analysis;
      return [
        `実施日時: ${new Date(session.startedAt).toLocaleString("ja-JP")}`,
        `出席番号: ${session.studentNumber || ""}`,
        `名前: ${session.studentName || ""}`,
        `曜日: ${dayLabel(result.dayId)}`,
        `認識英文: ${a.input}`,
        `模範回答: ${makeAnswer(result.dayId, app.settings)}`,
        `自動判定: 内容${a.auto.content} 順序${a.auto.order} 英文の形${a.auto.form} 合計${a.auto.total}/9 ${a.auto.label}`,
        `先生評価: 内容${result.teacher.content} 順序${result.teacher.order} 英文の形${result.teacher.form} 話し方${result.teacher.delivery}`,
        `次に練習: ${nextPracticeText(a)}`
      ].join("\n");
    }).join("\n\n");
  }

  function copyResultsText() {
    navigator.clipboard.writeText(resultText()).then(() => announce("結果をコピーしました。"));
  }

  function csvEscape(value) {
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
  }

  function downloadCsv() {
    const session = app.testSession;
    const header = ["実施日時", "出席番号", "名前", "曜日", "認識英文", "内容評価", "順序評価", "英文の形評価", "教師評価", "最終評価", "挑戦回数"];
    const rows = session.results.map((result) => {
      const teacher = `${result.teacher.content}-${result.teacher.order}-${result.teacher.form}-${result.teacher.delivery}`;
      const final = result.teacher.content + result.teacher.order + result.teacher.form + result.teacher.delivery;
      return [
        new Date(session.startedAt).toLocaleString("ja-JP"),
        session.studentNumber,
        session.studentName,
        dayLabel(result.dayId),
        result.analysis.input,
        result.analysis.auto.content,
        result.analysis.auto.order,
        result.analysis.auto.form,
        teacher,
        final,
        result.attempt
      ].map(csvEscape).join(",");
    });
    const csv = [header.map(csvEscape).join(","), ...rows].join("\n");
    const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = h("a", { href: url, download: "timetable-speaking-results.csv" });
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function renderSettings() {
    const s = clone(app.settings);
    return h("section", { className: "app-shell", "aria-labelledby": "settingsTitle" }, [
      renderModeTabs("settings"),
      h("h1", { id: "settingsTitle", className: "screen-title", text: "先生用設定" }),
      h("form", { onSubmit: (event) => { event.preventDefault(); saveSettingsFromForm(event.currentTarget); } }, [
        h("section", { className: "panel" }, [
          h("h2", { text: "時間割設定" }),
          h("div", { className: "settings-grid" }, [
            selectField("tuesdayP5", "Tuesday Period 5", s.schedule.tuesdayP5, [["social", "social studies"], ["science", "science"]]),
            selectField("tuesdayP6", "Tuesday Period 6", s.schedule.tuesdayP6, [["pe", "P.E."], ["arts", "arts and crafts"]]),
            selectField("wednesdayP1", "Wednesday Period 1", s.schedule.wednesdayP1, [["japanese", "Japanese"], ["math", "math"]]),
            selectField("wednesdayP3", "Wednesday Period 3", s.schedule.wednesdayP3, [["homeEc", "home economics"], ["music", "music"]]),
            selectField("wednesdayP6", "Wednesday Period 6", s.schedule.wednesdayP6, [["club", "club activities"], ["committee", "committee activities"], ["homeroom", "homeroom"]])
          ])
        ]),
        h("section", { className: "panel" }, [
          h("h2", { text: "テスト設定" }),
          h("div", { className: "settings-grid" }, [
            selectField("dayMode", "出題曜日", s.test.dayMode, [["randomOne", "ランダムに1曜日"], ["single", "指定した1曜日"], ["selected", "選択した複数曜日"], ["all", "月曜日から金曜日まで"]]),
            selectField("selectedDay", "指定する曜日", s.test.selectedDays[0] || "monday", DAYS.map((day) => [day.id, day.label])),
            selectField("order", "出題順", s.test.order, [["random", "ランダム"], ["weekday", "曜日順"]]),
            selectField("prepSeconds", "準備時間", String(s.test.prepSeconds), [["0", "0秒"], ["5", "5秒"], ["10", "10秒"]]),
            selectField("attempts", "挑戦回数", String(s.test.attempts), [["1", "1回"], ["2", "2回"]]),
            selectField("resultTiming", "結果表示", s.test.resultTiming, [["end", "すべて終了後"], ["perQuestion", "問題ごと"]])
          ]),
          h("div", { className: "settings-grid" }, [
            checkboxField("replayAllowed", "質問の再再生を1回まで許可", s.test.replayAllowed),
            checkboxField("useStudentNumber", "出席番号入力を使う", s.test.useStudentNumber),
            checkboxField("useName", "名前入力を使う", s.test.useName),
            checkboxField("saveResults", "結果を端末に保存する", s.test.saveResults),
            checkboxField("teacherReview", "教師による手動評価を使う", s.test.teacherReview)
          ]),
          h("h3", { text: "選択した複数曜日" }),
          h("div", { className: "settings-grid" }, [
            ...DAYS.map((day) => checkboxField("selectedDays", `${day.label} / ${day.ja}`, s.test.selectedDays.includes(day.id), day.id))
          ])
        ]),
        h("div", { className: "action-row no-print" }, [
          h("button", { className: "primary", type: "submit" }, "設定を保存"),
          h("button", { className: "danger-soft", type: "button", onClick: () => { saveSettings(DEFAULT_SETTINGS); render(); } }, "初期設定に戻す"),
          h("button", { className: "ghost", type: "button", onClick: () => navigate("start") }, "ホームへ")
        ])
      ])
    ]);
  }

  function selectField(name, label, value, options) {
    return h("div", { className: "field" }, [
      h("label", { htmlFor: name, text: label }),
      h("select", { id: name, name },
        options.map(([optionValue, text]) => h("option", { value: optionValue, selected: String(optionValue) === String(value), text }))
      )
    ]);
  }

  function checkboxField(name, label, checked, value = "on") {
    return h("label", { className: "checkbox-field" }, [
      h("input", { type: "checkbox", name, value, checked }),
      h("span", { text: label })
    ]);
  }

  function saveSettingsFromForm(form) {
    const formData = new FormData(form);
    const next = clone(app.settings);
    ["tuesdayP5", "tuesdayP6", "wednesdayP1", "wednesdayP3", "wednesdayP6"].forEach((key) => {
      next.schedule[key] = String(formData.get(key));
    });
    next.test.dayMode = String(formData.get("dayMode"));
    const selectedDays = formData.getAll("selectedDays").map(String);
    next.test.selectedDays = selectedDays.length ? selectedDays : [String(formData.get("selectedDay") || "monday")];
    next.test.order = String(formData.get("order"));
    next.test.prepSeconds = Number(formData.get("prepSeconds"));
    next.test.attempts = Number(formData.get("attempts"));
    next.test.resultTiming = String(formData.get("resultTiming"));
    next.test.replayAllowed = formData.has("replayAllowed");
    next.test.useStudentNumber = formData.has("useStudentNumber");
    next.test.useName = formData.has("useName");
    next.test.saveResults = formData.has("saveResults");
    next.test.teacherReview = formData.has("teacherReview");
    saveSettings(next);
    announce("設定を保存しました。");
    render();
  }

  window.addEventListener("beforeunload", (event) => {
    if (app.view === "test" && app.testSession) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  render();
})();
