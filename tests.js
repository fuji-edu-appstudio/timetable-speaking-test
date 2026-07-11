(function () {
  "use strict";

  const Data = window.TimetableData;
  const Logic = window.TimetableLogic;
  const summary = document.getElementById("summary");
  const results = document.getElementById("results");

  function settingsWith(overrides) {
    const settings = Data.mergeSettings(null);
    Object.assign(settings.schedule, overrides || {});
    return settings;
  }

  function analyze(text, dayId, settings) {
    return Logic.analyzeUtterance(text, dayId, settings || Data.DEFAULT_SETTINGS);
  }

  function names(ids) {
    return ids.map(Data.subjectName).join(", ");
  }

  const defaultSettings = Data.mergeSettings(null);
  const tuesdayAlt = settingsWith({ tuesdayP5: "science", tuesdayP6: "arts" });
  const wednesdayAlt = settingsWith({ wednesdayP1: "math", wednesdayP3: "music", wednesdayP6: "committee" });

  const tests = [
    {
      name: "Monday完全正解",
      run: () => {
        const a = analyze("I have math, P.E., Japanese, social studies, and homeroom on Monday.", "monday");
        assert(a.spoken.length === 5, "教科5つ一致");
        assert(a.orderCorrect, "順序一致");
        assert(a.startOk, "I haveあり");
        assert(a.dayOk, "Mondayあり");
        assert(a.level === 1, "パーフェクト");
      }
    },
    {
      name: "Monday句読点なし",
      run: () => assert(analyze("i have math pe japanese social studies and homeroom on monday", "monday").level === 1, "パーフェクト相当")
    },
    {
      name: "Monday別名",
      run: () => assert(analyze("I have mathematics, physical education, Japanese language, social study, and class activities on Monday.", "monday").spoken.length === 5, "教科5つ一致")
    },
    {
      name: "Monday曜日なし",
      run: () => {
        const a = analyze("I have math, P.E., Japanese, social studies, and homeroom.", "monday");
        assert(a.contentComplete && a.orderCorrect, "教科一致・順序一致");
        assert(!a.dayOk, "曜日不足");
      }
    },
    {
      name: "Monday I haveなし",
      run: () => {
        const a = analyze("Math, P.E., Japanese, social studies, and homeroom on Monday.", "monday");
        assert(a.contentComplete && a.orderCorrect, "教科一致・順序一致");
        assert(!a.startOk, "I have不足");
      }
    },
    {
      name: "Monday最後の教科不足",
      run: () => {
        const a = analyze("I have math, P.E., Japanese, and social studies on Monday.", "monday");
        assert(a.missing.includes("homeroom"), "homeroom不足");
        assert(a.statuses[4].status === "missing", "5時間目不足");
      }
    },
    {
      name: "Monday順番違い",
      run: () => {
        const a = analyze("I have P.E., math, Japanese, social studies, and homeroom on Monday.", "monday");
        assert(a.contentComplete, "教科はすべて存在");
        assert(!a.orderCorrect && a.oneSwap, "1時間目と2時間目の順序違い");
      }
    },
    {
      name: "Monday余分な教科",
      run: () => assert(analyze("I have math, P.E., Japanese, science, social studies, and homeroom on Monday.", "monday").extra.includes("science"), "scienceが余分")
    },
    {
      name: "Tuesday完全正解",
      run: () => assert(analyze("I have math, science, English, moral education, social studies, and P.E. on Tuesday.", "tuesday").level === 1, "パーフェクト")
    },
    {
      name: "Tuesday別設定",
      run: () => assert(analyze("I have math, science, English, moral education, science, and arts and crafts on Tuesday.", "tuesday", tuesdayAlt).level === 1, "教師設定が該当内容ならパーフェクト")
    },
    {
      name: "Wednesday完全正解",
      run: () => assert(analyze("I have Japanese, social studies, home economics, P.E., science, and club activities on Wednesday.", "wednesday").level === 1, "パーフェクト")
    },
    {
      name: "Wednesday別設定",
      run: () => assert(analyze("I have math, social studies, music, P.E., science, and committee activities on Wednesday.", "wednesday", wednesdayAlt).level === 1, "教師設定が該当内容ならパーフェクト")
    },
    {
      name: "Thursday完全正解",
      run: () => assert(analyze("I have math, integrated studies, integrated studies, Japanese, and arts and crafts on Thursday.", "thursday").level === 1, "パーフェクト")
    },
    {
      name: "Thursday重複不足",
      run: () => {
        const a = analyze("I have math, integrated studies, Japanese, and arts and crafts on Thursday.", "thursday");
        assert(a.missing.includes("integrated"), "integrated studiesが1回不足");
        assert(a.statuses[2].status === "missing", "3時間目不足");
      }
    },
    {
      name: "Thursday順番違い",
      run: () => assert(!analyze("I have math, Japanese, integrated studies, integrated studies, and arts and crafts on Thursday.", "thursday").orderCorrect, "順序違い")
    },
    {
      name: "Friday完全正解",
      run: () => assert(analyze("I have math, Japanese, English, calligraphy, music, and home economics on Friday.", "friday").level === 1, "パーフェクト")
    },
    {
      name: "Friday別名",
      run: () => {
        const a = analyze("I have maths, Japanese language, foreign language, Japanese calligraphy, music, and home ec on Friday.", "friday");
        assert(a.spoken.length === 6, `教科6つ一致: ${names(a.spoken)}`);
      }
    },
    {
      name: "別曜日の回答",
      run: () => assert(Boolean(analyze("I have math, Japanese, English, calligraphy, music, and home economics on Friday.", "monday").otherDay), "別の曜日の時間割である可能性を表示")
    },
    {
      name: "空の回答",
      run: () => {
        const a = analyze("", "monday");
        assert(a.level === 4 && a.spoken.length === 0, "エラーにならず再挑戦を案内");
      }
    },
    {
      name: "認識不能文字列",
      run: () => {
        const a = analyze("banana window cloud quietly", "monday");
        assert(a.level === 4 && a.spoken.length === 0, "認識できた教科なしとして処理");
      }
    }
  ];

  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  function renderResult(name, passed, message) {
    const item = document.createElement("article");
    item.className = `test-item ${passed ? "pass" : "fail"}`;
    const heading = document.createElement("h2");
    heading.textContent = `${passed ? "PASS" : "FAIL"}: ${name}`;
    item.appendChild(heading);
    if (message) {
      const pre = document.createElement("pre");
      pre.textContent = message;
      item.appendChild(pre);
    }
    results.appendChild(item);
  }

  let pass = 0;
  tests.forEach((test) => {
    try {
      test.run(defaultSettings);
      pass += 1;
      renderResult(test.name, true, "");
    } catch (error) {
      renderResult(test.name, false, error.message);
    }
  });

  summary.textContent = `${pass} / ${tests.length} 件 PASS`;
})();
