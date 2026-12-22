// ============================================================================
// YZU Smart Course v5.0 — js/data.js
// 全校六大學院、21 組各系所快速登入帳號、歷年修業規定與動態雙語課綱生成器
// 全檔案嚴格零 Emoji 符號
// ============================================================================

window.YZU_V5 = window.YZU_V5 || {};

window.YZU_V5.DATA = (() => {
  const ADMISSION_YEARS = [];
  for (let y = 115; y >= 90; y--) ADMISSION_YEARS.push(y);

  const TERMS = [
    { id: "1151", label: "1151 (2026F) 第1學期", shortLabel: "1151 (2026F)", status: "當期開放選課", isPreSchedule: false },
    { id: "1152", label: "1152 (2027S) 第2學期（預排）", shortLabel: "1152 (2027S)", status: "下學期預排（教室待公告）", isPreSchedule: true }
  ];

  const COLLEGES = [
    {
      id: "cecs", code: "800", name: "電機通訊學院 (800)", shortName: "電通學院",
      note: "107學年度起將原電機(301)、通訊(307)、光電(308)整併為電機工程學系甲(311)/乙(312)/丙(313)組",
      departments: [
        {
          id: "ee-b", deptCode: "312", legacyCode: "307", name: "電機系乙組 (312)", fullName: "電機工程學系（乙組）",
          foundedYear: 90, hasTracks: true,
          ownRequiredNames: [
            "微積分（一）", "微積分（二）", "線性代數", "普通物理", "計算機概論",
            "邏輯電路設計", "程式語言實驗（一）", "程式語言實驗（二）",
            "電子學（一）", "工程數學（一）", "電子電路實驗（一）", "電路學", "訊號與系統", "畢業專題"
          ],
          history: [
            { from: 90, to: 106, name: "(106學年以前) 通訊工程學系學士班 (307)", note: "107學年度前為獨立通訊工程學系（代碼307）" },
            { from: 107, to: 115, name: "電機工程學系乙組 (312)", note: "併入大電機系，主修電信工程、智慧資訊與高頻技術三大特色學程" }
          ]
        },
        {
          id: "ee-a", deptCode: "311", legacyCode: "301", name: "電機系甲組 (311)", fullName: "電機工程學系（甲組）", foundedYear: 90,
          ownRequiredNames: ["微積分（一）", "微積分（二）", "線性代數", "普通物理", "電子學（一）", "電路學"],
          history: [
            { from: 90, to: 106, name: "(106學年以前) 電機工程學系學士班 (301)", note: "原電機工程學系" },
            { from: 107, to: 115, name: "電機工程學系甲組 (311)", note: "控制工程、數位科技與 IC 設計" }
          ]
        },
        {
          id: "ee-c", deptCode: "313", legacyCode: "308", name: "電機系丙組 (313)", fullName: "電機工程學系（丙組）", foundedYear: 90,
          ownRequiredNames: ["微積分（一）", "微積分（二）", "普通物理", "電子學（一）", "電路學"],
          history: [
            { from: 90, to: 106, name: "(106學年以前) 光電工程學系學士班 (308)", note: "原光電工程學系" },
            { from: 107, to: 115, name: "電機工程學系丙組 (313)", note: "半導體、綠能與光機電系統" }
          ]
        },
        {
          id: "ee-ebba", deptCode: "310", name: "電通學院英語學士班 (310)", fullName: "電機通訊學院英語學士班", foundedYear: 107,
          ownRequiredNames: ["微積分（一）", "線性代數", "普通物理"],
          history: [{ from: 107, to: 115, name: "電機通訊學院英語學士班 (310)", note: "全英語 EMI 授課" }]
        }
      ]
    },
    {
      id: "ci", code: "700", name: "資訊學院 (700)", shortName: "資訊學院",
      departments: [
        { id: "cse", deptCode: "304", name: "資訊工程學系 (304)", fullName: "資訊工程學系", foundedYear: 90, ownRequiredNames: ["微積分（一）", "資料結構", "作業系統", "線性代數"], history: [{ from: 90, to: 115, name: "資訊工程學系學士班 (304)", note: "大學部學士班" }] },
        { id: "im", deptCode: "701", name: "資訊管理學系 (701)", fullName: "資訊管理學系", foundedYear: 90, ownRequiredNames: ["微積分（一）", "管理學", "資料庫管理"], history: [{ from: 90, to: 115, name: "資訊管理學系學士班 (701)", note: "大學部學士班" }] },
        { id: "ic", deptCode: "702", name: "資訊傳播學系 (702)", fullName: "資訊傳播學系", foundedYear: 90, ownRequiredNames: ["傳播理論", "數位媒體設計"], history: [{ from: 90, to: 115, name: "資訊傳播學系學士班 (702)", note: "科技與設計組" }] },
        { id: "ci-ebba", deptCode: "703", name: "資訊學院英語學士班 (703)", fullName: "資訊學院英語學士班", foundedYear: 109, ownRequiredNames: ["微積分（一）", "資料結構"], history: [{ from: 109, to: 115, name: "資訊學院英語學士班 (703)", note: "全英語 EMI 授課" }] }
      ]
    },
    {
      id: "ce", code: "300", name: "工程學院 (300)", shortName: "工程學院",
      departments: [
        { id: "me", deptCode: "302", name: "機械工程學系 (302)", fullName: "機械工程學系", foundedYear: 90, ownRequiredNames: ["微積分（一）", "普通物理", "工程力學"], history: [{ from: 90, to: 115, name: "機械工程學系學士班 (302)", note: "大學部學士班" }] },
        { id: "che", deptCode: "303", name: "化材學系 (303)", fullName: "化學工程與材料科學學系", foundedYear: 90, ownRequiredNames: ["微積分（一）", "普通化學", "普通物理"], history: [{ from: 90, to: 115, name: "化學工程與材料科學學系 (303)", note: "大學部學士班" }] },
        { id: "iem", deptCode: "305", name: "工業工程與管理學系 (305)", fullName: "工業工程與管理學系", foundedYear: 90, ownRequiredNames: ["微積分（一）", "工程統計"], history: [{ from: 90, to: 115, name: "工業工程與管理學系 (305)", note: "大學部學士班" }] },
        { id: "ce-ebba", deptCode: "309", name: "工程學院英語學士班 (309)", fullName: "工程學院英語學士班", foundedYear: 108, ownRequiredNames: ["微積分（一）", "普通物理"], history: [{ from: 108, to: 115, name: "工程學院英語學士班 (309)", note: "全英語 EMI 授課" }] }
      ]
    },
    {
      id: "cm", code: "500", name: "管理學院 (500)", shortName: "管理學院",
      departments: [
        {
          id: "cm-bba", deptCode: "505", name: "管理學院學士班 (505)", fullName: "管理學院學士班", foundedYear: 90,
          ownRequiredNames: ["財務管理", "經濟學", "會計學", "行銷管理與數位品牌策略"],
          history: [
            { from: 90, to: 98, name: "企管／財金／國企／會計系（獨立學系）", note: "99學年度前為獨立招生" },
            { from: 99, to: 115, name: "管理學院學士班 (505)", note: "院系合一，分流行銷、人資、財金、國企、會計主修" }
          ]
        }
      ]
    },
    {
      id: "chs", code: "600", name: "人文社會學院 (600)", shortName: "人社學院",
      departments: [
        { id: "fl", deptCode: "601", name: "應用外語學系 (601)", fullName: "應用外語學系", foundedYear: 90, ownRequiredNames: [], history: [{ from: 90, to: 115, name: "應用外語學系學士班 (601)", note: "大學部學士班" }] },
        { id: "cl", deptCode: "602", name: "中國語文學系 (602)", fullName: "中國語文學系", foundedYear: 90, ownRequiredNames: [], history: [{ from: 90, to: 115, name: "中國語文學系學士班 (602)", note: "大學部學士班" }] },
        { id: "ad", deptCode: "603", name: "藝術與設計學系 (603)", fullName: "藝術與設計學系", foundedYear: 95, ownRequiredNames: [], history: [{ from: 95, to: 115, name: "藝術與設計學系學士班 (603)", note: "大學部學士班" }] },
        { id: "sps", deptCode: "604", name: "社會暨政策科學學系 (604)", fullName: "社會暨政策科學學系", foundedYear: 90, ownRequiredNames: [], history: [{ from: 90, to: 115, name: "社會暨政策科學學系 (604)", note: "大學部學士班" }] },
        { id: "chs-ebba", deptCode: "605", name: "人社學院英語學士班 (605)", fullName: "人文社會學院英語學士班", foundedYear: 109, ownRequiredNames: [], history: [{ from: 109, to: 115, name: "人文社會學院英語學士班 (605)", note: "全英語 EMI 授課" }] }
      ]
    },
    {
      id: "cn", code: "A00", name: "醫護學院 (A00)", shortName: "醫護學院",
      departments: [
        {
          id: "nursing", deptCode: "A11", name: "護理學系 (A11)", fullName: "護理學系", foundedYear: 113,
          ownRequiredNames: ["解剖學", "生理學", "護理學導論"],
          history: [{ from: 113, to: 115, name: "護理學系學士班 (A11)", note: "113學年度新設招生，結合亞東紀念醫院臨床實習" }]
        }
      ]
    }
  ];

  const COMMON_UNITS = [
    { id: "ge", deptCode: "901", name: "通識教學部 (901)" },
    { id: "ilc", deptCode: "906", name: "國際語言文化中心 (906)" },
    { id: "pe", deptCode: "904", name: "體育室 (904)" },
    { id: "mt", deptCode: "903", name: "軍訓室 (903)" },
    { id: "taica", deptCode: "910", name: "大專院校AI學程聯盟 (910)" },
    { id: "explore", deptCode: "908", name: "探索跨域 (908)" },
    { id: "cecs-col", deptCode: "800", name: "電機通訊學院院課 (800)" },
    { id: "ci-col", deptCode: "700", name: "資訊學院院課 (700)" },
    { id: "ce-col", deptCode: "300", name: "工程學院院課 (300)" },
    { id: "chs-col", deptCode: "600", name: "人文社會學院院課 (600)" },
    { id: "cn-col", deptCode: "A00", name: "醫護學院院課 (A00)" }
  ];

  const EEB_TRACKS = {
    telecom: {
      id: "telecom", code: "A", name: "電信工程學程（通訊與訊號處理）", shortName: "電信工程學程",
      desc: "涵蓋類比與數位通訊、行動通訊 5G/6G、衛星通訊、嵌入式通訊與數位訊號處理。",
      coreRequiredCredits: 11, trackElectiveMin: 15, crossTrackMin: 12,
      coreCourses: [
        { code: "EEB112", name: "工程機率", credits: 3 },
        { code: "EEB303", name: "通訊系統", credits: 3 },
        { code: "EEB327", name: "射頻工程導論", credits: 1 },
        { code: "EEB305", name: "數位通訊", credits: 3 },
        { code: "EEB320", name: "通訊實驗", credits: 1 }
      ]
    },
    smartinfo: {
      id: "smartinfo", code: "B", name: "智慧資訊學程（網路、AI與多媒體）", shortName: "智慧資訊學程",
      desc: "聚焦人工智慧深度學習、通訊網路、資料結構、作業系統、資料庫與雲端運算。",
      coreRequiredCredits: 13, trackElectiveMin: 15, crossTrackMin: 12,
      coreCourses: [
        { code: "EEB131", name: "智慧資訊概論", credits: 1 },
        { code: "EEB113", name: "資料結構", credits: 3 },
        { code: "EEB112", name: "工程機率", credits: 3 },
        { code: "EEB312", name: "通訊網路", credits: 3 },
        { code: "EEB330", name: "人工智慧與深度學習", credits: 3 }
      ]
    },
    rf: {
      id: "rf", code: "C", name: "高頻技術學程（高頻電路與天線系統）", shortName: "高頻技術學程",
      desc: "結合高頻電子電路、電磁波、射頻積體電路、PCB／FPGA 實作與無反射室天線量測。",
      coreRequiredCredits: 11, trackElectiveMin: 15, crossTrackMin: 12,
      coreCourses: [
        { code: "EEB210", name: "電磁學（一）", credits: 3 },
        { code: "EEB202", name: "電子學（二）", credits: 3 },
        { code: "EEB206", name: "電子電路實驗（二）", credits: 1 },
        { code: "EEB304", name: "電磁學（二）", credits: 3 },
        { code: "EEB326", name: "通訊工程導論", credits: 1 }
      ]
    }
  };

  const PERIODS = [
    { num: 1, code: "01", label: "第01節", time: "08:10-09:00", isEarly: true, isLunch: false, isEvening: false },
    { num: 2, code: "02", label: "第02節", time: "09:10-10:00", isEarly: false, isLunch: false, isEvening: false },
    { num: 3, code: "03", label: "第03節", time: "10:10-11:00", isEarly: false, isLunch: false, isEvening: false },
    { num: 4, code: "04", label: "第04節", time: "11:10-12:00", isEarly: false, isLunch: false, isEvening: false },
    { num: 5, code: "05", label: "第05節", time: "12:10-13:00", isEarly: false, isLunch: true, isEvening: false },
    { num: 6, code: "06", label: "第06節", time: "13:10-14:00", isEarly: false, isLunch: false, isEvening: false },
    { num: 7, code: "07", label: "第07節", time: "14:10-15:00", isEarly: false, isLunch: false, isEvening: false },
    { num: 8, code: "08", label: "第08節", time: "15:10-16:00", isEarly: false, isLunch: false, isEvening: false },
    { num: 9, code: "09", label: "第09節", time: "16:10-17:00", isEarly: false, isLunch: false, isEvening: false },
    { num: 10, code: "10", label: "第10節", time: "17:10-18:00", isEarly: false, isLunch: false, isEvening: false },
    { num: 11, code: "11", label: "第11節", time: "18:30-19:20", isEarly: false, isLunch: false, isEvening: true },
    { num: 12, code: "12", label: "第12節", time: "19:30-20:20", isEarly: false, isLunch: false, isEvening: true },
    { num: 13, code: "13", label: "第13節", time: "20:30-21:20", isEarly: false, isLunch: false, isEvening: true }
  ];

  const DAYS = [
    { id: 1, name: "週一", short: "一" },
    { id: 2, name: "週二", short: "二" },
    { id: 3, name: "週三", short: "三" },
    { id: 4, name: "週四", short: "四" },
    { id: 5, name: "週五", short: "五" }
  ];

  // ==================== 全校 19 學系＋大一＋教師 共 21 組快速登入帳號 ====================
  const stdG2Credits = { common: 10, ge: 4, college: 4, dept_req: 18, prof_elec: 6, free_elec: 3 };
  const stdG1Credits = { common: 0, ge: 0, college: 0, dept_req: 0, prof_elec: 0, free_elec: 0 };

  const ACCOUNTS = [
    // 電機通訊學院 (CECS)
    {
      id: "s1131208", role: "student", name: "林柏翰", accountCode: "s1131208", avatar: "林",
      collegeId: "cecs", deptId: "ee-b", classGroup: "3A", admissionYear: 113, grade: 3, preferredTrack: "smartinfo",
      completedCourses: ["EEB101", "EEB108", "EEB111", "EEB112", "EEB113", "EEB131", "EEB201", "EEB205", "EEB211", "EEB214"],
      completedCreditsByCat: { common: 13, ge: 6, college: 4, ee_base: 11, dept_req: 21, prof_elec: 15, free_elec: 3 },
      completedTrackCredits: { smartinfo: 10, telecom: 6, rf: 3 }
    },
    {
      id: "s1151201", role: "student", name: "黃子軒", accountCode: "s1151201", avatar: "黃",
      collegeId: "cecs", deptId: "ee-b", classGroup: "1A", admissionYear: 115, grade: 1, preferredTrack: "smartinfo",
      completedCourses: [],
      completedCreditsByCat: { common: 0, ge: 0, college: 0, ee_base: 0, dept_req: 0, prof_elec: 0, free_elec: 0 },
      completedTrackCredits: { smartinfo: 0, telecom: 0, rf: 0 }
    },
    {
      id: "s1141102", role: "student", name: "許育誠", accountCode: "s1141102", avatar: "許",
      collegeId: "cecs", deptId: "ee-a", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["EEA120"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1141305", role: "student", name: "鄭宇翔", accountCode: "s1141305", avatar: "鄭",
      collegeId: "cecs", deptId: "ee-c", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["EEC105"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1141008", role: "student", name: "楊芷涵", accountCode: "s1141008", avatar: "楊",
      collegeId: "cecs", deptId: "ee-ebba", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["EI101"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },

    // 資訊學院 (CI)
    {
      id: "s1142104", role: "student", name: "吳承翰", accountCode: "s1142104", avatar: "吳",
      collegeId: "ci", deptId: "cse", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["CS106", "CS147"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1142209", role: "student", name: "周品妤", accountCode: "s1142209", avatar: "周",
      collegeId: "ci", deptId: "im", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["IM112"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1142312", role: "student", name: "蔡佳穎", accountCode: "s1142312", avatar: "蔡",
      collegeId: "ci", deptId: "ic", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["IC116"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1142006", role: "student", name: "陳柏宇", accountCode: "s1142006", avatar: "陳",
      collegeId: "ci", deptId: "ci-ebba", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["IN101"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },

    // 工程學院 (CE)
    {
      id: "s1143103", role: "student", name: "王冠廷", accountCode: "s1143103", avatar: "王",
      collegeId: "ce", deptId: "me", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["ME105"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1143207", role: "student", name: "蘇郁雯", accountCode: "s1143207", avatar: "蘇",
      collegeId: "ce", deptId: "che", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["CH103"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1143311", role: "student", name: "謝宗霖", accountCode: "s1143311", avatar: "謝",
      collegeId: "ce", deptId: "iem", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["IE101"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1143005", role: "student", name: "郭品辰", accountCode: "s1143005", avatar: "郭",
      collegeId: "ce", deptId: "ce-ebba", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["DE101"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },

    // 管理學院 (CM)
    {
      id: "s1145015", role: "student", name: "陳怡君", accountCode: "s1145015", avatar: "陳",
      collegeId: "cm", deptId: "cm-bba", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["CM101"],
      completedCreditsByCat: { common: 11, ge: 4, college: 15, dept_req: 9, prof_elec: 6, free_elec: 2 },
      completedTrackCredits: {}
    },

    // 人文社會學院 (CHS)
    {
      id: "s1146102", role: "student", name: "劉佩蓉", accountCode: "s1146102", avatar: "劉",
      collegeId: "chs", deptId: "fl", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["FL115"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1146204", role: "student", name: "何思妤", accountCode: "s1146204", avatar: "何",
      collegeId: "chs", deptId: "cl", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["CC011"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1146308", role: "student", name: "梁家瑋", accountCode: "s1146308", avatar: "梁",
      collegeId: "chs", deptId: "ad", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["AD119"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1146410", role: "student", name: "賴宥蓁", accountCode: "s1146410", avatar: "賴",
      collegeId: "chs", deptId: "sps", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["SC117"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },
    {
      id: "s1146007", role: "student", name: "葉書維", accountCode: "s1146007", avatar: "葉",
      collegeId: "chs", deptId: "chs-ebba", classGroup: "2A", admissionYear: 114, grade: 2, preferredTrack: null,
      completedCourses: ["IH105"], completedCreditsByCat: { ...stdG2Credits }, completedTrackCredits: {}
    },

    // 醫護學院 (CN)
    {
      id: "s1156002", role: "student", name: "張家寧", accountCode: "s1156002", avatar: "張",
      collegeId: "cn", deptId: "nursing", classGroup: "1A", admissionYear: 115, grade: 1, preferredTrack: null,
      completedCourses: [], completedCreditsByCat: { ...stdG1Credits }, completedTrackCredits: {}
    },

    // 專任教師
    {
      id: "t09821", role: "teacher", name: "洪維廷 教授", accountCode: "t09821", avatar: "洪",
      collegeId: "cecs", deptId: "ee-b", title: "電機工程學系（乙組 312）專任教授",
      teachingCourseIds: ["1151-EEB112-A", "1151-EEB112-B", "1152-EEB312-A", "1152-EEB312-B"]
    }
  ];

  const SAMPLE_FRIEND_CODES = [
    {
      label: "室友・陳冠宇（電機乙組大三）",
      code: "YZU5-1151:1151-EEB332-A,1151-EEB303-B,1151-EEB310-A,1151-EEB321-A,1151-EEB414-A,1151-LC205-A"
    },
    {
      label: "好友・林筱涵（資工系大三）",
      code: "YZU5-1151:1151-CS203-A,1151-EEB310-A,1151-AI004-A,1151-GE204-A,1151-CL201-A,1151-CM205-A"
    }
  ];

  function getDepartmentObj(deptId) {
    for (const c of COLLEGES) {
      for (const d of c.departments) if (d.id === deptId) return d;
    }
    return null;
  }

  function getCollegeObj(collegeId) {
    return COLLEGES.find(c => c.id === collegeId) || null;
  }

  function getDeptShortName(deptId) {
    const d = getDepartmentObj(deptId);
    if (d) return d.name;
    const cu = COMMON_UNITS.find(u => u.id === deptId);
    return cu ? cu.name : deptId;
  }

  // 為全校 19 個系所帳號自動建立零衝堂真實 1151/1152 預設課表
  function buildAutoPlanForAccount(account, term, allCourses) {
    const termList = allCourses.filter(c => c.term === term && c.credits > 0);
    const deptOwn = termList.filter(c => c.deptId === account.deptId && c.grade === account.grade && !c.isUnscheduled);
    const deptOther = termList.filter(c => c.deptId === account.deptId && c.grade !== account.grade && !c.isUnscheduled);
    const supPool = termList.filter(c => (c.category === "ge" || (c.category === "common" && account.grade >= (c.restrictions.minGrade || 1))) && c.credits > 0);

    // 優先系必修 -> 該年級系課 -> 同系其他課 -> 通識／共同必修
    const ranked = [
      ...deptOwn.sort((a, b) => (b.courseType === "系必修" ? 1 : 0) - (a.courseType === "系必修" ? 1 : 0)),
      ...deptOther,
      ...supPool
    ];

    const picked = [];
    const occupied = new Set();
    const usedCodes = new Set();
    let cr = 0;
    const targetMin = account.grade >= 4 ? 12 : 16;

    for (const c of ranked) {
      if (cr >= targetMin + 1) break;
      if (usedCodes.has(c.code)) continue;
      if (account.grade < (c.restrictions.minGrade || 1)) continue;
      let clash = false;
      for (const s of c.slots) {
        for (const p of s.periods) {
          if (occupied.has(`${s.day}-${p}`)) { clash = true; break; }
        }
        if (clash) break;
      }
      if (clash) continue;
      for (const s of c.slots) for (const p of s.periods) occupied.add(`${s.day}-${p}`);
      usedCodes.add(c.code);
      picked.push(c.uid);
      cr += c.credits;
    }

    return {
      activePlanId: "plan-a",
      plans: [
        {
          id: "plan-a",
          name: `Plan A（${getDeptShortName(account.deptId).split(" ")[0]}・大${account.grade}）`,
          courseUids: picked,
          fallbackRules: []
        }
      ]
    };
  }

  function getGraduationRules(deptId, admissionYear) {
    const baseSemesterLimit = { grade1to3Min: 16, grade4Min: 9, max: 25 };
    if (deptId === "ee-b") {
      if (admissionYear <= 106) {
        return {
          totalCredits: 128,
          ruleLabel: `${admissionYear} 學年度「通訊工程學系 (307)／現電機乙組」修業規定`,
          note: "適用 106 學年以前通訊工程學系必選修科目表（107 學年起整併為電機系乙組 312）。",
          semesterLimit: baseSemesterLimit,
          categories: [
            { id: "common", name: "校共同必修（語文／經典／體育）", required: 18, note: "含大二起擋修之經典選讀與主題式英文" },
            { id: "ge", name: "通識選修（人文／社會／自然）", required: 10, note: "須跨足三大向度" },
            { id: "college", name: "學院共同必修（程式／基礎科學）", required: 8, note: "大一程式設計與實驗" },
            { id: "dept_req", name: "原通訊系核心必修", required: 44, note: "含電子、電路、微積分、通訊基礎與專題" },
            { id: "prof_elec", name: "系專業選修（主修學程＋跨學程）", required: 39, note: "須完成主修學程核心並補足跨學程選修" },
            { id: "free_elec", name: "外系選修／自由選修（上限 9 學分）", required: 9, note: "外系必修須經系辦核准，衝名不採計" }
          ]
        };
      }
      return {
        totalCredits: 128,
        ruleLabel: `${admissionYear} 學年度「電機工程學系乙組 (312)」128 學分修業規定`,
        note: "須完成三大學程（電信工程／智慧資訊／高頻技術）擇一為主修，並補足跨學程專業選修；外系學分上限 9 學分。",
        semesterLimit: baseSemesterLimit,
        categories: [
          { id: "common", name: "校共同必修（語文／經典／體育）", required: 18, note: "大一英文＋大二起擋修之經典選讀與主題式英文" },
          { id: "ge", name: "通識選修（人文／社會／自然）", required: 10, note: "跨向度通識課程" },
          { id: "college", name: "電通學院院必修（AI程式設計）", required: 4, note: "EN008 等學院程式必修" },
          { id: "ee_base", name: "大電機共同基礎必修", required: 15, note: "微積分、普通物理、邏輯電路等" },
          { id: "dept_req", name: "電機乙組系核心必修", required: 28, note: "電子學、電路學、工數、訊號與系統、畢業專題" },
          { id: "prof_elec", name: "專業選修（主修學程＋跨學程選修）", required: 44, note: "主修學程核心＋跨學程至少 12 學分" },
          { id: "free_elec", name: "外系選修／自由選修（上限 9 學分）", required: 9, note: "原則採計外系選修；外系必修須系辦核准" }
        ]
      };
    }

    if (deptId === "nursing") {
      return {
        totalCredits: 128,
        ruleLabel: `${admissionYear} 學年度「醫護學院・護理學系 (A11)」修業規定`,
        note: "113 學年度新設學系，整合醫學基礎、生醫 AI 資訊應用與亞東醫院臨床實習。",
        semesterLimit: baseSemesterLimit,
        categories: [
          { id: "common", name: "校共同必修", required: 18, note: "語文、經典與體育" },
          { id: "ge", name: "通識選修", required: 10, note: "跨向度通識" },
          { id: "college", name: "醫護學院基礎必修（生醫AI）", required: 12, note: "含 MN023 等生醫資訊必修" },
          { id: "dept_req", name: "護理核心必修與臨床實習", required: 68, note: "解剖、生理、護理學導論與臨床各科實習" },
          { id: "prof_elec", name: "護理專業選修", required: 14, note: "智慧醫療與長照專題" },
          { id: "free_elec", name: "外系自由選修", required: 6, note: "跨領域選修" }
        ]
      };
    }

    if (deptId === "cm-bba") {
      return {
        totalCredits: 128,
        ruleLabel: `${admissionYear} 學年度「管理學院學士班 (505)」修業規定`,
        note: admissionYear <= 98
          ? "98 學年度前為企管／財金／國企／會計獨立學系修業架構。"
          : "99 學年度起採院系合一，須完成院核心並擇一主修（財金／行銷／人資／國企／會計）。",
        semesterLimit: baseSemesterLimit,
        categories: [
          { id: "common", name: "校共同必修", required: 18, note: "語文、經典與體育" },
          { id: "ge", name: "通識選修", required: 10, note: "跨向度通識" },
          { id: "college", name: "管院共同核心必修", required: 33, note: "經濟、會計、統計、財務、行銷" },
          { id: "dept_req", name: "主修專業必修", required: 24, note: "依分流主修規定" },
          { id: "prof_elec", name: "管院專業選修", required: 31, note: "含商業數據分析與金融科技" },
          { id: "free_elec", name: "外系自由選修", required: 12, note: "鼓勵跨修資訊或外語學程" }
        ]
      };
    }

    const dObj = getDepartmentObj(deptId);
    return {
      totalCredits: 128,
      ruleLabel: `${admissionYear} 學年度「${dObj ? dObj.fullName : deptId}」大學部 128 學分通用檢核`,
      note: "依元智大學學則：大學部畢業最低 128 學分；大一至大三每學期 16～25 學分，大四 9～25 學分。",
      semesterLimit: baseSemesterLimit,
      categories: [
        { id: "common", name: "校共同必修", required: 18, note: "語文、經典選讀與體育" },
        { id: "ge", name: "通識選修", required: 10, note: "跨向度通識" },
        { id: "college", name: "學院共同必修", required: 6, note: "含各學院 AI 程式設計／數位應用" },
        { id: "dept_req", name: "本系核心必修", required: 48, note: "各系核心基礎與實作必修" },
        { id: "prof_elec", name: "本系專業選修", required: 36, note: "系內進階專題與學程選修" },
        { id: "free_elec", name: "外系／自由選修", required: 10, note: "跨系跨院選修（含探索跨域與 TAICA）" }
      ]
    };
  }

  function getCourseSyllabus(c) {
    const wp = c.workloadProfile || { hasFinalExam: true, hasMajorProject: false, examWeight: 40, projectWeight: 20 };
    const isLab = /實驗|實習|實作|工場|工作坊/.test(c.name);
    const isProject = /專題|設計|畢業|開發|實務/.test(c.name);
    const isPE = c.deptId === "pe";
    const isMT = c.deptId === "mt";
    const isGE = c.deptId === "ge";
    const isLang = c.deptId === "ilc" || c.deptId === "fl";

    const building = (c.room || "").match(/^([1-7]|R)/) ? `${c.room[0]}館` : "元智校區";
    const officeRoom = ["ee-b", "ee-a", "ee-c", "ee-ebba", "cecs-col"].includes(c.deptId)
      ? "七館電機通訊學院研究室"
      : ["cse", "im", "ic", "ci-ebba"].includes(c.deptId)
        ? "一館資訊學院研究室"
        : ["nursing", "cn-col"].includes(c.deptId)
          ? "六館醫護學院研究室"
          : c.deptId === "cm-bba"
            ? "六館管理學院研究室"
            : `${building}系所教師研究室`;

    const primaryTeacher = (c.instructor || "授課教師").split("、")[0].split("(")[0].trim();
    const officeHour = c.officeHourOverride || (
      isPE ? "週二 12:10-13:00（體育館辦公室）"
        : isMT ? "週三 12:10-13:00（軍訓室）"
          : `週三 13:10-15:00（${officeRoom}，或課後預約）`
    );

    const emailHandle = (c.code || "course").toLowerCase().replace(/[^a-z0-9]/g, "");
    const email = `${emailHandle}.${c.deptCode || "yzu"}@saturn.yzu.edu.tw`;

    let gradingZh = "", gradingEn = "";
    if (c.gradingOverride) {
      gradingZh = c.gradingOverride;
      gradingEn = c.gradingOverride;
    } else if (isPE) {
      gradingZh = "出缺席與運動安全 40%、術科動作評量 40%、體適能與團隊表現 20%（無期末筆試）";
      gradingEn = "Attendance & Safety 40%, Practical Skill Assessment 40%, Fitness & Teamwork 20% (No Written Final)";
    } else if (isMT) {
      gradingZh = "課堂出席與討論 40%、專題心得報告 40%、平時測驗 20%（無期末筆試）";
      gradingEn = "Attendance & Discussion 40%, Thematic Report 40%, Quizzes 20% (No Written Final)";
    } else if (isLab) {
      const proj = wp.projectWeight || 50, quiz = wp.examWeight || 10, attend = Math.max(10, 100 - proj - quiz);
      gradingZh = `實驗操作與成果驗收 ${proj}%、實驗預報／結報與出席 ${attend}%、實作測驗 ${quiz}%`;
      gradingEn = `Lab Experiments & Demo ${proj}%, Lab Reports & Attendance ${attend}%, Practical Quiz ${quiz}%`;
    } else if (isProject) {
      const proj = wp.projectWeight || 55, exam = wp.examWeight || 15, attend = Math.max(10, 100 - proj - exam);
      gradingZh = `專題實作與期末發表 ${proj}%、平時作業與階段進度 ${attend}%${exam > 0 ? `、筆試評量 ${exam}%` : "（無期末筆試）"}`;
      gradingEn = `Term Project & Final Demo ${proj}%, Assignments & Milestones ${attend}%${exam > 0 ? `, Written Exam ${exam}%` : " (No Written Final)"}`;
    } else if (isGE || isLang) {
      const proj = wp.projectWeight || 25, exam = wp.examWeight || 0, attend = Math.max(20, 100 - proj - exam);
      gradingZh = `課堂參與與分組討論 ${attend}%、書面報告／口頭簡報 ${proj}%${exam > 0 ? `、期末測驗 ${exam}%` : "（無期末筆試）"}`;
      gradingEn = `Participation & Discussion ${attend}%, Reports / Presentations ${proj}%${exam > 0 ? `, Final Quiz ${exam}%` : " (No Written Final)"}`;
    } else {
      const exam = wp.examWeight || 45, proj = wp.projectWeight || 20, hw = Math.max(15, 100 - exam - proj);
      gradingZh = `期中與期末筆試 ${exam}%、平時作業與小考 ${hw}%、實作專題／報告 ${proj}%`;
      gradingEn = `Midterm & Final Exams ${exam}%, Homework & Quizzes ${hw}%, Project / Report ${proj}%`;
    }

    const microNoteZh = (c.microPrograms && c.microPrograms.length > 0) ? `本課程採計為「${c.microPrograms.join("、")}」對應課程。` : "";
    const emiNoteZh = c.isEMI ? "本課程採全英語授課（EMI）。" : "";
    const onlineNoteZh = c.isOnline ? "本課程採網路／遠距教學模式。" : "";

    const objectiveZh = c.objectiveOverride || (
      isPE ? `培養學生正確運動觀念與「${c.name}」基礎技術能力，強化體適能與團隊合作。`
        : isGE ? `本通識課程聚焦「${c.name}」，透過跨領域案例探討與思辨，建立多元視野與問題分析素養。${microNoteZh}`
          : `本課程由${c.deptName}開設，系統性教授「${c.name}」核心理論與實務分析，透過講授與${isLab || isProject ? "上機實作專題" : "習題案例演練"}培養解決專業問題能力。${emiNoteZh}${onlineNoteZh}${microNoteZh}`
    );

    const objectiveEn = `Offered by ${c.deptName} (${c.code}-${c.section}), "${c.nameEn || c.name}" develops foundational mastery and applied problem-solving through structured lectures and ${isLab || isProject ? "hands-on laboratory work" : "analytical exercises"}.` + (c.isEMI ? " Delivered in English (EMI)." : "");

    const textbookZh = isPE ? "自編運動安全與技術講義（無須另購教科書）"
      : isLang ? `${primaryTeacher} 精選雙語讀本與自編教材`
        : `${c.nameEn || c.name} 指定教材與教師自編講義（含元智 Portal 數位範例檔）`;

    const weeklyZh = isPE
      ? ["W01-W04：課程安全規範、暖身與基本動作", "W05-W08：進階技術練習與規則講解", "W09-W12：期中術科檢核與分組對練", "W13-W18：分組競賽與期末術科評量"]
      : isLab || isProject
        ? ["W01-W04：環境建置、工具鏈介紹與基礎實驗", "W05-W08：核心架構實作與期中驗收", "W09-W13：系統整合、除錯與專題開發", "W14-W18：效能調校、期末展示與結案報告"]
        : [`W01-W04：「${c.name}」導論與基礎概念建立`, "W05-W08：核心理論推導、案例解析與期中評量", "W09-W13：進階應用深化與實務演練", `W14-W18：整合探討、總複習與${wp.hasFinalExam ? "期末筆試" : "期末成果發表"}`];

    const weeklyEn = [
      `W01-W04: Introduction to ${c.nameEn || c.name} and fundamentals`,
      "W05-W08: Core methodology, case studies, and midterm review",
      "W09-W13: Advanced topics and applied system exercises",
      `W14-W18: Synthesis and ${wp.hasFinalExam ? "final examination" : "final project demo"}`
    ];

    return {
      objectiveZh, objectiveEn, gradingZh, gradingEn, textbookZh, weeklyZh, weeklyEn,
      officeInfo: { officeHour, officeRoom, email }
    };
  }

  return {
    ADMISSION_YEARS,
    TERMS,
    COLLEGES,
    COMMON_UNITS,
    EEB_TRACKS,
    PERIODS,
    DAYS,
    ACCOUNTS,
    SAMPLE_FRIEND_CODES,
    INITIAL_COURSES: window.YZU_COURSES_V5 || [],
    getDepartmentObj,
    getCollegeObj,
    getDeptShortName,
    buildAutoPlanForAccount,
    getGraduationRules,
    getCourseSyllabus
  };
})();
