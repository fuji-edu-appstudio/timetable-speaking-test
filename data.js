(function () {
  "use strict";

  const SUBJECTS = {
    math: {
      id: "math",
      ja: "算数",
      display: "math",
      speak: "math",
      aliases: ["math", "maths", "mathematics"],
      icon: "M",
      help: "マス。口を横に少し開いて短く言うよ。",
      category: "logic"
    },
    pe: {
      id: "pe",
      ja: "体育",
      display: "P.E.",
      speak: "P E",
      aliases: ["P.E.", "PE", "P E", "physical education", "gym"],
      icon: "PE",
      help: "ピー イー。2つの文字をはっきり言うよ。",
      category: "active"
    },
    japanese: {
      id: "japanese",
      ja: "国語",
      display: "Japanese",
      speak: "Japanese",
      aliases: ["Japanese", "Japanese language"],
      icon: "J",
      help: "ジャパニーズ。最後の z の音まで言ってみよう。",
      category: "language"
    },
    social: {
      id: "social",
      ja: "社会",
      display: "social studies",
      speak: "social studies",
      aliases: ["social studies", "social study", "social"],
      icon: "SS",
      help: "ソーシャル スタディーズ。2語で言うよ。",
      category: "world"
    },
    science: {
      id: "science",
      ja: "理科",
      display: "science",
      speak: "science",
      aliases: ["science"],
      icon: "S",
      help: "サイエンス。最初は s の音だよ。",
      category: "logic"
    },
    english: {
      id: "english",
      ja: "英語",
      display: "English",
      speak: "English",
      aliases: ["English", "foreign language"],
      icon: "E",
      help: "イングリッシュ。g と l を続けて言うよ。",
      category: "language"
    },
    moral: {
      id: "moral",
      ja: "道徳",
      display: "moral education",
      speak: "moral education",
      aliases: ["moral education", "moral studies", "morals"],
      icon: "ME",
      help: "モラル エデュケーション。ゆっくり区切ると伝わりやすいよ。",
      category: "life"
    },
    integrated: {
      id: "integrated",
      ja: "総合",
      display: "integrated studies",
      speak: "integrated studies",
      aliases: ["integrated studies", "integrated study", "integrated learning"],
      icon: "IS",
      help: "インテグレイテッド スタディーズ。木曜日は2回続けて言うよ。",
      category: "life"
    },
    arts: {
      id: "arts",
      ja: "図工",
      display: "arts and crafts",
      speak: "arts and crafts",
      aliases: ["arts and crafts", "art and crafts", "arts and craft", "art", "arts", "crafts"],
      icon: "AC",
      help: "アーツ アンド クラフツ。and を小さくつなげると自然だよ。",
      category: "creative"
    },
    homeEc: {
      id: "homeEc",
      ja: "家庭科",
      display: "home economics",
      speak: "home economics",
      aliases: ["home economics", "home economic", "home ec", "home economics class"],
      icon: "HE",
      help: "ホーム エコノミクス。home ec でも伝わるよ。",
      category: "life"
    },
    music: {
      id: "music",
      ja: "音楽",
      display: "music",
      speak: "music",
      aliases: ["music"],
      icon: "MU",
      help: "ミュージック。最初をやわらかく言うよ。",
      category: "creative"
    },
    calligraphy: {
      id: "calligraphy",
      ja: "書写",
      display: "calligraphy",
      speak: "calligraphy",
      aliases: ["calligraphy", "Japanese calligraphy", "handwriting"],
      icon: "CA",
      help: "カリグラフィー。長いのでゆっくり言ってみよう。",
      category: "creative"
    },
    homeroom: {
      id: "homeroom",
      ja: "学活",
      display: "homeroom",
      speak: "homeroom",
      aliases: ["homeroom", "home room", "class activities", "class activity", "class meeting"],
      icon: "HR",
      help: "ホームルーム。home と room をつなげて言っても大丈夫。",
      category: "life"
    },
    club: {
      id: "club",
      ja: "クラブ",
      display: "club activities",
      speak: "club activities",
      aliases: ["club activities", "club activity", "club"],
      icon: "CL",
      help: "クラブ アクティビティーズ。club だけでも許容するよ。",
      category: "active"
    },
    committee: {
      id: "committee",
      ja: "委員会",
      display: "committee activities",
      speak: "committee activities",
      aliases: ["committee activities", "committee activity", "committee"],
      icon: "CO",
      help: "コミッティー アクティビティーズ。最初をゆっくり言うよ。",
      category: "life"
    }
  };

  const DAYS = [
    { id: "monday", label: "Monday", ja: "月曜日", periods: 5 },
    { id: "tuesday", label: "Tuesday", ja: "火曜日", periods: 6 },
    { id: "wednesday", label: "Wednesday", ja: "水曜日", periods: 6 },
    { id: "thursday", label: "Thursday", ja: "木曜日", periods: 5 },
    { id: "friday", label: "Friday", ja: "金曜日", periods: 6 }
  ];

  const BASE_SCHEDULE = {
    monday: ["math", "pe", "japanese", "social", "homeroom"],
    tuesday: ["math", "science", "english", "moral", "social", "pe"],
    wednesday: ["japanese", "social", "homeEc", "pe", "science", "club"],
    thursday: ["math", "integrated", "integrated", "japanese", "arts"],
    friday: ["math", "japanese", "english", "calligraphy", "music", "homeEc"]
  };

  const DEFAULT_SETTINGS = {
    version: 1,
    schedule: {
      tuesdayP5: "social",
      tuesdayP6: "pe",
      wednesdayP1: "japanese",
      wednesdayP3: "homeEc",
      wednesdayP6: "club"
    },
    test: {
      dayMode: "randomOne",
      selectedDays: ["monday"],
      order: "random",
      prepSeconds: 5,
      attempts: 1,
      replayAllowed: true,
      resultTiming: "end",
      useStudentNumber: true,
      useName: false,
      saveResults: false,
      teacherReview: true
    }
  };

  const STORAGE_KEYS = {
    settings: "matsu5TimetableSettings.v1",
    results: "matsu5TimetableResults.v1"
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function mergeSettings(saved) {
    const settings = clone(DEFAULT_SETTINGS);
    if (!saved || typeof saved !== "object") return settings;
    if (saved.schedule) Object.assign(settings.schedule, saved.schedule);
    if (saved.test) Object.assign(settings.test, saved.test);
    settings.version = DEFAULT_SETTINGS.version;
    return settings;
  }

  function getSchedule(settings) {
    const active = mergeSettings(settings);
    const schedule = clone(BASE_SCHEDULE);
    schedule.tuesday[4] = active.schedule.tuesdayP5;
    schedule.tuesday[5] = active.schedule.tuesdayP6;
    schedule.wednesday[0] = active.schedule.wednesdayP1;
    schedule.wednesday[2] = active.schedule.wednesdayP3;
    schedule.wednesday[5] = active.schedule.wednesdayP6;
    return schedule;
  }

  function dayLabel(dayId) {
    return (DAYS.find((day) => day.id === dayId) || DAYS[0]).label;
  }

  function subjectName(id) {
    return SUBJECTS[id] ? SUBJECTS[id].display : id;
  }

  function makeAnswer(dayId, settings) {
    const schedule = getSchedule(settings)[dayId] || [];
    const names = schedule.map(subjectName);
    const list = names.length > 1
      ? `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`
      : names[0] || "";
    return `I have ${list} on ${dayLabel(dayId)}.`;
  }

  window.TimetableData = {
    SUBJECTS,
    DAYS,
    BASE_SCHEDULE,
    DEFAULT_SETTINGS,
    STORAGE_KEYS,
    clone,
    mergeSettings,
    getSchedule,
    dayLabel,
    subjectName,
    makeAnswer
  };
})();
