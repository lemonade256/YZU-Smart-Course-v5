// ============================================================================
// YZU Smart Course v5.0 — js/main.js
// 系統啟動、六大學院 21 帳號快速登入、分類導覽列、手機底部導覽、雙語課綱抽屜與事件整合
// ============================================================================

window.YZU_V5 = window.YZU_V5 || {};

window.YZU_V5.MAIN = (() => {
  const DATA = window.YZU_V5.DATA;
  const ST = window.YZU_V5.STATE;
  const CAT = window.YZU_V5.CATALOG;
  const TT = window.YZU_V5.TIMETABLE;
  const AUD = window.YZU_V5.AUDIT;
  const TCH = window.YZU_V5.TEACHER;
  const GDE = window.YZU_V5.GUIDE;

  // 登入頁學院分頁清單
  const LOGIN_COLLEGE_TABS = [
    { id: "cecs", label: "電通學院 (5)" },
    { id: "ci", label: "資訊學院 (4)" },
    { id: "ce", label: "工程學院 (4)" },
    { id: "cm", label: "管理學院 (1)" },
    { id: "chs", label: "人社學院 (5)" },
    { id: "cn", label: "醫護學院 (1)" },
    { id: "faculty", label: "教師 (1)" },
    { id: "ALL", label: "全部顯示 (21)" }
  ];

  // ==================== 登入畫面（全校 21 帳號依學院分頁） ====================
  function renderLoginScreen() {
    const tabsEl = document.getElementById("loginCollegeTabs");
    const gridEl = document.getElementById("quickRoleGrid");
    if (!tabsEl || !gridEl) return;

    tabsEl.innerHTML = LOGIN_COLLEGE_TABS.map(t => `
      <button type="button" class="college-tab-btn ${ST.state.loginCollegeTab === t.id ? "active" : ""}"
        data-col-tab="${t.id}">${t.label}</button>
    `).join("");

    tabsEl.querySelectorAll(".college-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        ST.state.loginCollegeTab = btn.dataset.colTab;
        renderLoginScreen();
      });
    });

    const tab = ST.state.loginCollegeTab;
    const filteredAcc = DATA.ACCOUNTS.filter(acc => {
      if (tab === "ALL") return true;
      if (tab === "faculty") return acc.role === "teacher";
      return acc.role === "student" && acc.collegeId === tab;
    });

    gridEl.innerHTML = filteredAcc.map(acc => {
      const deptLabel = acc.role === "teacher" ? "專任教師" : DATA.getDeptShortName(acc.deptId);
      return `
        <button type="button" class="role-card-btn" data-acc="${acc.id}">
          <div class="role-card-top">
            <span class="tag ${acc.role === "teacher" ? "ok" : "primary"}" style="font-size:10.5px; padding:0 5px;">
              ${acc.role === "teacher" ? "教師" : `大${acc.grade}`}
            </span>
            <span class="role-code">${acc.accountCode}</span>
          </div>
          <div class="role-dept">${deptLabel}</div>
          <div class="role-meta">${acc.name}${acc.role === "student" ? `・${acc.admissionYear}入學` : `・${acc.title}`}</div>
        </button>
      `;
    }).join("");

    gridEl.querySelectorAll(".role-card-btn").forEach(btn => {
      btn.addEventListener("click", () => loginAs(btn.dataset.acc));
    });
  }

  function populateTermSelector() {
    const el = document.getElementById("termSelector");
    if (!el) return;
    el.innerHTML = DATA.TERMS.map(t =>
      `<option value="${t.id}" ${t.id === ST.state.currentTerm ? "selected" : ""}>${t.label}</option>`
    ).join("");
  }

  function loginAs(accountId) {
    const entered = String(accountId || "").trim();
    const matched = DATA.ACCOUNTS.find(a => a.id.toLowerCase() === entered.toLowerCase() || a.accountCode.toLowerCase() === entered.toLowerCase());
    if (!matched) {
      ST.showToast("找不到此示範帳號，請使用登入卡片或輸入有效學號／教師編號。", "error");
      return false;
    }
    ST.state.currentUserId = matched.id;
    const user = ST.getCurrentUser();
    if (user.role === "student") {
      ST.state.auditSelection = {
        collegeId: user.collegeId,
        deptId: user.deptId,
        admissionYear: user.admissionYear,
        grade: user.grade,
        selectedTrack: user.preferredTrack || "smartinfo"
      };
      ST.state.activeGroup = "courses";
      ST.state.activeSubView = "catalog";
    } else {
      ST.state.activeGroup = "manage";
      ST.state.activeSubView = "teacher";
    }
    ST.state.selectedEmptySlot = null;
    ST.state.friendSchedule = null;
    ST.state.currentPage = 1;

    // 預先確保該帳號本學期已有真實零衝堂課表
    if (user.role === "student") ST.getUserPlanStore(user.id, ST.state.currentTerm);

    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("appShell").classList.remove("hidden");

    populateTermSelector();
    CAT.populateDeptFilterDropdown();
    navigate(ST.state.activeGroup, ST.state.activeSubView);
    ST.showToast(`已登入：${user.name}（${user.role === "teacher" ? "教師" : DATA.getDeptShortName(user.deptId)}）`, "success");
    return true;
  }

  function logout() {
    ST.state.currentUserId = null;
    document.getElementById("appShell").classList.add("hidden");
    document.getElementById("loginScreen").classList.remove("hidden");
  }

  function switchTerm(termId) {
    ST.state.currentTerm = termId;
    ST.state.selectedEmptySlot = null;
    ST.state.friendSchedule = null;
    ST.state.aiGeneratedBundles = null;
    ST.state.currentPage = 1;
    CAT.populateDeptFilterDropdown();
    refreshCurrentView();
    const termObj = DATA.TERMS.find(t => t.id === termId);
    ST.showToast(`已切換至 ${termObj.label}（全校 ${ST.getTermCourses().length} 門）`, "default");
  }

  // ==================== 四大主分類＋次級選單導覽（電腦＋手機同步） ====================
  function navigate(group, subView) {
    ST.state.activeGroup = group;
    if (subView) {
      ST.state.activeSubView = subView;
    } else {
      if (group === "courses") ST.state.activeSubView = "catalog";
      else if (group === "timetable") ST.state.activeSubView = "timetable";
      else if (group === "audit") ST.state.activeSubView = "audit";
      else if (group === "manage") ST.state.activeSubView = "teacher";
    }
    refreshCurrentView();
  }

  function renderSubNav() {
    const subBar = document.getElementById("navSubBar");
    const subInner = document.getElementById("navSubInner");
    if (!subBar || !subInner) return;

    const user = ST.getCurrentUser();
    const bmCount = ST.getUserBookmarks(user?.id).map(ST.getCourseByUid).filter(c => c && c.term === ST.state.currentTerm).length;
    const g = ST.state.activeGroup;
    const sv = ST.state.activeSubView;

    if (g === "courses") {
      subBar.classList.remove("hidden");
      subInner.innerHTML = `
        <span class="nav-sub-label">課程選單</span>
        <button class="nav-sub-btn ${sv === "catalog" ? "active" : ""}" onclick="window.YZU_V5.MAIN.navigate('courses', 'catalog')">全校課程總覽 (${ST.getTermCourses().length})</button>
        <button class="nav-sub-btn ${sv === "recommend" ? "active" : ""}" onclick="window.YZU_V5.MAIN.navigate('courses', 'recommend')">偏好推薦與自動排課</button>
        <button class="nav-sub-btn ${sv === "bookmarks" ? "active" : ""}" onclick="window.YZU_V5.MAIN.navigate('courses', 'bookmarks')">稍後再看 (${bmCount})</button>
      `;
    } else if (g === "timetable") {
      subBar.classList.remove("hidden");
      subInner.innerHTML = `
        <span class="nav-sub-label">互動課表工具</span>
        ${TT.TOOL_TABS.map(t => `
          <button class="nav-sub-btn ${ST.state.timetableToolTab === t.id ? "active" : ""}"
            onclick="window.YZU_V5.TIMETABLE.switchToolTab('${t.id}')">${t.label}</button>
        `).join("")}
      `;
    } else if (g === "manage") {
      subBar.classList.remove("hidden");
      subInner.innerHTML = `
        <span class="nav-sub-label">管理與工具</span>
        <button class="nav-sub-btn ${sv === "teacher" ? "active" : ""}" onclick="window.YZU_V5.MAIN.navigate('manage', 'teacher')">教師開課管理</button>
        <button class="nav-sub-btn ${sv === "datatools" ? "active" : ""}" onclick="window.YZU_V5.MAIN.navigate('manage', 'datatools')">資料備份與重設</button>
      `;
    } else {
      subBar.classList.add("hidden");
    }
  }

  function renderTopbar() {
    const user = ST.getCurrentUser();
    if (!user) return;
    const termObj = DATA.TERMS.find(t => t.id === ST.state.currentTerm);
    const termCourses = ST.getTermCourses();

    document.getElementById("termSubtitle").textContent = `${termObj.shortLabel}｜${termObj.status}（全校 ${termCourses.length} 門）`;
    document.getElementById("sideTermHint").textContent = termObj.label;

    // 快速切換全校 21 帳號下拉選單（依學院分組）
    const accSel = document.getElementById("quickAccountSwitch");
    let accHtml = "";
    for (const col of DATA.COLLEGES) {
      const list = DATA.ACCOUNTS.filter(a => a.role === "student" && a.collegeId === col.id);
      if (list.length === 0) continue;
      accHtml += `<optgroup label="${col.shortName}">`;
      for (const a of list) {
        accHtml += `<option value="${a.id}" ${a.id === user.id ? "selected" : ""}>${DATA.getDeptShortName(a.deptId).split(" ")[0]}・${a.name} (大${a.grade})</option>`;
      }
      accHtml += `</optgroup>`;
    }
    accHtml += `<optgroup label="專任教師">`;
    DATA.ACCOUNTS.filter(a => a.role === "teacher").forEach(a => {
      accHtml += `<option value="${a.id}" ${a.id === user.id ? "selected" : ""}>${a.name} (${a.accountCode})</option>`;
    });
    accHtml += `</optgroup>`;
    accSel.innerHTML = accHtml;

    document.getElementById("userChip").innerHTML = `
      <div class="user-avatar">${user.avatar}</div>
      <div class="user-meta-text">
        <strong>${user.name}</strong>
        <span>${user.role === "teacher" ? "教師" : `${DATA.getDeptShortName(user.deptId).split(" ")[0]} 大${user.grade}`}</span>
      </div>
    `;

    const undoBtn = document.getElementById("undoActionBtn");
    if (undoBtn) {
      undoBtn.disabled = ST.state.undoStack.length === 0;
      undoBtn.textContent = ST.state.undoStack.length > 0 ? `復原 (${ST.state.undoStack.length})` : "復原";
    }

    const pill = document.getElementById("creditStatusPill");
    if (user.role === "student") {
      const plan = ST.getActivePlan();
      const cr = ST.getPlanCredits(plan);
      const { min, max } = ST.getMinMaxCredits(user.grade);
      let cls = "ok", txt = `${cr} 學分`;
      if (cr < min) { cls = "warn"; txt = `${cr} 學分（缺${min - cr}）`; }
      else if (cr > max) { cls = "danger"; txt = `${cr} 學分（超修）`; }
      pill.className = `credit-pill ${cls}`;
      pill.innerHTML = `<span class="status-dot ${cls === "ok" ? "ok" : cls === "warn" ? "warn" : "block"}"></span> ${txt}`;
      document.getElementById("timetableCountBadge").textContent = plan ? plan.courseUids.length : 0;
    } else {
      pill.className = "credit-pill ok";
      pill.innerHTML = `<span class="status-dot info"></span> 教師模式`;
      document.getElementById("timetableCountBadge").textContent = "—";
    }
    document.getElementById("catalogCountBadge").textContent = termCourses.length;

    // 主導覽與手機底部導覽高亮狀態
    document.querySelectorAll(".nav-group-btn").forEach(b => b.classList.toggle("active", b.dataset.group === ST.state.activeGroup));
    document.querySelectorAll(".mobile-nav-btn").forEach(b => b.classList.toggle("active", b.dataset.group === ST.state.activeGroup));
    renderSubNav();
  }

  function refreshCurrentView() {
    renderTopbar();
    const sv = ST.state.activeSubView;
    document.querySelectorAll(".view-section").forEach(sec => {
      const show = sec.id === `view-${sv}`;
      sec.classList.toggle("hidden", !show);
      if (show) { sec.classList.remove("reveal-anim"); void sec.offsetWidth; sec.classList.add("reveal-anim"); }
    });

    if (sv === "catalog") CAT.renderCatalogView();
    else if (sv === "bookmarks") CAT.renderBookmarksView();
    else if (sv === "recommend") AUD.renderRecommendView();
    else if (sv === "timetable") TT.renderTimetableView();
    else if (sv === "audit") AUD.renderAuditView();
    else if (sv === "teacher") TCH.renderTeacherView();
    else if (sv === "datatools") TCH.renderDataToolsView();
  }

  // ==================== 選課核心操作（含復原記錄與外系必修黃框） ====================
  function tryAddCourse(uid) {
    const user = ST.getCurrentUser();
    const plan = ST.getActivePlan();
    const course = ST.getCourseByUid(uid);
    if (!plan || !course || plan.courseUids.includes(uid)) return;

    const elig = ST.evaluateEligibility(course, user);
    if (elig.status === "BLOCK") { ST.showToast(elig.reasons[0], "error"); return; }

    const conflicts = ST.findAllConflicts(course, plan.courseUids);
    if (conflicts.length > 0) {
      TT.openConflictSwapModal(course, conflicts, user, plan);
      return;
    }
    commitAddCourse(course, user, plan);
  }

  function commitAddCourse(course, user, plan) {
    const { max } = ST.getMinMaxCredits(user.grade);
    const nextCr = ST.getPlanCredits(plan) + course.credits;
    if (nextCr > max) { ST.showToast(`無法加入：將達 ${nextCr} 學分，超過上限 ${max} 學分。`, "error"); return false; }

    ST.pushUndo(`加選 ${course.code} ${course.name}`);
    plan.courseUids.push(course.uid);
    ST.saveState();

    const ext = ST.checkExternalRequiredStatus(course, user);
    if (ext.isExternalRequired) {
      const box = document.getElementById("externalRequiredToastBox");
      if (box) {
        box.classList.remove("hidden");
        box.innerHTML = `
          <div class="notice-bar warn" style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin:0;">
            <div>
              <strong>外系必修提醒（${course.code} ${course.name}）</strong>：
              ${ext.nameCollision
                ? `此為外系必修課，已偵測與本系必修《${ext.matchedOwnName}》衝名！依規定不得重複採計（0 學分）。`
                : "此為外系必修課，系統已暫列為『待系辦核准之自由選修』，並檢查確認未與本系必修衝名。"
              }
            </div>
            <button class="btn btn-xs" onclick="document.getElementById('externalRequiredToastBox').classList.add('hidden')">關閉</button>
          </div>
        `;
      }
      ST.showToast(`已加選外系必修《${course.name}》並暫列待系辦核准`, "warn");
    } else {
      ST.showToast(`已加入「${course.code} ${course.section} ${course.name}」`, "success");
    }
    refreshCurrentView();
    return true;
  }

  function removeCourseFromPlan(uid) {
    const plan = ST.getActivePlan();
    if (!plan) return;
    const c = ST.getCourseByUid(uid);
    ST.pushUndo(`移除 ${c ? c.name : uid}`);
    plan.courseUids = plan.courseUids.filter(id => id !== uid);
    ST.saveState();
    ST.showToast(`已移除：${c ? `${c.code} ${c.name}` : uid}（可點擊「復原」還原）`, "default");
    refreshCurrentView();
  }

  function addPairedCourses(uid1, uid2) {
    const user = ST.getCurrentUser();
    const plan = ST.getActivePlan();
    const c1 = ST.getCourseByUid(uid1), c2 = ST.getCourseByUid(uid2);
    if (!user || !plan || !c1 || !c2) return;
    const toAdd = [c1, c2].filter((c, i, arr) => !plan.courseUids.includes(c.uid) && arr.findIndex(x => x.uid === c.uid) === i);
    if (toAdd.length === 0) return;

    const { max } = ST.getMinMaxCredits(user.grade);
    const addedCr = toAdd.reduce((s, c) => s + c.credits, 0);
    const nextCr = ST.getPlanCredits(plan) + addedCr;
    if (nextCr > max) {
      ST.showToast(`無法成對加入：將達 ${nextCr} 學分，超過上限 ${max} 學分。`, "error");
      return;
    }

    const simulatedUids = [...plan.courseUids];
    for (const c of toAdd) {
      const elig = ST.evaluateEligibility(c, user);
      if (elig.status === "BLOCK") {
        ST.showToast(`無法成對加入：${elig.reasons[0]}`, "error");
        return;
      }
      if (ST.findAllConflicts(c, simulatedUids).length > 0) {
        ST.showToast(`成對課程「${c.name}」與現有或配對課表衝堂。`, "error");
        return;
      }
      simulatedUids.push(c.uid);
    }

    ST.pushUndo(`成對加選 ${c1.code}＋${c2.code}`);
    toAdd.forEach(c => plan.courseUids.push(c.uid));
    ST.saveState();
    ST.showToast(`已成對同時加選「${c1.code}」與「${c2.code}」`, "success");
    refreshCurrentView();
  }

  function toggleBookmark(uid) {
    ST.toggleBookmark(uid);
    refreshCurrentView();
  }

  // ==================== 雙語課綱側邊抽屜 ====================
  function openSyllabus(uid, lang = ST.state.drawerLang) {
    const c = ST.getCourseByUid(uid);
    if (!c) return;
    ST.state.drawerCourseUid = uid;
    ST.state.drawerLang = lang;
    const user = ST.getCurrentUser();
    const syl = DATA.getCourseSyllabus(c);
    const isEn = lang === "en";
    const activePlan = ST.getActivePlan();
    const inPlan = activePlan ? activePlan.courseUids.includes(c.uid) : false;

    document.getElementById("drawerLangToggle").querySelectorAll("button").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
    document.getElementById("drawerCodeBadges").innerHTML = `<span class="tag solid">${c.term}・${c.code} ${c.section}</span><span class="tag">${c.credits}學分</span>${ST.getCourseCategoryBadges(c, user)}`;
    document.getElementById("drawerTitle").textContent = isEn ? (c.nameEn || c.name) : c.name;
    document.getElementById("drawerSub").textContent = `${c.deptName}｜${c.instructor}｜${ST.formatSlotsHuman(c.slots)}｜教室 ${c.room}`;

    document.getElementById("drawerContent").innerHTML = `
      <div class="syllabus-section">
        <h4>${isEn ? "Course Objectives" : "課程目標與簡介"}</h4>
        <p>${isEn ? syl.objectiveEn : syl.objectiveZh}</p>
      </div>
      <div class="syllabus-section">
        <h4>${isEn ? "Grading Policy & Workload" : "評分方式與負擔度"}</h4>
        <p>${isEn ? syl.gradingEn : syl.gradingZh}</p>
        <div style="margin-top:6px; font-size:12px; color:var(--ink-3);">
          ${isEn ? "Final Exam" : "期末筆試"}：${c.workloadProfile.hasFinalExam ? `${c.workloadProfile.examWeight}%` : (isEn ? "None" : "無")}
          ｜ ${isEn ? "Project" : "專題"}：${c.workloadProfile.hasMajorProject ? `${c.workloadProfile.projectWeight}%` : (isEn ? "None" : "無")}
          ｜ ${isEn ? "Enrolled" : "選課"}：${c.enrolled} / ${c.capacity}
        </div>
      </div>
      <div class="syllabus-section">
        <h4>${isEn ? "18-Week Roadmap" : "十八週教學進度"}</h4>
        <div style="font-size:12.5px; color:var(--ink-2); line-height:1.7;">
          ${(isEn ? syl.weeklyEn : syl.weeklyZh).map(w => `<div>• ${w}</div>`).join("")}
        </div>
      </div>
      <div class="syllabus-section">
        <h4>${isEn ? "Textbook & Micro-Programs" : "參考教材與微學程"}</h4>
        <p>${syl.textbookZh}</p>
        ${(c.microPrograms || []).length > 0 ? `<div style="margin-top:6px; font-size:12px; color:var(--ink-3);">微學程：${c.microPrograms.join(" ／ ")}</div>` : ""}
      </div>
      <div class="syllabus-section">
        <h4>${isEn ? "Office Hour & Contact" : "教師 Office Hour 與聯絡資訊"}</h4>
        <p><strong>Office Hour</strong>：${syl.officeInfo.officeHour}<br/><strong>研究室</strong>：${syl.officeInfo.officeRoom}<br/><strong>Email</strong>：${syl.officeInfo.email}</p>
      </div>
      <div class="syllabus-section">
        <h4>${isEn ? "Eligibility & Policy" : "選課限制與外系採計說明"}</h4>
        <p>${c.restrictions.externalPolicy}</p>
      </div>
      ${user?.role === "student" ? `
        <div style="display:flex; gap:8px; margin-top:4px;">
          <button class="btn btn-sm" style="flex:1;" onclick="window.YZU_V5.MAIN.toggleBookmark('${c.uid}')">收藏／取消收藏</button>
          ${inPlan
            ? `<button class="btn btn-danger btn-sm" style="flex:2;" onclick="window.YZU_V5.MAIN.removeCourseFromPlan('${c.uid}'); window.YZU_V5.MAIN.closeSyllabus();">從目前課表移除</button>`
            : `<button class="btn btn-primary btn-sm" style="flex:2;" onclick="window.YZU_V5.MAIN.closeSyllabus(); window.YZU_V5.MAIN.tryAddCourse('${c.uid}');">加選此課程</button>`
          }
        </div>
      ` : ""}
    `;
    document.getElementById("syllabusDrawer").classList.remove("hidden");
  }

  function closeSyllabus() {
    document.getElementById("syllabusDrawer").classList.add("hidden");
  }

  // ==================== 全域事件綁定與初始化 ====================
  function bindEvents() {
    document.getElementById("manualLoginForm").addEventListener("submit", e => {
      e.preventDefault();
      loginAs(document.getElementById("loginAccount").value);
    });
    document.getElementById("logoutBtn").addEventListener("click", logout);
    document.getElementById("termSelector").addEventListener("change", e => switchTerm(e.target.value));
    document.getElementById("quickAccountSwitch").addEventListener("change", e => loginAs(e.target.value));

    document.querySelectorAll("[data-theme-toggle]").forEach(btn => {
      btn.addEventListener("click", () => { ST.toggleTheme(); if (ST.state.currentUserId) refreshCurrentView(); });
    });
    document.querySelectorAll("[data-open-guide]").forEach(btn => {
      btn.addEventListener("click", () => GDE.openGuide("changes"));
    });
    document.getElementById("undoActionBtn").addEventListener("click", () => {
      if (ST.undoLastAction()) refreshCurrentView();
    });

    // 主導覽與手機底部導覽
    document.querySelectorAll(".nav-group-btn, .mobile-nav-btn").forEach(btn => {
      btn.addEventListener("click", () => navigate(btn.dataset.group));
    });

    // 手機版篩選折疊
    document.getElementById("mobileFilterToggleBtn").addEventListener("click", () => {
      ST.state.mobileFiltersOpen = !ST.state.mobileFiltersOpen;
      CAT.renderCatalogView();
    });

    let searchTimer = null;
    document.getElementById("searchInput").addEventListener("input", e => {
      ST.state.catalogFilters.keyword = e.target.value;
      ST.state.currentPage = 1;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => CAT.renderCatalogView(), 110);
    });

    ["deptFilter", "gradeFilter", "trackFilter", "attrFilter", "eligFilter"].forEach(id => {
      const key = id.replace("Filter", "");
      document.getElementById(id).addEventListener("change", e => {
        ST.state.catalogFilters[key] = e.target.value;
        ST.state.currentPage = 1;
        CAT.renderCatalogView();
      });
    });

    document.getElementById("catalogQuickChips").addEventListener("click", e => {
      const btn = e.target.closest(".chip-btn");
      if (!btn) return;
      const chip = btn.dataset.chip;
      if (chip === "reset") {
        ST.state.catalogFilters = { keyword: "", dept: "ALL", grade: "ALL", track: "ALL", attr: "ALL", elig: "ALL", chips: new Set() };
        ["searchInput", "deptFilter", "gradeFilter", "trackFilter", "attrFilter", "eligFilter"].forEach(id => {
          document.getElementById(id).value = id === "searchInput" ? "" : "ALL";
        });
        document.querySelectorAll("#catalogQuickChips .chip-btn").forEach(b => b.classList.remove("active"));
      } else {
        if (ST.state.catalogFilters.chips.has(chip)) { ST.state.catalogFilters.chips.delete(chip); btn.classList.remove("active"); }
        else { ST.state.catalogFilters.chips.add(chip); btn.classList.add("active"); }
      }
      ST.state.currentPage = 1;
      CAT.renderCatalogView();
    });

    // 互動課表工具列按鈕
    document.getElementById("exportPngBtn").addEventListener("click", TT.exportTimetablePNG);
    document.getElementById("toggleEveningBtn").addEventListener("click", () => { ST.state.showEveningRows = !ST.state.showEveningRows; TT.renderTimetableView(); });
    document.getElementById("mobileModeToggleBtn").addEventListener("click", () => {
      TT.setMobileMode(ST.state.mobileTimetableMode === "day" ? "grid" : "day");
    });
    document.getElementById("addPlanBtn").addEventListener("click", () => TT.addNewPlan(false));
    document.getElementById("clonePlanBtn").addEventListener("click", () => TT.addNewPlan(true));
    document.getElementById("clearPlanBtn").addEventListener("click", TT.clearActivePlan);

    // 畢業審核下拉選單
    ["auditCollegeSelect", "auditDeptSelect", "auditYearSelect", "auditGradeSelect"].forEach(id => {
      document.getElementById(id).addEventListener("change", () => {
        ST.state.auditSelection.collegeId = document.getElementById("auditCollegeSelect").value;
        ST.state.auditSelection.deptId = document.getElementById("auditDeptSelect").value;
        ST.state.auditSelection.admissionYear = parseInt(document.getElementById("auditYearSelect").value, 10);
        ST.state.auditSelection.grade = parseInt(document.getElementById("auditGradeSelect").value, 10);
        ST.saveState();
        AUD.renderAuditView();
      });
    });

    // 偏好推薦
    document.getElementById("aiRunBtn").addEventListener("click", AUD.renderRecommendView);
    document.getElementById("aiKeywordInput").addEventListener("keydown", e => { if (e.key === "Enter") AUD.renderRecommendView(); });
    document.getElementById("aiAutoPlanBtn").addEventListener("click", AUD.generateAutoSchedules);
    document.getElementById("aiPrefGroup").addEventListener("click", e => {
      const btn = e.target.closest(".pref-toggle");
      if (!btn) return;
      const p = btn.dataset.pref;
      if (ST.state.aiPrefs.has(p)) { ST.state.aiPrefs.delete(p); btn.classList.remove("active"); }
      else { ST.state.aiPrefs.add(p); btn.classList.add("active"); }
      AUD.renderRecommendView();
    });

    // 彈窗與抽屜關閉
    document.getElementById("closeSwapModalBtn").addEventListener("click", TT.closeConflictSwapModal);
    document.getElementById("conflictSwapModal").addEventListener("click", e => { if (e.target.id === "conflictSwapModal") TT.closeConflictSwapModal(); });
    document.getElementById("closeGuideBtn").addEventListener("click", GDE.closeGuide);
    document.getElementById("guideModal").addEventListener("click", e => { if (e.target.id === "guideModal") GDE.closeGuide(); });
    document.getElementById("closeDrawerBtn").addEventListener("click", closeSyllabus);
    document.getElementById("syllabusDrawer").addEventListener("click", e => { if (e.target.id === "syllabusDrawer") closeSyllabus(); });
    document.getElementById("drawerLangToggle").addEventListener("click", e => {
      const b = e.target.closest("button");
      if (b && ST.state.drawerCourseUid) openSyllabus(ST.state.drawerCourseUid, b.dataset.lang);
    });
  }

  function init() {
    ST.loadState();
    renderLoginScreen();
    bindEvents();
    GDE.bindGlobalShortcuts();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", init);
  }

  return {
    navigate,
    renderSubNav,
    refreshCurrentView,
    tryAddCourse,
    commitAddCourse,
    removeCourseFromPlan,
    addPairedCourses,
    toggleBookmark,
    openSyllabus,
    closeSyllabus,
    loginAs
  };
})();
