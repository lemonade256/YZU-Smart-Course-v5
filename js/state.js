// ============================================================================
// YZU Smart Course v5.0 — js/state.js
// 中央狀態管理、日間／夜間主題切換、復原上一步(Undo)、收藏夾(稍後再看)、衝突與三層規則引擎
// ============================================================================

window.YZU_V5 = window.YZU_V5 || {};

window.YZU_V5.STATE = (() => {
  const DATA = window.YZU_V5.DATA;
  const STORAGE_KEY = "yzu_smart_course_state_v5";
  const THEME_KEY = "yzu_smart_course_theme_v5";
  const COMMON_UNIT_IDS = new Set(["ge", "pe", "mt", "ilc", "taica", "explore", "cecs-col", "ci-col", "ce-col", "chs-col", "cn-col"]);

  const baseCourses = (DATA.INITIAL_COURSES || []).map(c => ({
    ...c,
    restrictions: { ...c.restrictions },
    workloadProfile: { ...c.workloadProfile }
  }));
  const initialCourseSnapshots = new Map(baseCourses.map(c => [c.uid, {
    capacity: c.capacity,
    minGrade: c.restrictions.minGrade,
    officeHourOverride: c.officeHourOverride,
    gradingOverride: c.gradingOverride
  }]));
  const courseByUidMap = new Map(baseCourses.map(c => [c.uid, c]));

  function buildInitialPlans() {
    return {
      "s1131208_1151": {
        activePlanId: "plan-a",
        plans: [
          {
            id: "plan-a",
            name: "Plan A（主力：智慧資訊學程）",
            courseUids: [
              "1151-EEB332-A", "1151-EEB333-A", "1151-EEB310-A",
              "1151-EEB321-A", "1151-EEB326-A", "1151-EEB414-A", "1151-GE204-A"
            ],
            fallbackRules: [
              {
                id: "fb-default-v5-1",
                targetUid: "1151-EEB333-A",
                replacementUids: ["1151-CL201-A", "1151-LC205-A"],
                applied: false
              }
            ]
          },
          {
            id: "plan-b",
            name: "Plan B（備用：穩上免搶）",
            courseUids: [
              "1151-EEB332-A", "1151-EEB303-B", "1151-EEB310-A",
              "1151-EEB321-A", "1151-CL201-A", "1151-LC205-A", "1151-GE204-B"
            ],
            fallbackRules: []
          }
        ]
      },
      "s1131208_1152": {
        activePlanId: "plan-a",
        plans: [
          {
            id: "plan-a",
            name: "1152 預排主力",
            courseUids: [
              "1152-EEB312-A", "1152-EEB305-A", "1152-EEB321-A",
              "1152-EEB327-A", "1152-EEB403-A", "1152-GE208-A", "1152-EEB332-A"
            ],
            fallbackRules: []
          }
        ]
      },
      "s1151201_1151": {
        activePlanId: "plan-a",
        plans: [
          {
            id: "plan-a",
            name: "Plan A（電機乙大一 1A＋成對課）",
            courseUids: [
              "1151-EEB101-A", "1151-EN008-A", "1151-EEB126-A",
              "1151-EEB108-A", "1151-EEB116-A", "1151-EEB111-A", "1151-GE211-A"
            ],
            fallbackRules: []
          }
        ]
      },
      "s1145015_1151": {
        activePlanId: "plan-a",
        plans: [
          {
            id: "plan-a",
            name: "Plan A（管院 505 大二主力）",
            courseUids: [
              "1151-CM310-A", "1151-CM201-A", "1151-CM205-A",
              "1151-AI004-A", "1151-CL201-A", "1151-LC205-A"
            ],
            fallbackRules: []
          }
        ]
      },
      "s1156002_1151": {
        activePlanId: "plan-a",
        plans: [
          {
            id: "plan-a",
            name: "Plan A（護理 A11 大一主力）",
            courseUids: [
              "1151-SN101-A", "1151-SN102-A", "1151-SN103-A",
              "1151-SN021-A", "1151-MN023-A", "1151-GE211-A", "1151-GE215-A"
            ],
            fallbackRules: []
          }
        ]
      }
    };
  }

  const state = {
    theme: "light",
    currentUserId: null,
    currentTerm: "1151",
    // 四大主分區與子頁面分類（課程選單／互動課表／學分審核／管理與工具）
    activeGroup: "courses",       // courses | timetable | audit | manage
    activeSubView: "catalog",     // catalog | recommend | bookmarks | timetable | audit | teacher | datatools
    timetableToolTab: "empty",    // empty | radar | fallback | share | compare
    mobileTimetableMode: "grid",  // grid | day
    mobileDaySelected: 1,
    mobileFiltersOpen: false,
    loginCollegeTab: "cecs",

    showEveningRows: false,
    selectedEmptySlot: null,
    friendSchedule: null,
    drawerCourseUid: null,
    drawerLang: "zh",
    currentPage: 1,
    sortBy: "smart",

    courses: baseCourses,
    courseOverrides: {},
    userTermPlans: buildInitialPlans(),
    bookmarks: {}, // { [userId]: [uid, ...] }
    undoStack: [], // snapshot stack for 復原上一步
    auditSelection: {
      collegeId: "cecs", deptId: "ee-b", admissionYear: 113, grade: 3, selectedTrack: "smartinfo"
    },
    catalogFilters: {
      keyword: "", dept: "ALL", grade: "ALL", track: "ALL", attr: "ALL", elig: "ALL", chips: new Set()
    },
    aiPrefs: new Set(["eligibleOnly", "noConflict", "prioritizeTrack"]),
    aiGeneratedBundles: null
  };

  // ==================== 主題管理（日間／夜間模式） ====================
  function initTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      state.theme = saved === "dark" ? "dark" : "light";
    } catch (e) {
      state.theme = "light";
    }
    applyThemeToDOM();
  }

  function applyThemeToDOM() {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", state.theme);
      document.querySelectorAll("[data-theme-toggle]").forEach(btn => {
        btn.textContent = state.theme === "dark" ? "切換日間模式" : "切換夜間模式";
      });
    }
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(THEME_KEY, state.theme); } catch (e) {}
    applyThemeToDOM();
    showToast(state.theme === "dark" ? "已切換為夜間深色模式" : "已切換為日間淺色模式", "default");
  }

  // ==================== 輕量儲存與復原上一步 (Undo) ====================
  function applyOverrides() {
    for (const [uid, ov] of Object.entries(state.courseOverrides || {})) {
      const c = courseByUidMap.get(uid);
      if (!c) continue;
      if (typeof ov.capacity === "number") c.capacity = ov.capacity;
      if (typeof ov.minGrade === "number") c.restrictions.minGrade = ov.minGrade;
      if (ov.officeHourOverride) c.officeHourOverride = ov.officeHourOverride;
      if (ov.gradingOverride) c.gradingOverride = ov.gradingOverride;
    }
  }

  function loadState() {
    initTheme();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.courseOverrides) {
        state.courseOverrides = saved.courseOverrides;
        applyOverrides();
      }
      if (saved.userTermPlans) state.userTermPlans = saved.userTermPlans;
      if (saved.bookmarks) state.bookmarks = saved.bookmarks;
      if (saved.auditSelection) state.auditSelection = { ...state.auditSelection, ...saved.auditSelection };
    } catch (e) {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        courseOverrides: state.courseOverrides,
        userTermPlans: state.userTermPlans,
        bookmarks: state.bookmarks,
        auditSelection: state.auditSelection
      }));
    } catch (e) {}
  }

  function pushUndo(label) {
    state.undoStack.push({
      label,
      userTermPlans: JSON.parse(JSON.stringify(state.userTermPlans)),
      bookmarks: JSON.parse(JSON.stringify(state.bookmarks))
    });
    if (state.undoStack.length > 25) state.undoStack.shift();
  }

  function undoLastAction() {
    if (state.undoStack.length === 0) {
      showToast("目前沒有可復原的步驟。", "default");
      return false;
    }
    const snap = state.undoStack.pop();
    state.userTermPlans = snap.userTermPlans;
    state.bookmarks = snap.bookmarks;
    saveState();
    showToast(`已復原：${snap.label}`, "success");
    return true;
  }

  function restoreCourseSnapshots() {
    for (const c of baseCourses) {
      const snap = initialCourseSnapshots.get(c.uid);
      if (!snap) continue;
      c.capacity = snap.capacity;
      c.restrictions.minGrade = snap.minGrade;
      if (snap.officeHourOverride !== undefined) c.officeHourOverride = snap.officeHourOverride;
      else delete c.officeHourOverride;
      if (snap.gradingOverride !== undefined) c.gradingOverride = snap.gradingOverride;
      else delete c.gradingOverride;
    }
  }

  function resetAllDemoData() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    restoreCourseSnapshots();
    state.courseOverrides = {};
    state.userTermPlans = buildInitialPlans();
    state.bookmarks = {};
    state.undoStack = [];
    state.friendSchedule = null;
    state.selectedEmptySlot = null;
    showToast("已重設所有課表方案與示範資料至 v5.0 初始狀態。", "success");
  }

  // ==================== 基礎查詢與工具 ====================
  function getCurrentUser() {
    if (!state.currentUserId) return null;
    const found = DATA.ACCOUNTS.find(a => a.id === state.currentUserId);
    if (found) return found;
    return {
      id: state.currentUserId, role: "student", name: `學生 (${state.currentUserId})`, accountCode: state.currentUserId, avatar: "學",
      collegeId: "cecs", deptId: "ee-b", classGroup: "3A", admissionYear: 113, grade: 3, preferredTrack: "smartinfo",
      completedCourses: ["EEB101", "EEB112", "EEB113", "EEB131", "EEB201"],
      completedCreditsByCat: { common: 13, ge: 6, college: 4, ee_base: 11, dept_req: 21, prof_elec: 15, free_elec: 3 },
      completedTrackCredits: { smartinfo: 10, telecom: 6, rf: 3 }
    };
  }

  function getTermCourses() {
    return state.courses.filter(c => c.term === state.currentTerm);
  }

  function getCourseByUid(uid) {
    return courseByUidMap.get(uid) || null;
  }

  function getUserPlanStore(userId, term = state.currentTerm) {
    const key = `${userId}_${term}`;
    if (!state.userTermPlans[key]) {
      const acc = DATA.ACCOUNTS.find(a => a.id === userId) || getCurrentUser();
      if (acc && acc.role === "student") {
        state.userTermPlans[key] = DATA.buildAutoPlanForAccount(acc, term, state.courses);
      } else {
        state.userTermPlans[key] = {
          activePlanId: "plan-a",
          plans: [{ id: "plan-a", name: `Plan A（${term} 主力）`, courseUids: [], fallbackRules: [] }]
        };
      }
    }
    state.userTermPlans[key].plans.forEach(p => { if (!p.fallbackRules) p.fallbackRules = []; });
    return state.userTermPlans[key];
  }

  function getActivePlan() {
    const user = getCurrentUser();
    if (!user || user.role !== "student") return null;
    const store = getUserPlanStore(user.id, state.currentTerm);
    return store.plans.find(p => p.id === store.activePlanId) || store.plans[0];
  }

  function getUserBookmarks(userId = state.currentUserId) {
    if (!userId) return [];
    if (!state.bookmarks[userId]) state.bookmarks[userId] = [];
    return state.bookmarks[userId];
  }

  function toggleBookmark(uid) {
    const user = getCurrentUser();
    if (!user) return;
    const list = getUserBookmarks(user.id);
    const c = getCourseByUid(uid);
    pushUndo(list.includes(uid) ? `取消收藏 ${c?.name || uid}` : `收藏 ${c?.name || uid}`);
    if (list.includes(uid)) {
      state.bookmarks[user.id] = list.filter(id => id !== uid);
      showToast(`已從「稍後再看」移除：${c?.name || uid}`, "default");
    } else {
      state.bookmarks[user.id] = [...list, uid];
      showToast(`已加入「稍後再看」收藏夾：${c?.name || uid}`, "success");
    }
    saveState();
  }

  function formatSlotsHuman(slots) {
    if (!slots || slots.length === 0) return "無固定節次（專題／實習）";
    return slots.map(s => {
      const dayLabel = s.day === 6 ? "週六" : (DATA.DAYS.find(x => x.id === s.day)?.name || `週${s.day}`);
      const sorted = [...new Set(s.periods)].sort((a, b) => a - b);
      const ranges = [];
      let i = 0;
      while (i < sorted.length) {
        let j = i;
        while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
        if (i === j) ranges.push(`第${String(sorted[i]).padStart(2, "0")}節`);
        else ranges.push(`第${String(sorted[i]).padStart(2, "0")}-${String(sorted[j]).padStart(2, "0")}節`);
        i = j + 1;
      }
      return `${dayLabel} ${ranges.join("、")}`;
    }).join("、");
  }

  function hasEarlyEight(c) { return c.slots.some(s => s.periods.includes(1)); }
  function hasEveningClass(c) { return c.slots.some(s => s.periods.some(p => p >= 11)); }
  function hasFridayClass(c) { return c.slots.some(s => s.day === 5); }
  function hasRemainingSeat(c) { return c.enrolled < c.capacity; }

  function findAllConflicts(course, courseUids) {
    if (!course.slots || course.slots.length === 0) return [];
    const conflicts = [];
    for (const uid of courseUids) {
      if (uid === course.uid) continue;
      const other = getCourseByUid(uid);
      if (!other || !other.slots || other.slots.length === 0) continue;
      const overlapCodes = [];
      for (const s1 of course.slots) {
        for (const s2 of other.slots) {
          if (s1.day === s2.day) {
            s1.periods.forEach(p => {
              if (s2.periods.includes(p)) overlapCodes.push(`${s1.day}${String(p).padStart(2, "0")}`);
            });
          }
        }
      }
      if (overlapCodes.length > 0) conflicts.push({ course: other, overlapCodes });
    }
    return conflicts;
  }

  function getPlanCredits(plan) {
    if (!plan) return 0;
    return plan.courseUids.reduce((sum, uid) => sum + (getCourseByUid(uid)?.credits || 0), 0);
  }

  function getMinMaxCredits(grade) {
    return { min: grade >= 4 ? 9 : 16, max: 25 };
  }

  function showToast(msg, type = "default") {
    if (typeof document === "undefined") return;
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const el = document.createElement("div");
    el.className = `toast ${type} reveal-anim`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.22s";
      setTimeout(() => el.remove(), 240);
    }, 3000);
  }

  // ==================== 外系必修判定、分類標籤與資格檢核 ====================
  function checkExternalRequiredStatus(course, user) {
    if (!user || user.role !== "student") return { isExternal: false, isExternalRequired: false, nameCollision: false };
    const isOwnCollegeCourse = course.deptId === `${user.collegeId}-col`;
    const isCommon = COMMON_UNIT_IDS.has(course.deptId);
    const isExternal = course.deptId !== user.deptId && !isCommon && !isOwnCollegeCourse;
    const isExternalRequired = isExternal && course.restrictions.isRequiredForOwnDept;
    let nameCollision = false, matchedOwnName = null;

    if (isExternalRequired) {
      const ownDept = DATA.getDepartmentObj(user.deptId);
      const ownNames = ownDept?.ownRequiredNames || [];
      const norm = s => s.replace(/\s+/g, "").replace(/[（(][^）)]*[）)]/g, "");
      for (const n of ownNames) {
        if (n === course.name || norm(n) === norm(course.name)) {
          nameCollision = true;
          matchedOwnName = n;
          break;
        }
      }
    }
    return { isExternal, isExternalRequired, nameCollision, matchedOwnName };
  }

  // 克制配色標籤：只保留主類＋關鍵狀態，避免一排五顏六色
  function getCourseCategoryBadges(course, user) {
    const badges = [];
    const ext = checkExternalRequiredStatus(course, user);
    const primaryTrack = state.auditSelection.selectedTrack || "smartinfo";

    if (ext.isExternalRequired) {
      badges.push(`<span class="tag warn">外系必修・待系辦核准</span>`);
    } else if (course.category === "dept_req" || course.category === "ee_base" || course.category === "college") {
      badges.push(`<span class="tag primary">${course.courseType}</span>`);
    } else if (course.category === "ge") {
      badges.push(`<span class="tag">通識・${course.geDomain || "通識"}</span>`);
    } else if (course.category === "common") {
      badges.push(`<span class="tag">${course.deptId === "pe" ? "體育" : course.deptId === "mt" ? "全民國防" : "共同必修"}</span>`);
    } else if (ext.isExternal || course.category === "free_elec") {
      const lbl = course.deptId === "taica" ? "TAICA 聯盟" : course.deptId === "explore" ? "探索跨域" : "外系選修";
      badges.push(`<span class="tag">${lbl}</span>`);
    } else if (course.category === "prof_elec") {
      if (user?.deptId === "ee-b" && course.trackIds.includes(primaryTrack)) {
        badges.push(`<span class="tag primary">主修・${DATA.EEB_TRACKS[primaryTrack].shortName}</span>`);
      } else if (user?.deptId === "ee-b" && course.trackIds.length > 0) {
        badges.push(`<span class="tag">跨學程・${DATA.EEB_TRACKS[course.trackIds[0]]?.shortName || "跨學程"}</span>`);
      } else {
        badges.push(`<span class="tag">${course.courseType}</span>`);
      }
    }

    if (course.restrictions.minGrade >= 2) badges.push(`<span class="tag danger">大${course.restrictions.minGrade}起擋修</span>`);
    if (course.isEMI) badges.push(`<span class="tag">EMI 全英</span>`);
    if (course.enrolled > course.capacity) badges.push(`<span class="tag danger">超額抽籤</span>`);
    if (course.hasSaturday) badges.push(`<span class="tag">週六</span>`);
    if (course.isUnscheduled) badges.push(`<span class="tag">無固定節次</span>`);
    return badges.join("");
  }

  function evaluateEligibility(course, user) {
    if (!user || user.role === "teacher") {
      return { status: "OK", label: "教師檢視", reasons: [course.restrictions.externalPolicy], canPendingAdd: false };
    }
    const r = course.restrictions;
    const ext = checkExternalRequiredStatus(course, user);
    const blockReasons = [], warnReasons = [];

    if (r.minGrade && user.grade < r.minGrade) {
      blockReasons.push(`年級擋修：本課限大${r.minGrade}（含）以上修習，您目前為大${user.grade}。`);
    }
    if (r.prerequisites && r.prerequisites.length > 0) {
      const done = user.completedCourses || [];
      const miss = r.prerequisites.map((code, i) => (!done.includes(code) ? `${r.prereqNames[i] || code} (${code})` : null)).filter(Boolean);
      if (miss.length > 0) blockReasons.push(`先修擋修：尚未修畢「${miss.join("、")}」。`);
    }
    if (ext.isExternalRequired) {
      if (ext.nameCollision) {
        warnReasons.push(`此為外系必修課，系統已偵測與本系必修《${ext.matchedOwnName}》衝名，依規定不得重複採計（0 學分）。`);
      } else {
        warnReasons.push("此為外系必修課，系統已暫列為『待系辦核准之自由選修』，並確認未與本系必修衝名。");
      }
    }
    if (course.enrolled > course.capacity) {
      warnReasons.push(`登記人數已超額（${course.enrolled}/${course.capacity}），初選將依志願序或系統抽籤決定。`);
    } else if (course.enrolled >= course.capacity) {
      warnReasons.push("目前已額滿，建議先加入收藏或於課表設定落選備援替換。");
    }

    if (blockReasons.length > 0) return { status: "BLOCK", label: "受限擋修", reasons: blockReasons, canPendingAdd: false, ext };
    if (warnReasons.length > 0) return { status: "WARN", label: ext.isExternalRequired ? "待系辦核准" : "提醒", reasons: warnReasons, canPendingAdd: ext.isExternalRequired, ext };
    return { status: "OK", label: "可直接選", reasons: [r.externalPolicy], canPendingAdd: false, ext };
  }

  function computeThreeTierElectives(user, plan) {
    const primaryTrackId = state.auditSelection.selectedTrack || user?.preferredTrack || "smartinfo";
    const trackDef = DATA.EEB_TRACKS[primaryTrackId] || DATA.EEB_TRACKS.smartinfo;
    const otherTrackIds = Object.keys(DATA.EEB_TRACKS).filter(id => id !== primaryTrackId);

    const plannedCourses = (plan?.courseUids || []).map(getCourseByUid).filter(Boolean);
    const completedCodes = new Set(user?.completedCourses || []);

    const coreStatus = trackDef.coreCourses.map(core => ({
      ...core,
      done: completedCodes.has(core.code),
      planned: plannedCourses.some(c => c.code === core.code)
    }));

    const donePrimaryCredits = user?.completedTrackCredits?.[primaryTrackId] || 0;
    const plannedPrimaryCourses = plannedCourses.filter(c => c.deptId === "ee-b" && c.trackIds.includes(primaryTrackId));
    const plannedPrimaryCredits = plannedPrimaryCourses.reduce((s, c) => s + c.credits, 0);

    const doneCrossByTrack = {}, plannedCrossByTrack = {};
    const seenCrossUids = new Set();
    let totalDoneCross = 0, totalPlannedCross = 0;
    for (const tid of otherTrackIds) {
      const dVal = user?.completedTrackCredits?.[tid] || 0;
      const pCourses = plannedCourses.filter(c => c.deptId === "ee-b" && c.trackIds.includes(tid) && !c.trackIds.includes(primaryTrackId));
      const pVal = pCourses.reduce((s, c) => s + c.credits, 0);
      doneCrossByTrack[tid] = dVal;
      plannedCrossByTrack[tid] = { credits: pVal, courses: pCourses };
      totalDoneCross += dVal;
      for (const c of pCourses) {
        if (!seenCrossUids.has(c.uid)) {
          seenCrossUids.add(c.uid);
          totalPlannedCross += c.credits;
        }
      }
    }

    const EXT_CAP = 9;
    const doneExtCredits = user?.completedCreditsByCat?.free_elec || 0;
    const approvedExtElectives = [], pendingExtRequired = [], rejectedCollision = [];

    for (const c of plannedCourses) {
      const ext = checkExternalRequiredStatus(c, user);
      const isCrossUnitFree = c.deptId === "taica" || c.deptId === "explore";
      if (!ext.isExternal && !isCrossUnitFree) continue;
      if (ext.isExternalRequired) {
        if (ext.nameCollision) rejectedCollision.push({ course: c, matchedOwnName: ext.matchedOwnName });
        else pendingExtRequired.push({ course: c });
      } else {
        approvedExtElectives.push({ course: c });
      }
    }

    const approvedPlannedExtCredits = approvedExtElectives.reduce((s, x) => s + x.course.credits, 0);
    const pendingPlannedExtCredits = pendingExtRequired.reduce((s, x) => s + x.course.credits, 0);
    const countableExtTotal = Math.min(EXT_CAP, doneExtCredits + approvedPlannedExtCredits);

    return {
      primaryTrackId, trackDef, coreStatus,
      donePrimaryCredits, plannedPrimaryCredits, primaryMin: trackDef.trackElectiveMin,
      otherTrackIds, doneCrossByTrack, plannedCrossByTrack, totalDoneCross, totalPlannedCross, crossMin: trackDef.crossTrackMin,
      EXT_CAP, doneExtCredits, approvedExtElectives, pendingExtRequired, rejectedCollision,
      approvedPlannedExtCredits, pendingPlannedExtCredits, countableExtTotal
    };
  }

  return {
    state,
    loadState,
    saveState,
    toggleTheme,
    applyThemeToDOM,
    pushUndo,
    undoLastAction,
    applyOverrides,
    restoreCourseSnapshots,
    resetAllDemoData,
    getCurrentUser,
    getTermCourses,
    getCourseByUid,
    getUserPlanStore,
    getActivePlan,
    getUserBookmarks,
    toggleBookmark,
    formatSlotsHuman,
    hasEarlyEight,
    hasEveningClass,
    hasFridayClass,
    hasRemainingSeat,
    findAllConflicts,
    getPlanCredits,
    getMinMaxCredits,
    showToast,
    checkExternalRequiredStatus,
    getCourseCategoryBadges,
    evaluateEligibility,
    computeThreeTierElectives
  };
})();
