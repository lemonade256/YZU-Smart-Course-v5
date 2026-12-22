// ============================================================================
// YZU Smart Course v5.0 — js/timetable.js
// 互動週課表、手機單日條列檢視、五大分類工具分頁、衝堂一鍵換班與 PNG 桌布匯出
// ============================================================================

window.YZU_V5 = window.YZU_V5 || {};

window.YZU_V5.TIMETABLE = (() => {
  const DATA = window.YZU_V5.DATA;
  const ST = window.YZU_V5.STATE;

  const TOOL_TABS = [
    { id: "empty", label: "空堂補課" },
    { id: "radar", label: "避雷雷達" },
    { id: "fallback", label: "落選備援" },
    { id: "share", label: "分享與比對" },
    { id: "compare", label: "多方案比較" }
  ];

  function switchToolTab(tabId) {
    ST.state.timetableToolTab = tabId;
    renderTimetableView();
    window.YZU_V5.MAIN.renderSubNav();
  }

  function setMobileMode(mode) {
    ST.state.mobileTimetableMode = mode;
    renderTimetableView();
  }

  function selectMobileDay(dayId) {
    ST.state.mobileDaySelected = dayId;
    renderTimetableView();
  }

  function renderTimetableView() {
    const user = ST.getCurrentUser();
    if (!user || user.role !== "student") {
      document.getElementById("timetableGrid").innerHTML = `<tr><td style="padding:28px; text-align:center;">目前為教師身分，請切換任一學生系所帳號以編輯互動課表。</td></tr>`;
      return;
    }

    const store = ST.getUserPlanStore(user.id, ST.state.currentTerm);
    const activePlan = ST.getActivePlan();
    const courses = activePlan.courseUids.map(ST.getCourseByUid).filter(Boolean);
    const cr = ST.getPlanCredits(activePlan);
    const { min, max } = ST.getMinMaxCredits(user.grade);

    // 方案切換器
    document.getElementById("mainPlanSwitcher").innerHTML = store.plans.map(p => `
      <span style="display:inline-flex; align-items:center; gap:3px;">
        <button class="plan-pill ${p.id === activePlan.id ? "active" : ""}" onclick="window.YZU_V5.TIMETABLE.selectPlan('${p.id}')">
          ${p.name} (${ST.getPlanCredits(p)}學分)
        </button>
        ${store.plans.length > 1 ? `<button class="btn btn-xs" onclick="window.YZU_V5.TIMETABLE.deletePlan('${p.id}')">刪</button>` : ""}
      </span>
    `).join("");

    const alertBox = document.getElementById("timetableAlertBox");
    if (cr < min) alertBox.innerHTML = `<span class="tag warn"><span class="status-dot warn"></span> 低於最低 ${min} 學分（尚缺 ${min - cr}）</span>`;
    else if (cr > max) alertBox.innerHTML = `<span class="tag danger"><span class="status-dot block"></span> 超過上限 ${max} 學分</span>`;
    else alertBox.innerHTML = `<span class="tag ok"><span class="status-dot ok"></span> 學分合規（${cr} 學分）</span>`;

    document.getElementById("capturePlanHeading").textContent = `${ST.state.currentTerm}｜${activePlan.name}（${cr} 學分）`;
    document.getElementById("toggleEveningBtn").textContent = ST.state.showEveningRows ? "收合夜間節次" : "展開夜間 11-13 節";

    // 手機檢視模式切換按鈕
    const modeBtn = document.getElementById("mobileModeToggleBtn");
    if (modeBtn) {
      modeBtn.textContent = ST.state.mobileTimetableMode === "day" ? "切換週格檢視" : "手機單日條列";
    }

    const hasEveningCourse = courses.some(ST.hasEveningClass);
    const visiblePeriods = (ST.state.showEveningRows || hasEveningCourse) ? DATA.PERIODS : DATA.PERIODS.slice(0, 10);

    const friendCourses = (ST.state.friendSchedule && ST.state.friendSchedule.term === ST.state.currentTerm)
      ? ST.state.friendSchedule.courseUids.map(ST.getCourseByUid).filter(Boolean)
      : [];
    const friendCodeSet = new Set(friendCourses.map(c => c.uid));
    document.getElementById("friendCompareBadge").classList.toggle("hidden", friendCourses.length === 0);

    // 建置週一～週五網格
    const cellMap = {};
    courses.forEach(c => {
      c.slots.forEach(s => {
        if (s.day < 1 || s.day > 5) return;
        const sorted = [...s.periods].sort((a, b) => a - b);
        let i = 0;
        while (i < sorted.length) {
          let span = 1;
          while (i + span < sorted.length && sorted[i + span] === sorted[i] + span) span++;
          cellMap[`${s.day}-${sorted[i]}`] = { course: c, rowSpan: span, isHead: true };
          for (let k = 1; k < span; k++) cellMap[`${s.day}-${sorted[i + k]}`] = { course: c, isHead: false };
          i += span;
        }
      });
    });

    const friendSlotMap = {};
    friendCourses.forEach(fc => {
      fc.slots.forEach(s => {
        if (s.day >= 1 && s.day <= 5) s.periods.forEach(p => { friendSlotMap[`${s.day}-${p}`] = fc; });
      });
    });

    let html = `<thead><tr><th>節次／時間</th>${DATA.DAYS.map(d => `<th>${d.name}</th>`).join("")}</tr></thead><tbody>`;
    for (const p of visiblePeriods) {
      html += `<tr><td class="period-cell ${p.isLunch ? "lunch-row" : ""}"><strong>${p.label}</strong>${p.time}${p.isLunch ? "<br/>午休" : ""}</td>`;
      for (const d of DATA.DAYS) {
        const key = `${d.id}-${p.num}`;
        const cell = cellMap[key];
        if (cell) {
          if (!cell.isHead) continue;
          const c = cell.course;
          const ext = ST.checkExternalRequiredStatus(c, user);
          const blockCat = ext.isExternalRequired ? "cat-pending_ext" : `cat-${c.category}`;
          const isShared = friendCodeSet.has(c.uid);
          html += `
            <td rowspan="${cell.rowSpan}">
              <div class="slot-block ${blockCat} ${isShared ? "shared-with-friend" : ""}" onclick="window.YZU_V5.MAIN.openSyllabus('${c.uid}', 'zh')">
                <div>
                  <div class="slot-title">${c.name}</div>
                  <div class="slot-meta">${c.code} ${c.section}・${c.room}</div>
                  ${isShared ? `<span class="slot-tag-mini">共同修課</span>` : ""}
                  ${ext.isExternalRequired ? `<span class="slot-tag-mini">待系辦核准</span>` : ""}
                </div>
                <div class="slot-meta">${c.credits}學分</div>
              </div>
            </td>
          `;
        } else {
          const isSelectedEmpty = ST.state.selectedEmptySlot && ST.state.selectedEmptySlot.day === d.id && ST.state.selectedEmptySlot.period === p.num;
          const fCourse = friendSlotMap[key];
          let cls = "empty-slot-btn", inner = "+ 空堂";
          if (isSelectedEmpty) { cls += " active-empty"; inner = "已選空堂"; }
          else if (friendCourses.length > 0 && !fCourse && !p.isLunch) { cls += " shared-free"; inner = "共同空堂"; }
          else if (fCourse) { cls += " friend-only"; inner = `好友：${fCourse.name.slice(0, 6)}`; }
          html += `<td><button type="button" class="${cls}" onclick="window.YZU_V5.TIMETABLE.selectEmptySlot(${d.id}, ${p.num})">${inner}</button></td>`;
        }
      }
      html += `</tr>`;
    }
    html += `</tbody>`;
    document.getElementById("timetableGrid").innerHTML = html;

    // 手機單日條列檢視渲染
    const wrapEl = document.getElementById("timetableGridWrap");
    const mobileDayEl = document.getElementById("mobileDayView");
    if (wrapEl && mobileDayEl) {
      const isDayMode = ST.state.mobileTimetableMode === "day";
      wrapEl.classList.toggle("is-hidden-mobile", isDayMode);
      mobileDayEl.classList.toggle("is-active-mode", isDayMode);
      renderMobileDayView(mobileDayEl, visiblePeriods, cellMap, user);
    }

    // 無固定節次／週六托盤
    const unscheduledCourses = courses.filter(c => c.isUnscheduled || c.hasSaturday);
    const trayEl = document.getElementById("unscheduledTray");
    if (unscheduledCourses.length > 0) {
      trayEl.classList.remove("hidden");
      trayEl.innerHTML = `
        <div class="unscheduled-tray-title">無固定週一至週五節次之已選課程（專題／實習／週六）</div>
        <div class="unscheduled-list">
          ${unscheduledCourses.map(c => `
            <div class="unscheduled-chip" onclick="window.YZU_V5.MAIN.openSyllabus('${c.uid}', 'zh')">
              <strong>${c.code} ${c.section}</strong>
              <span>${c.name}（${c.credits}學分・${c.hasSaturday ? ST.formatSlotsHuman(c.slots) : "彈性指導"}）</span>
              <button class="btn btn-xs" onclick="event.stopPropagation(); window.YZU_V5.MAIN.removeCourseFromPlan('${c.uid}')">移除</button>
            </div>
          `).join("")}
        </div>
      `;
    } else {
      trayEl.classList.add("hidden");
    }

    // 右側五大分類工具切換列
    const toolTabsEl = document.getElementById("timetableToolTabs");
    toolTabsEl.innerHTML = TOOL_TABS.map(t => `
      <button type="button" class="tool-tab-btn ${ST.state.timetableToolTab === t.id ? "active" : ""}"
        onclick="window.YZU_V5.TIMETABLE.switchToolTab('${t.id}')">${t.label}</button>
    `).join("");

    // 依目前選取的工具分頁渲染單一乾淨面板（不再堆成超長側欄）
    const bodyEl = document.getElementById("timetableToolPanelBody");
    bodyEl.className = "reveal-anim";
    const tab = ST.state.timetableToolTab;
    if (tab === "empty") bodyEl.innerHTML = buildEmptySlotFinderHTML(user, activePlan);
    else if (tab === "radar") bodyEl.innerHTML = buildHealthRadarHTML(courses);
    else if (tab === "fallback") bodyEl.innerHTML = buildFallbackRulesHTML(user, activePlan);
    else if (tab === "share") bodyEl.innerHTML = buildShareCompareHTML(activePlan, friendCourses);
    else if (tab === "compare") bodyEl.innerHTML = buildPlanCompareHTML(store, activePlan, user);
  }

  function renderMobileDayView(el, visiblePeriods, cellMap, user) {
    const selDay = ST.state.mobileDaySelected || 1;
    const tabsHtml = `
      <div class="mobile-day-tabs">
        ${DATA.DAYS.map(d => `
          <button type="button" class="mobile-day-tab ${d.id === selDay ? "active" : ""}"
            onclick="window.YZU_V5.TIMETABLE.selectMobileDay(${d.id})">${d.name}</button>
        `).join("")}
      </div>
    `;
    const rows = visiblePeriods.map(p => {
      const cell = cellMap[`${selDay}-${p.num}`];
      if (cell) {
        const c = cell.course;
        return `
          <div class="mini-course-item" style="border-left:3px solid var(--accent);" onclick="window.YZU_V5.MAIN.openSyllabus('${c.uid}', 'zh')">
            <div>
              <strong>${p.label}（${p.time}）</strong>
              <div>${c.code} ${c.section} ${c.name}｜${c.room}</div>
            </div>
            <span class="tag">${c.credits}學分</span>
          </div>
        `;
      }
      return `
        <div class="mini-course-item">
          <div style="color:var(--ink-3);"><strong>${p.label}</strong> ${p.time}${p.isLunch ? "（午休）" : "（空堂）"}</div>
          <button class="btn btn-xs" onclick="window.YZU_V5.TIMETABLE.selectEmptySlot(${selDay}, ${p.num})">補課</button>
        </div>
      `;
    }).join("");
    el.innerHTML = tabsHtml + rows;
  }

  // ==================== 1. 空堂反向補課 ====================
  function selectEmptySlot(day, period) {
    ST.state.selectedEmptySlot = { day, period };
    ST.state.timetableToolTab = "empty";
    renderTimetableView();
    window.YZU_V5.MAIN.renderSubNav();
    // 手機版自動捲動至工具區方便檢視
    if (typeof window !== "undefined" && window.innerWidth <= 1140) {
      document.getElementById("timetableToolCard")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function clearEmptySlotSelection() {
    ST.state.selectedEmptySlot = null;
    renderTimetableView();
  }

  function buildEmptySlotFinderHTML(user, activePlan) {
    if (!ST.state.selectedEmptySlot) {
      return `
        <div class="panel-title" style="font-size:14.5px; margin-bottom:4px;">空堂即時補課推薦</div>
        <div class="panel-subtitle" style="margin-bottom:10px;">點擊左側週課表任一空白格子（或手機單日模式的「補課」按鈕）即可觸發。</div>
        <div class="notice-bar info" style="margin:0;">
          操作方式：直接點擊週課表空白時段，系統立即從全校 ${ST.getTermCourses().length} 門課中排除擋修、衝堂與額滿課程，並依您最缺的畢業學分領域排序推薦。
        </div>
      `;
    }

    const { day, period } = ST.state.selectedEmptySlot;
    const dayObj = DATA.DAYS.find(d => d.id === day);
    const pCode = String(period).padStart(2, "0");
    const primaryTrack = ST.state.auditSelection.selectedTrack || "smartinfo";

    const candidates = ST.getTermCourses()
      .filter(c => {
        if (activePlan.courseUids.includes(c.uid)) return false;
        if (!c.slots.some(s => s.day === day && s.periods.includes(period))) return false;
        if (!ST.hasRemainingSeat(c)) return false;
        if (ST.evaluateEligibility(c, user).status === "BLOCK") return false;
        if (ST.findAllConflicts(c, activePlan.courseUids).length > 0) return false;
        return true;
      })
      .map(c => {
        let score = 0, needTag = "自由選修補足";
        if (c.deptId === user.deptId) { score += 18; needTag = "本系課程"; }
        if (c.category === "ge") { score += 32; needTag = `通識・${c.geDomain}`; }
        else if (c.category === "common" && c.credits > 0) { score += 26; needTag = "共同必修"; }
        else if (user.deptId === "ee-b" && c.trackIds.some(t => t !== primaryTrack)) { score += 30; needTag = "跨學程選修"; }
        else if (user.deptId === "ee-b" && c.trackIds.includes(primaryTrack)) { score += 24; needTag = "主修學程"; }
        else if (c.deptId === "taica" || c.deptId === "explore") { score += 16; needTag = "跨域／AI聯盟"; }
        if (!c.workloadProfile.hasFinalExam) score += 4;
        return { course: c, score, needTag };
      })
      .sort((a, b) => b.score - a.score);

    const header = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
        <div>
          <div class="panel-title" style="font-size:14.5px;">已鎖定：${dayObj.name} 第${pCode}節（${day}${pCode}）</div>
          <div class="panel-subtitle">全校共 ${candidates.length} 門不衝堂且有餘額之可選課程</div>
        </div>
        <button class="btn btn-xs" onclick="window.YZU_V5.TIMETABLE.clearEmptySlotSelection()">清除選取</button>
      </div>
    `;

    if (candidates.length === 0) {
      return header + `<div class="notice-bar warn" style="margin:0;">此時段目前全校無完全不衝堂且尚有餘額的課程，請改點其他空堂。</div>`;
    }

    return header + candidates.slice(0, 8).map(item => {
      const c = item.course;
      return `
        <div class="mini-course-item" style="flex-direction:column; align-items:stretch; gap:5px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div>
              <span class="tag primary" style="font-size:10.5px;">${item.needTag}</span>
              <strong style="margin-left:4px;">${c.code} ${c.section} ${c.name}</strong>
            </div>
            <button class="btn btn-primary btn-xs" onclick="window.YZU_V5.MAIN.tryAddCourse('${c.uid}')">塞入空堂</button>
          </div>
          <div style="font-size:11.5px; color:var(--ink-3);">
            ${c.deptName}｜${c.credits}學分｜${ST.formatSlotsHuman(c.slots)}｜餘 ${c.capacity - c.enrolled} 名額
          </div>
        </div>
      `;
    }).join("");
  }

  // ==================== 2. 課表體感避雷雷達圖（支援夜間深色模式） ====================
  function buildHealthRadarHTML(courses) {
    const earlyDays = new Set();
    let lunchEatenDays = 0, maxStreak = 0, totalHours = 0;

    for (const d of DATA.DAYS) {
      const periodsToday = new Set();
      courses.forEach(c => c.slots.forEach(s => { if (s.day === d.id) s.periods.forEach(p => periodsToday.add(p)); }));
      totalHours += periodsToday.size;
      if (periodsToday.has(1)) earlyDays.add(d.id);
      if (periodsToday.has(5)) lunchEatenDays++;
      const arr = [...periodsToday].sort((a, b) => a - b);
      let streak = arr.length > 0 ? 1 : 0;
      for (let i = 1; i < arr.length; i++) {
        if (arr[i] === arr[i - 1] + 1) streak++;
        else { maxStreak = Math.max(maxStreak, streak); streak = 1; }
      }
      maxStreak = Math.max(maxStreak, streak);
    }

    const totalCourses = courses.length || 1;
    const examCourses = courses.filter(c => c.workloadProfile.hasFinalExam).length;
    const projCourses = courses.filter(c => c.workloadProfile.hasMajorProject).length;
    const lightCourses = courses.filter(c => !c.workloadProfile.hasFinalExam && !c.workloadProfile.hasMajorProject).length;

    const axes = [
      { label: "早八壓力", value: Math.min(100, earlyDays.size * 28) },
      { label: "連堂疲勞", value: Math.min(100, Math.max(0, (maxStreak - 1) * 20)) },
      { label: "筆試壓力", value: Math.min(100, Math.round((examCourses / totalCourses) * 110)) },
      { label: "專題負荷", value: Math.min(100, projCourses * 26) },
      { label: "總時數", value: Math.min(100, Math.round((totalHours / 25) * 100)) }
    ];

    const avgStress = axes.reduce((s, a) => s + a.value, 0) / axes.length;
    let grade = "A（極舒適）", tagCls = "ok";
    if (avgStress >= 68) { grade = "D（高壓警示）"; tagCls = "danger"; }
    else if (avgStress >= 50) { grade = "C（偏重負擔）"; tagCls = "warn"; }
    else if (avgStress >= 32) { grade = "B（適中均衡）"; tagCls = "ok"; }

    const cx = 98, cy = 96, maxR = 64;
    const angleFor = idx => (-Math.PI / 2) + (idx * 2 * Math.PI / axes.length);
    const pointStr = ratios => ratios.map((r, i) => {
      const a = angleFor(i);
      return `${(cx + Math.cos(a) * maxR * r).toFixed(1)},${(cy + Math.sin(a) * maxR * r).toFixed(1)}`;
    }).join(" ");

    const gridPolys = [0.25, 0.5, 0.75, 1].map(lvl =>
      `<polygon points="${pointStr(axes.map(() => lvl))}" fill="none" stroke="var(--radar-grid)" stroke-width="1" />`
    ).join("");
    const axisLines = axes.map((ax, i) => {
      const a = angleFor(i);
      const x2 = (cx + Math.cos(a) * maxR).toFixed(1), y2 = (cy + Math.sin(a) * maxR).toFixed(1);
      const lx = (cx + Math.cos(a) * (maxR + 17)).toFixed(1), ly = (cy + Math.sin(a) * (maxR + 14)).toFixed(1);
      return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="var(--radar-grid)" stroke-width="1" />
        <text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" font-size="10" font-weight="700" fill="var(--radar-label)">${ax.label}</text>`;
    }).join("");
    const dataPoly = `<polygon points="${pointStr(axes.map(a => Math.max(0.12, a.value / 100)))}" fill="var(--radar-fill)" stroke="var(--radar-stroke)" stroke-width="2" />`;

    const examPct = Math.round((examCourses / totalCourses) * 100);
    const projPct = Math.round((projCourses / totalCourses) * 100);
    const otherPct = Math.max(0, 100 - examPct - projPct);

    const warnings = [];
    if (earlyDays.size >= 3) warnings.push(`每週共有 ${earlyDays.size} 天早八（08:10）。`);
    if (maxStreak >= 4) warnings.push(`單日最長連續上課 ${maxStreak} 節，建議預留休息空檔。`);
    if (lunchEatenDays > 0) warnings.push(`共有 ${lunchEatenDays} 天排入第 05 節午休時段。`);
    if (projCourses >= 3) warnings.push(`同時修習 ${projCourses} 門大型專題／實驗課，期末壓力偏高。`);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
        <div class="panel-title" style="font-size:14.5px;">課表體感與負擔評估</div>
        <span class="tag ${tagCls}">評級：${grade}</span>
      </div>
      <div class="radar-box">
        <svg viewBox="0 0 196 192" width="196" height="192" style="display:block; margin:0 auto;">
          ${gridPolys}${axisLines}${dataPoly}
        </svg>
        <div class="metric-grid-2">
          <div class="metric-tile"><div class="m-label">每週早八</div><div class="m-val">${earlyDays.size} 天</div><div class="m-sub">第 01 節</div></div>
          <div class="metric-tile"><div class="m-label">最長連堂</div><div class="m-val">${maxStreak} 節</div><div class="m-sub">${lunchEatenDays > 0 ? `吃午休 ${lunchEatenDays} 天` : "保留午休"}</div></div>
          <div class="metric-tile"><div class="m-label">期末筆試</div><div class="m-val">${examCourses} 門</div><div class="m-sub">考試週</div></div>
          <div class="metric-tile"><div class="m-label">專題實作</div><div class="m-val">${projCourses} 門</div><div class="m-sub">專題／實驗</div></div>
        </div>
      </div>
      <div class="pressure-bar-wrap">
        <div style="font-size:11.5px; color:var(--ink-2);">期末壓力：筆試 ${examCourses} 門 ／ 專題 ${projCourses} 門 ／ 報告 ${lightCourses} 門</div>
        <div class="pressure-bar">
          <div class="p-exam" style="width:${examPct}%;"></div>
          <div class="p-proj" style="width:${projPct}%;"></div>
          <div class="p-other" style="width:${otherPct}%;"></div>
        </div>
      </div>
      ${warnings.length > 0
        ? `<div class="notice-bar warn" style="margin:10px 0 0;">${warnings.join("<br/>")}</div>`
        : `<div class="notice-bar ok" style="margin:10px 0 0;">課表節奏均衡：早八、連堂與期末專題壓力皆在健康範圍內。</div>`
      }
    `;
  }

  // ==================== 3. 精細版落選備援替換 ====================
  function buildFallbackRulesHTML(user, activePlan) {
    const rules = activePlan.fallbackRules || [];
    const currentCourses = activePlan.courseUids.map(ST.getCourseByUid).filter(Boolean);

    const rulesHtml = rules.map(rule => {
      const target = ST.getCourseByUid(rule.targetUid);
      const reps = rule.replacementUids.map(ST.getCourseByUid).filter(Boolean);
      if (!target || reps.length === 0) return "";
      const repCredits = reps.reduce((s, c) => s + c.credits, 0);
      return `
        <div class="fallback-rule-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="tag ${rule.applied ? "ok" : "warn"}">${rule.applied ? "已套用備援" : "備援待命中"}</span>
            <div style="display:flex; gap:5px;">
              ${!rule.applied
                ? `<button class="btn btn-warn btn-xs" onclick="window.YZU_V5.TIMETABLE.toggleFallbackRule('${rule.id}', true)">模擬落選・執行替換</button>`
                : `<button class="btn btn-xs" onclick="window.YZU_V5.TIMETABLE.toggleFallbackRule('${rule.id}', false)">還原原課</button>`
              }
              <button class="btn btn-xs" onclick="window.YZU_V5.TIMETABLE.deleteFallbackRule('${rule.id}')">刪除</button>
            </div>
          </div>
          <div style="font-size:12.8px; margin-top:6px;">
            <strong>目標課</strong>：${target.code} ${target.section} ${target.name}（${target.credits}學分・${ST.formatSlotsHuman(target.slots)}）
          </div>
          <div class="fallback-arrow">若落選則自動替換為以下 ${reps.length} 門（共 ${repCredits} 學分）：</div>
          ${reps.map(rc => `
            <div style="font-size:12px; color:var(--ink-2); margin-bottom:2px;">
              • <strong>${rc.code} ${rc.section} ${rc.name}</strong>（${rc.credits}學分・${ST.formatSlotsHuman(rc.slots)}）
              ${rc.restrictions.minGrade >= 2 ? `<span class="tag danger" style="font-size:10px; padding:0 4px;">大${rc.restrictions.minGrade}起擋修</span>` : ""}
            </div>
          `).join("")}
        </div>
      `;
    }).join("");

    const candidateRepl = ST.getTermCourses().filter(c =>
      !activePlan.courseUids.includes(c.uid) &&
      ST.evaluateEligibility(c, user).status !== "BLOCK" &&
      (c.category === "common" || c.category === "ge" || c.deptId === user.deptId || c.deptId === "explore") &&
      c.credits > 0
    ).slice(0, 60);

    return `
      <div class="panel-title" style="font-size:14.5px; margin-bottom:4px;">精細版落選備援替換</div>
      <div class="panel-subtitle" style="margin-bottom:10px;">設定單門熱門 3 節選修若沒上，可一鍵替換為「2 節經典選讀＋2 節主題式英文」等組合。</div>
      ${rulesHtml || `<div style="font-size:12.5px; color:var(--ink-3); margin-bottom:10px;">此方案尚未設定落選備援規則。</div>`}
      <div style="padding-top:10px; border-top:1px solid var(--border);">
        <div style="font-size:12.5px; font-weight:700; margin-bottom:7px;">新增落選備援規則</div>
        <div class="form-group" style="margin-bottom:7px;">
          <label>1. 可能落選的目標課程</label>
          <select id="fbTargetSelect" class="select" style="font-size:12.5px;">
            ${currentCourses.map(c => `<option value="${c.uid}">${c.code} ${c.section} ${c.name} (${c.credits}學分)</option>`).join("")}
          </select>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:8px;">
          <div>
            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">2. 替代課 A</label>
            <select id="fbRep1Select" class="select" style="font-size:12px;">
              ${candidateRepl.map(c => `<option value="${c.uid}">${c.code} ${c.name} (${c.credits}學分)</option>`).join("")}
            </select>
          </div>
          <div>
            <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">3. 替代課 B（可選）</label>
            <select id="fbRep2Select" class="select" style="font-size:12px;">
              <option value="">（僅單門替代）</option>
              ${candidateRepl.map(c => `<option value="${c.uid}">${c.code} ${c.name} (${c.credits}學分)</option>`).join("")}
            </select>
          </div>
        </div>
        <button class="btn btn-full btn-sm" onclick="window.YZU_V5.TIMETABLE.createFallbackRule()">儲存備援規則</button>
      </div>
    `;
  }

  function createFallbackRule() {
    const plan = ST.getActivePlan();
    const targetUid = document.getElementById("fbTargetSelect")?.value;
    const r1 = document.getElementById("fbRep1Select")?.value;
    const r2 = document.getElementById("fbRep2Select")?.value;
    if (!plan || !targetUid || !r1) return;
    ST.pushUndo("新增落選備援規則");
    plan.fallbackRules.push({ id: `fb-${Date.now()}`, targetUid, replacementUids: [r1, ...(r2 && r2 !== r1 ? [r2] : [])], applied: false });
    ST.saveState();
    ST.showToast("已儲存落選替換規則。", "success");
    renderTimetableView();
  }

  function toggleFallbackRule(ruleId, applyNow) {
    const user = ST.getCurrentUser();
    const plan = ST.getActivePlan();
    const rule = (plan?.fallbackRules || []).find(r => r.id === ruleId);
    if (!rule) return;

    if (applyNow) {
      const base = plan.courseUids.filter(id => id !== rule.targetUid);
      for (const repUid of rule.replacementUids) {
        const rep = ST.getCourseByUid(repUid);
        if (!rep) continue;
        if (ST.evaluateEligibility(rep, user).status === "BLOCK") {
          ST.showToast(`無法套用：${rep.name} 受擋修限制（大${rep.restrictions.minGrade}起可修）。`, "error");
          return;
        }
        if (ST.findAllConflicts(rep, base).length > 0) {
          ST.showToast(`無法套用：${rep.name} 與現有課表衝堂。`, "error");
          return;
        }
        base.push(repUid);
      }
      ST.pushUndo("套用落選備援替換");
      plan.courseUids = base;
      rule.applied = true;
      ST.showToast("已模擬落選並自動完成替代課程組合替換。", "warn");
    } else {
      ST.pushUndo("還原原選修課程");
      const repSet = new Set(rule.replacementUids);
      const base = plan.courseUids.filter(id => !repSet.has(id));
      if (!base.includes(rule.targetUid)) base.push(rule.targetUid);
      plan.courseUids = base;
      rule.applied = false;
      ST.showToast("已還原原本選修課程。", "success");
    }
    ST.saveState();
    window.YZU_V5.MAIN.refreshCurrentView();
  }

  function deleteFallbackRule(ruleId) {
    const plan = ST.getActivePlan();
    if (!plan) return;
    ST.pushUndo("刪除落選備援規則");
    plan.fallbackRules = plan.fallbackRules.filter(r => r.id !== ruleId);
    ST.saveState();
    renderTimetableView();
  }

  // ==================== 4. 分享碼與雙人課表比對 ====================
  function generateShareCode(plan) {
    return `YZU5-${ST.state.currentTerm}:${(plan?.courseUids || []).join(",")}`;
  }

  function buildShareCompareHTML(activePlan, friendCourses) {
    const myCode = generateShareCode(activePlan);
    let summaryHtml = `<div style="font-size:12px; color:var(--ink-3);">貼上好友分享碼或點選下方範例，即可在左側課表高亮「共同修課」與「共同空堂」（也支援由電腦複製到手機開啟）。</div>`;

    if (friendCourses.length > 0) {
      const mySet = new Set(activePlan.courseUids);
      const shared = friendCourses.filter(c => mySet.has(c.uid));
      const myBusy = new Set();
      activePlan.courseUids.map(ST.getCourseByUid).filter(Boolean).forEach(c => c.slots.forEach(s => s.periods.forEach(p => myBusy.add(`${s.day}-${p}`))));
      const friendBusy = new Set();
      friendCourses.forEach(c => c.slots.forEach(s => s.periods.forEach(p => friendBusy.add(`${s.day}-${p}`))));
      let sharedFree = 0;
      for (const d of DATA.DAYS) for (let p = 1; p <= 10; p++) if (p !== 5 && !myBusy.has(`${d.id}-${p}`) && !friendBusy.has(`${d.id}-${p}`)) sharedFree++;

      summaryHtml = `
        <div class="notice-bar ok" style="margin:0;">
          <strong>比對中：${ST.state.friendSchedule.label}</strong><br/>
          一起修的課：<strong>${shared.length} 門</strong>（${shared.map(c => c.name).join("、") || "目前無重疊"}）<br/>
          週間共同空堂：<strong>${sharedFree} 節</strong>（左側課表已標示「共同空堂」）
        </div>
      `;
    }

    return `
      <div class="panel-title" style="font-size:14.5px; margin-bottom:4px;">課表分享碼與雙人比對</div>
      <div class="panel-subtitle" style="margin-bottom:10px;">支援電腦與手機跨裝置移轉課表，或匯入好友課表找共同空堂。</div>
      <div class="form-group">
        <label>我的課表分享代碼</label>
        <div style="display:flex; gap:6px;">
          <input id="myShareCodeInput" class="input" type="text" readonly value="${myCode}" style="font-family:monospace; font-size:11.5px;" />
          <button class="btn btn-primary btn-sm" onclick="window.YZU_V5.TIMETABLE.copyShareCode()">複製</button>
        </div>
      </div>
      <div class="form-group" style="margin-bottom:8px;">
        <label>匯入好友（或自己另一裝置的）分享代碼</label>
        <div style="display:flex; gap:6px;">
          <input id="friendShareCodeInput" class="input" type="text" placeholder="貼上 YZU5-1151:... 代碼" style="font-family:monospace; font-size:11.5px;" />
          <button class="btn btn-primary btn-sm" onclick="window.YZU_V5.TIMETABLE.applyFriendFromInput()">比對</button>
        </div>
      </div>
      <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:10px;">
        ${DATA.SAMPLE_FRIEND_CODES.map((s, idx) => `<button class="btn btn-xs" onclick="window.YZU_V5.TIMETABLE.loadSampleFriend(${idx})">範例：${s.label}</button>`).join("")}
        ${friendCourses.length > 0 ? `<button class="btn btn-danger btn-xs" onclick="window.YZU_V5.TIMETABLE.clearFriendCompare()">結束比對</button>` : ""}
      </div>
      ${summaryHtml}
    `;
  }

  async function copyShareCode() {
    const val = document.getElementById("myShareCodeInput")?.value || "";
    try { await navigator.clipboard.writeText(val); } catch (e) {}
    ST.showToast("已複製 v5 課表分享代碼。", "success");
  }

  function applyFriendFromInput() {
    const raw = document.getElementById("friendShareCodeInput")?.value || "";
    applyFriendShareCode(raw);
  }

  function applyFriendShareCode(rawCode, customLabel = "好友匯入課表") {
    const m = (rawCode || "").trim().match(/^YZU[345]-(\d{4}):(.*)$/i);
    if (!m) { ST.showToast("分享碼格式錯誤，應為 YZU5-1151:課號清單...", "error"); return; }
    if (m[1] !== ST.state.currentTerm) { ST.showToast(`此分享碼屬於 ${m[1]} 學期，請先切換頂部學期。`, "warn"); return; }
    const uids = m[2].split(",").map(s => s.trim()).filter(uid => Boolean(ST.getCourseByUid(uid)));
    ST.state.friendSchedule = { label: customLabel, term: m[1], courseUids: uids };
    ST.showToast(`已載入「${customLabel}」（${uids.length} 門課）`, "success");
    renderTimetableView();
  }

  function loadSampleFriend(idx) {
    const s = DATA.SAMPLE_FRIEND_CODES[idx];
    if (!s) return;
    applyFriendShareCode(s.code, s.label);
  }

  function clearFriendCompare() {
    ST.state.friendSchedule = null;
    renderTimetableView();
  }

  // ==================== 5. 多方案並排比較 ====================
  function buildPlanCompareHTML(store, activePlan, user) {
    return `
      <div class="panel-title" style="font-size:14.5px; margin-bottom:4px;">多組課表方案並排比較</div>
      <div class="panel-subtitle" style="margin-bottom:10px;">比較總學分、早八堂數、完整空堂天數、外系待核准與滿額抽籤風險。</div>
      <div class="compare-grid">
        ${store.plans.map(p => {
          const cs = p.courseUids.map(ST.getCourseByUid).filter(Boolean);
          const cr = ST.getPlanCredits(p);
          const early = cs.filter(ST.hasEarlyEight).length;
          const pending = cs.filter(c => ST.checkExternalRequiredStatus(c, user).isExternalRequired).length;
          const risky = cs.filter(c => c.enrolled / Math.max(1, c.capacity) >= 0.92).length;
          const usedDays = new Set();
          cs.forEach(c => c.slots.forEach(s => { if (s.day >= 1 && s.day <= 5) usedDays.add(s.day); }));
          return `
            <div class="compare-card ${p.id === activePlan.id ? "active" : ""}">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
                <strong style="font-size:13px;">${p.name}</strong>
                ${p.id === activePlan.id
                  ? `<span class="tag primary">編輯中</span>`
                  : `<button class="btn btn-xs" onclick="window.YZU_V5.TIMETABLE.selectPlan('${p.id}')">切換</button>`
                }
              </div>
              <div style="font-size:12px; color:var(--ink-2); line-height:1.75;">
                總學分：<strong>${cr} 學分</strong>（${cs.length} 門）<br/>
                早八：${early} 門｜完整空堂：${5 - usedDays.size} 天<br/>
                外系待核准：${pending} 門｜抽籤風險：${risky} 門
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  // ==================== 衝堂一鍵交換解套彈窗 ====================
  function openConflictSwapModal(targetCourse, conflicts, user, plan) {
    const modal = document.getElementById("conflictSwapModal");
    document.getElementById("swapModalTitle").textContent = `欲加選「${targetCourse.code} ${targetCourse.section} ${targetCourse.name}」發生衝堂`;

    const allTerm = ST.getTermCourses();
    const swapSolutions = [];

    if (conflicts.length === 1) {
      const displaced = conflicts[0].course;
      const baseWithTarget = [...plan.courseUids.filter(id => id !== displaced.uid), targetCourse.uid];

      allTerm.filter(c =>
        c.code === displaced.code && c.uid !== displaced.uid && !baseWithTarget.includes(c.uid) &&
        ST.evaluateEligibility(c, user).status !== "BLOCK" && ST.findAllConflicts(c, baseWithTarget).length === 0
      ).forEach(alt => {
        swapSolutions.push({
          priority: 1, tag: "原課程換他班（最佳解套）", removeCourse: displaced, replaceCourse: alt,
          desc: `將《${displaced.name}》從 ${displaced.section} 班換至 ${alt.section} 班（${ST.formatSlotsHuman(alt.slots)}，${alt.enrolled}/${alt.capacity}），同時加選《${targetCourse.name}》。`
        });
      });

      allTerm.filter(c =>
        c.code !== displaced.code && c.uid !== targetCourse.uid && !baseWithTarget.includes(c.uid) &&
        ((displaced.geDomain && c.geDomain === displaced.geDomain) || (!displaced.geDomain && c.category === displaced.category && c.deptId === displaced.deptId)) &&
        ST.hasRemainingSeat(c) && ST.evaluateEligibility(c, user).status !== "BLOCK" && ST.findAllConflicts(c, baseWithTarget).length === 0
      ).slice(0, 4).forEach(alt => {
        swapSolutions.push({
          priority: 2, tag: displaced.geDomain ? `同向度通識替代（${displaced.geDomain}）` : "同系同類替代課",
          removeCourse: displaced, replaceCourse: alt,
          desc: `改選《${alt.code} ${alt.section} ${alt.name}》（${ST.formatSlotsHuman(alt.slots)}，餘 ${alt.capacity - alt.enrolled}），同時加選《${targetCourse.name}》。`
        });
      });
    }

    const conflictDesc = conflicts.map(x => `<strong>${x.course.code} ${x.course.section} ${x.course.name}</strong>（重疊：${x.overlapCodes.join("、")}）`).join("；");

    document.getElementById("swapModalBody").innerHTML = `
      <div class="notice-bar danger">
        <strong>衝堂對象</strong>：${conflictDesc}<br/>
        <strong>欲加選</strong>：${targetCourse.code} ${targetCourse.section} ${targetCourse.name}（${ST.formatSlotsHuman(targetCourse.slots)}）
      </div>
      ${swapSolutions.length > 0 ? `
        <div style="margin-top:12px;">
          <strong style="font-size:13.5px; color:var(--accent);">智慧解套建議（一鍵原課換時段＋新課加選）</strong>
          ${swapSolutions.map(sol => `
            <div class="swap-option-card">
              <div style="flex:1; min-width:220px;">
                <span class="tag ${sol.priority === 1 ? "ok" : "primary"}">${sol.tag}</span>
                <div style="font-size:12.8px; margin-top:4px;">${sol.desc}</div>
              </div>
              <button class="btn btn-primary btn-sm" onclick="window.YZU_V5.TIMETABLE.executeOneClickSwap('${sol.removeCourse.uid}', '${sol.replaceCourse.uid}', '${targetCourse.uid}')">一鍵換班</button>
            </div>
          `).join("")}
        </div>
      ` : `<div class="notice-bar info">同課號目前無其他不衝堂班別，您可選擇直接覆蓋替換。</div>`}
      <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px; padding-top:12px; border-top:1px solid var(--border);">
        <button class="btn btn-sm" onclick="window.YZU_V5.TIMETABLE.closeConflictSwapModal()">維持原課表</button>
        <button class="btn btn-danger btn-sm" onclick="window.YZU_V5.TIMETABLE.forceReplaceConflicts('${targetCourse.uid}', '${conflicts.map(x => x.course.uid).join(",")}')">退選衝堂課並改選新課</button>
      </div>
    `;
    modal.classList.remove("hidden");
  }

  function closeConflictSwapModal() {
    document.getElementById("conflictSwapModal").classList.add("hidden");
  }

  function executeOneClickSwap(removeUid, replaceUid, addUid) {
    const user = ST.getCurrentUser();
    const plan = ST.getActivePlan();
    const rm = ST.getCourseByUid(removeUid), rp = ST.getCourseByUid(replaceUid), ad = ST.getCourseByUid(addUid);
    if (!user || !plan || !rm || !rp || !ad) return;

    const remaining = plan.courseUids.filter(id => id !== removeUid);
    if (ST.evaluateEligibility(rp, user).status === "BLOCK" || ST.evaluateEligibility(ad, user).status === "BLOCK") {
      ST.showToast("換班失敗：替代課程或新課程不符合選課資格。", "error");
      return;
    }
    const proposed = [...remaining];
    if (!proposed.includes(replaceUid)) proposed.push(replaceUid);
    if (!proposed.includes(addUid)) proposed.push(addUid);
    if (ST.findAllConflicts(rp, remaining).length || ST.findAllConflicts(ad, proposed.filter(id => id !== addUid)).length) {
      ST.showToast("換班失敗：套用後仍會發生衝堂，原課表未變更。", "error");
      return;
    }
    const nextCredits = proposed.reduce((sum, id) => sum + (ST.getCourseByUid(id)?.credits || 0), 0);
    const { max } = ST.getMinMaxCredits(user.grade);
    if (nextCredits > max) {
      ST.showToast(`換班失敗：將達 ${nextCredits} 學分，超過上限 ${max} 學分；原課表未變更。`, "error");
      return;
    }

    ST.pushUndo(`一鍵換班 ${rm.code} ${rm.section}->${rp.section} 並加選 ${ad.code}`);
    plan.courseUids = proposed;
    ST.saveState();
    closeConflictSwapModal();
    ST.showToast(`換班完成：${rm.code} ${rm.section} 改為 ${rp.section}，並已加選 ${ad.code}`, "success");
    window.YZU_V5.MAIN.refreshCurrentView();
  }

  function forceReplaceConflicts(addUid, removeCsv) {
    const plan = ST.getActivePlan();
    const user = ST.getCurrentUser();
    const addCourse = ST.getCourseByUid(addUid);
    if (!plan || !user || !addCourse) return;

    const rmSet = new Set(String(removeCsv || "").split(",").filter(Boolean));
    const remaining = plan.courseUids.filter(id => !rmSet.has(id));
    if (ST.evaluateEligibility(addCourse, user).status === "BLOCK") {
      ST.showToast("無法替換：新課程不符合選課資格，原課表未變更。", "error");
      return;
    }
    if (ST.findAllConflicts(addCourse, remaining).length) {
      ST.showToast("無法替換：移除指定課程後仍有衝堂，原課表未變更。", "error");
      return;
    }
    const nextCredits = remaining.reduce((sum, id) => sum + (ST.getCourseByUid(id)?.credits || 0), 0) + addCourse.credits;
    const { max } = ST.getMinMaxCredits(user.grade);
    if (nextCredits > max) {
      ST.showToast(`無法替換：將達 ${nextCredits} 學分，超過上限 ${max} 學分；原課表未變更。`, "error");
      return;
    }

    ST.pushUndo(`退選衝堂課並加選 ${addCourse.code}`);
    plan.courseUids = [...remaining.filter(id => id !== addUid), addUid];
    ST.saveState();
    closeConflictSwapModal();
    ST.showToast(`已退選 ${rmSet.size} 門衝堂課並加選 ${addCourse.code}。`, "success");
    window.YZU_V5.MAIN.refreshCurrentView();
  }

  // ==================== 方案操作與 PNG 匯出 ====================
  function selectPlan(planId) {
    const user = ST.getCurrentUser();
    if (!user || user.role !== "student") return;
    ST.getUserPlanStore(user.id, ST.state.currentTerm).activePlanId = planId;
    ST.saveState();
    window.YZU_V5.MAIN.refreshCurrentView();
  }

  function addNewPlan(cloneCurrent = false) {
    const user = ST.getCurrentUser();
    if (!user || user.role !== "student") return;
    ST.pushUndo(cloneCurrent ? "複製目前方案" : "新增空白備案");
    const store = ST.getUserPlanStore(user.id, ST.state.currentTerm);
    const active = ST.getActivePlan();
    const label = String.fromCharCode(65 + store.plans.length);
    const np = {
      id: `plan-${Date.now()}`,
      name: cloneCurrent ? `Plan ${label}（複製自 ${active.name.split("（")[0]}）` : `Plan ${label}（自訂備案）`,
      courseUids: cloneCurrent ? [...active.courseUids] : [],
      fallbackRules: cloneCurrent ? JSON.parse(JSON.stringify(active.fallbackRules || [])) : []
    };
    store.plans.push(np);
    store.activePlanId = np.id;
    ST.saveState();
    ST.showToast(`已建立：${np.name}`, "success");
    window.YZU_V5.MAIN.refreshCurrentView();
  }

  function deletePlan(planId) {
    const user = ST.getCurrentUser();
    const store = ST.getUserPlanStore(user.id, ST.state.currentTerm);
    if (store.plans.length <= 1) return;
    ST.pushUndo("刪除備用方案");
    store.plans = store.plans.filter(p => p.id !== planId);
    if (store.activePlanId === planId) store.activePlanId = store.plans[0].id;
    ST.saveState();
    window.YZU_V5.MAIN.refreshCurrentView();
  }

  function clearActivePlan() {
    const plan = ST.getActivePlan();
    if (!plan) return;
    ST.pushUndo("清空目前課表");
    plan.courseUids = [];
    ST.saveState();
    ST.showToast("已清空目前課表（可點擊頂部「復原」還原）。", "default");
    window.YZU_V5.MAIN.refreshCurrentView();
  }

  async function exportTimetablePNG() {
    const target = document.getElementById("timetableExportCapture");
    const plan = ST.getActivePlan();
    const isDark = ST.state.theme === "dark";
    const fileName = `YZU_${ST.state.currentTerm}_${plan ? plan.id : "timetable"}_${isDark ? "dark" : "light"}.png`;

    if (typeof window.html2canvas === "function") {
      try {
        ST.showToast("正在繪製高解析度課表 PNG...", "default");
        const canvas = await window.html2canvas(target, { scale: 2, backgroundColor: isDark ? "#171a20" : "#ffffff", useCORS: true });
        const link = document.createElement("a");
        link.download = fileName;
        link.href = canvas.toDataURL("image/png");
        link.click();
        ST.showToast(`已下載課表圖片：${fileName}`, "success");
        return;
      } catch (e) {}
    }

    const courses = (plan?.courseUids || []).map(ST.getCourseByUid).filter(Boolean);
    const hasEvening = ST.state.showEveningRows || courses.some(ST.hasEveningClass);
    const maxPeriod = hasEvening ? 13 : 10;
    const startX = 110, startY = 186, colW = 186, rowH = hasEvening ? 104 : 128;
    const canvas = document.createElement("canvas");
    canvas.width = 1080; canvas.height = startY + maxPeriod * rowH + 44;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = isDark ? "#101216" : "#f4f4f1"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = isDark ? "#171a20" : "#1c2430"; ctx.fillRect(0, 0, canvas.width, 136);
    ctx.fillStyle = "#f4f4f1"; ctx.font = "bold 32px sans-serif";
    ctx.fillText(`元智大學 ${ST.state.currentTerm} 學期課表 v5.0`, 42, 62);
    ctx.font = "21px sans-serif";
    ctx.fillText(`${plan?.name || ""}｜共 ${ST.getPlanCredits(plan)} 學分`, 42, 104);

    ctx.fillStyle = isDark ? "#e8eaed" : "#18181b"; ctx.font = "bold 22px sans-serif";
    DATA.DAYS.forEach((d, idx) => ctx.fillText(d.name, startX + idx * colW + 66, 170));
    for (let p = 1; p <= maxPeriod; p++) {
      const y = startY + (p - 1) * rowH;
      ctx.fillStyle = isDark ? "#868e9c" : "#71717a"; ctx.font = "bold 18px sans-serif";
      ctx.fillText(`第${String(p).padStart(2, "0")}節`, 20, y + Math.round(rowH / 2) + 6);
      ctx.strokeStyle = isDark ? "#2a303b" : "#dfdfd9";
      ctx.strokeRect(startX, y, colW * 5, rowH);
    }
    courses.forEach(c => {
      c.slots.forEach(s => {
        if (s.day < 1 || s.day > 5) return;
        const sorted = [...new Set(s.periods)].sort((a, b) => a - b);
        let i = 0;
        while (i < sorted.length) {
          let span = 1;
          while (i + span < sorted.length && sorted[i + span] === sorted[i] + span) span++;
          const startP = sorted[i];
          const x = startX + (s.day - 1) * colW + 4, y = startY + (startP - 1) * rowH + 4;
          const h = span * rowH - 8;
          ctx.fillStyle = isDark ? "#182333" : "#edf2f8"; ctx.fillRect(x, y, colW - 8, h);
          ctx.fillStyle = isDark ? "#6ea0e8" : "#1d4278"; ctx.fillRect(x, y, 5, h);
          ctx.fillStyle = isDark ? "#d4e4fa" : "#142c52";
          ctx.font = "bold 18px sans-serif"; ctx.fillText(c.name.slice(0, 9), x + 13, y + 32);
          ctx.font = "15px sans-serif"; ctx.fillText(`${c.code}・${c.room}`, x + 13, y + 58);
          i += span;
        }
      });
    });
    const link = document.createElement("a");
    link.download = fileName;
    link.href = canvas.toDataURL("image/png");
    link.click();
    ST.showToast(`已透過離線繪圖匯出：${fileName}`, "success");
  }

  return {
    TOOL_TABS,
    switchToolTab,
    setMobileMode,
    selectMobileDay,
    renderTimetableView,
    selectEmptySlot,
    clearEmptySlotSelection,
    createFallbackRule,
    toggleFallbackRule,
    deleteFallbackRule,
    copyShareCode,
    applyFriendFromInput,
    loadSampleFriend,
    clearFriendCompare,
    openConflictSwapModal,
    closeConflictSwapModal,
    executeOneClickSwap,
    forceReplaceConflicts,
    selectPlan,
    addNewPlan,
    deletePlan,
    clearActivePlan,
    exportTimetablePNG
  };
})();
