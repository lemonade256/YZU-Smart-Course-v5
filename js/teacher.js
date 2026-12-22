// ============================================================================
// YZU Smart Course v5.0 — js/teacher.js
// 教師開課名額管理、系統資料匯出／匯入備份與一鍵重設工具
// ============================================================================

window.YZU_V5 = window.YZU_V5 || {};

window.YZU_V5.TEACHER = (() => {
  const DATA = window.YZU_V5.DATA;
  const ST = window.YZU_V5.STATE;

  function escapeAttr(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderTeacherView() {
    const user = ST.getCurrentUser();
    const notice = document.getElementById("teacherNoticeBox");
    const grid = document.getElementById("teacherCourseGrid");
    const isTeacher = user?.role === "teacher";

    notice.innerHTML = isTeacher
      ? `<div class="notice-bar ok" style="margin:0;">您好，<strong>${user.name}</strong>。調整人數上限、限修年級、Office Hour 或評分比例後將即時同步全校學生端。</div>`
      : `<div class="notice-bar warn" style="margin:0;">目前為學生帳號預覽模式。請於右上角切換為「洪維廷 教授 (t09821)」即可即時編輯開課設定。</div>`;

    const teacherIds = DATA.ACCOUNTS.find(a => a.role === "teacher")?.teachingCourseIds || [];
    const list = ST.state.courses.filter(c => teacherIds.includes(c.uid));

    grid.innerHTML = list.map(c => {
      const syl = DATA.getCourseSyllabus(c);
      return `
        <div class="panel">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:10px;">
            <div>
              <div class="course-code-row"><span class="tag solid">${c.term}・${c.code} ${c.section}</span><span class="tag">${c.credits}學分</span></div>
              <strong style="font-size:15px;">${c.name}</strong>
              <div style="font-size:12px; color:var(--ink-3);">${ST.formatSlotsHuman(c.slots)}｜教室 ${c.room}</div>
            </div>
            <span class="tag ${c.enrolled >= c.capacity ? "danger" : "ok"}">${c.enrolled} / ${c.capacity}</span>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <div class="form-group" style="margin:0;"><label>人數上限</label><input id="tCap_${c.uid}" class="input" type="number" value="${c.capacity}" ${!isTeacher ? "disabled" : ""} /></div>
            <div class="form-group" style="margin:0;"><label>最低年級限制</label><input id="tGrade_${c.uid}" class="input" type="number" min="1" max="4" value="${c.restrictions.minGrade}" ${!isTeacher ? "disabled" : ""} /></div>
          </div>
          <div class="form-group"><label>Office Hour</label><input id="tOh_${c.uid}" class="input" value="${escapeAttr(syl.officeInfo.officeHour)}" ${!isTeacher ? "disabled" : ""} /></div>
          <div class="form-group"><label>評分方式（中文）</label><input id="tGr_${c.uid}" class="input" value="${escapeAttr(syl.gradingZh)}" ${!isTeacher ? "disabled" : ""} /></div>
          <button class="btn btn-primary btn-sm btn-full" ${!isTeacher ? "disabled" : ""} onclick="window.YZU_V5.TEACHER.saveTeacherCourse('${c.uid}')">儲存並同步學生端</button>
        </div>
      `;
    }).join("");
  }

  function saveTeacherCourse(uid) {
    const c = ST.getCourseByUid(uid);
    if (!c) return;
    const cap = Math.max(c.enrolled, parseInt(document.getElementById(`tCap_${uid}`).value, 10) || c.capacity);
    const minGrade = Math.min(4, Math.max(1, parseInt(document.getElementById(`tGrade_${uid}`).value, 10) || 1));
    const oh = document.getElementById(`tOh_${uid}`).value.trim();
    const gr = document.getElementById(`tGr_${uid}`).value.trim();

    c.capacity = cap;
    c.restrictions.minGrade = minGrade;
    if (oh) c.officeHourOverride = oh;
    if (gr) c.gradingOverride = gr;

    ST.state.courseOverrides[uid] = {
      capacity: cap, minGrade, officeHourOverride: c.officeHourOverride, gradingOverride: c.gradingOverride
    };
    ST.saveState();
    ST.showToast(`已更新「${c.term} ${c.code} ${c.section}」並同步學生端。`, "success");
    renderTeacherView();
  }

  // ==================== 資料備份、系統診斷與重設頁面 ====================
  function renderDataToolsView() {
    const el = document.getElementById("dataToolsContainer");
    const c1151 = ST.state.courses.filter(c => c.term === "1151").length;
    const c1152 = ST.state.courses.filter(c => c.term === "1152").length;
    const accCount = DATA.ACCOUNTS.length;
    const undoLen = ST.state.undoStack.length;

    el.innerHTML = `
      <div class="data-tools-grid">
        <div class="panel">
          <div class="panel-header">
            <div>
              <div class="panel-title">資料庫與環境狀態</div>
              <div class="panel-subtitle">元智大學 115 學年度大學部完整資料</div>
            </div>
          </div>
          <div style="font-size:13px; color:var(--ink-2); line-height:1.9;">
            總課程數：<strong>${ST.state.courses.length} 門</strong>（1151 共 ${c1151} 門 ／ 1152 共 ${c1152} 門）<br/>
            內建快速登入帳號：<strong>${accCount} 組</strong>（涵蓋全校六大學院 19 系所與教師）<br/>
            目前顯示模式：<strong>${ST.state.theme === "dark" ? "夜間深色模式" : "日間淺色模式"}</strong><br/>
            可復原歷史步驟：<strong>${undoLen} 步</strong>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <div class="panel-title">課表與收藏備份／還原</div>
              <div class="panel-subtitle">下載本機 JSON 檔案或還原既有備份</div>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <button class="btn btn-primary btn-sm" onclick="window.YZU_V5.TEACHER.exportBackupJSON()">下載個人排課備份 (.json)</button>
            <label class="btn btn-sm" style="text-align:center; cursor:pointer; margin:0;">
              匯入／還原排課備份 (.json)
              <input type="file" accept=".json,application/json" style="display:none;" onchange="window.YZU_V5.TEACHER.importBackupJSON(event)" />
            </label>
            <button class="btn btn-sm" onclick="window.YZU_V5.STATE.toggleTheme()">切換日間／夜間主題</button>
            <button class="btn btn-danger btn-sm" onclick="window.YZU_V5.TEACHER.confirmResetDemo()">重設所有示範資料與課表</button>
          </div>
        </div>
      </div>
    `;
  }

  function exportBackupJSON() {
    const payload = {
      version: "v5.0",
      exportedAt: new Date().toISOString(),
      userTermPlans: ST.state.userTermPlans,
      bookmarks: ST.state.bookmarks,
      auditSelection: ST.state.auditSelection,
      courseOverrides: ST.state.courseOverrides
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yzu_course_planner_v5_backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    ST.showToast("已下載個人排課設定 JSON 備份。", "success");
  }

  function importBackupJSON(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || "{}"));
        if (!data || typeof data !== "object" || (!data.userTermPlans && !data.bookmarks && !data.courseOverrides)) {
          ST.showToast("備份檔格式不符，請選擇由本系統匯出的 JSON 檔。", "error");
          return;
        }
        ST.pushUndo("匯入 JSON 備份還原");
        if (data.userTermPlans && typeof data.userTermPlans === "object") ST.state.userTermPlans = data.userTermPlans;
        if (data.bookmarks && typeof data.bookmarks === "object") ST.state.bookmarks = data.bookmarks;
        if (data.auditSelection && typeof data.auditSelection === "object") {
          ST.state.auditSelection = { ...ST.state.auditSelection, ...data.auditSelection };
        }
        if (data.courseOverrides && typeof data.courseOverrides === "object") {
          ST.restoreCourseSnapshots();
          ST.state.courseOverrides = data.courseOverrides;
          ST.applyOverrides();
        }
        ST.saveState();
        ST.showToast("已成功匯入並還原排課備份。", "success");
        window.YZU_V5.MAIN.refreshCurrentView();
      } catch (e) {
        ST.showToast("無法解析備份檔，請確認檔案未損毀。", "error");
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function confirmResetDemo() {
    ST.resetAllDemoData();
    window.YZU_V5.MAIN.refreshCurrentView();
  }

  return {
    renderTeacherView,
    saveTeacherCourse,
    renderDataToolsView,
    exportBackupJSON,
    importBackupJSON,
    confirmResetDemo
  };
})();