// ============================================================================
// YZU Smart Course v5.0 — js/catalog.js
// 全校課程檢索（分頁／排序／篩選）、收藏夾（稍後再看）與右側課表側欄
// ============================================================================

window.YZU_V5 = window.YZU_V5 || {};

window.YZU_V5.CATALOG = (() => {
  const DATA = window.YZU_V5.DATA;
  const ST = window.YZU_V5.STATE;
  const PAGE_SIZE = 25;

  function populateDeptFilterDropdown() {
    const sel = document.getElementById("deptFilter");
    if (!sel) return;
    const termCourses = ST.getTermCourses();
    const countMap = {};
    termCourses.forEach(c => { countMap[c.deptId] = (countMap[c.deptId] || 0) + 1; });

    let html = `<option value="ALL">全校所有系所／單位 (${termCourses.length} 門)</option>`;
    for (const col of DATA.COLLEGES) {
      const colTotal = col.departments.reduce((s, d) => s + (countMap[d.id] || 0), 0);
      html += `<optgroup label="${col.name} (${colTotal} 門)">`;
      for (const d of col.departments) {
        html += `<option value="${d.id}">${d.name} (${countMap[d.id] || 0})</option>`;
      }
      html += `</optgroup>`;
    }
    html += `<optgroup label="共同開課・院課・跨域・聯盟">`;
    for (const u of DATA.COMMON_UNITS) {
      if ((countMap[u.id] || 0) > 0) html += `<option value="${u.id}">${u.name} (${countMap[u.id]})</option>`;
    }
    html += `</optgroup>`;
    sel.innerHTML = html;
    sel.value = ST.state.catalogFilters.dept;
  }

  function getFilteredCourses(user, activePlan) {
    const f = ST.state.catalogFilters;
    const kw = f.keyword.trim().toLowerCase();

    const list = ST.getTermCourses().filter(c => {
      if (f.chips.has("myDeptOnly") && user?.role === "student" && c.deptId !== user.deptId) return false;
      if (f.dept !== "ALL" && c.deptId !== f.dept) return false;
      if (f.grade !== "ALL" && String(c.grade) !== f.grade) return false;

      if (f.track !== "ALL") {
        if (f.track.startsWith("ge:")) { if (c.geDomain !== f.track.slice(3)) return false; }
        else if (f.track.startsWith("cat:")) {
          const cat = f.track.slice(4);
          if (cat === "dept_req" && c.category !== "dept_req" && c.category !== "ee_base") return false;
          else if (cat !== "dept_req" && c.category !== cat) return false;
        } else {
          if (!c.trackIds.includes(f.track)) return false;
        }
      }

      if (f.attr !== "ALL") {
        if (f.attr === "EMI" && !c.isEMI) return false;
        if (f.attr === "AI" && !c.isAI) return false;
        if (f.attr === "微學程" && (!c.microPrograms || c.microPrograms.length === 0)) return false;
        if (f.attr === "網路授課" && !c.isOnline) return false;
        if (f.attr === "外系必修" && !ST.checkExternalRequiredStatus(c, user).isExternalRequired) return false;
        if (f.attr === "大二起擋修" && c.restrictions.minGrade < 2) return false;
        if (f.attr === "超額抽籤" && c.enrolled <= c.capacity) return false;
      }

      if (f.elig !== "ALL" && ST.evaluateEligibility(c, user).status !== f.elig) return false;
      if (f.chips.has("noEarly") && ST.hasEarlyEight(c)) return false;
      if (f.chips.has("noEvening") && ST.hasEveningClass(c)) return false;
      if (f.chips.has("hasSeat") && !ST.hasRemainingSeat(c)) return false;
      if (f.chips.has("noExam") && c.workloadProfile.hasFinalExam) return false;
      if (f.chips.has("noConflict") && activePlan && !activePlan.courseUids.includes(c.uid) && ST.findAllConflicts(c, activePlan.courseUids).length > 0) return false;

      if (kw) {
        const hay = `${c.code} ${c.section} ${c.name} ${c.nameEn} ${c.instructor} ${c.deptName} ${c.room} ${c.courseType} ${(c.microPrograms || []).join(" ")}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const selectedSet = new Set(activePlan?.courseUids || []);
    if (ST.state.sortBy === "smart") {
      list.sort((a, b) => {
        const aSel = selectedSet.has(a.uid) ? 1 : 0, bSel = selectedSet.has(b.uid) ? 1 : 0;
        if (aSel !== bSel) return bSel - aSel;
        const aOwn = user?.role === "student" && a.deptId === user.deptId ? 1 : 0;
        const bOwn = user?.role === "student" && b.deptId === user.deptId ? 1 : 0;
        if (aOwn !== bOwn) return bOwn - aOwn;
        return a.code.localeCompare(b.code) || a.section.localeCompare(b.section);
      });
    } else if (ST.state.sortBy === "seats") {
      list.sort((a, b) => (b.capacity - b.enrolled) - (a.capacity - a.enrolled));
    } else if (ST.state.sortBy === "credits") {
      list.sort((a, b) => b.credits - a.credits || a.code.localeCompare(b.code));
    } else {
      list.sort((a, b) => a.code.localeCompare(b.code) || a.section.localeCompare(b.section));
    }
    return list;
  }

  function renderCourseCardHTML(c, user, activePlan) {
    const elig = ST.evaluateEligibility(c, user);
    const ext = ST.checkExternalRequiredStatus(c, user);
    const isSelected = activePlan ? activePlan.courseUids.includes(c.uid) : false;
    const isBookmarked = ST.getUserBookmarks(user?.id).includes(c.uid);
    const conflicts = activePlan && !isSelected ? ST.findAllConflicts(c, activePlan.courseUids) : [];
    const remaining = Math.max(0, c.capacity - c.enrolled);
    const overBy = Math.max(0, c.enrolled - c.capacity);
    const pct = Math.min(100, Math.round((c.enrolled / Math.max(1, c.capacity)) * 100));
    const fillColor = overBy > 0 ? "var(--danger)" : pct >= 100 ? "var(--danger)" : pct >= 85 ? "var(--warn)" : "var(--ok)";

    const pairedCourse = c.pairedWith ? ST.getCourseByUid(c.pairedWith) : null;
    const pairedNotSelected = pairedCourse && activePlan && (!isSelected || !activePlan.courseUids.includes(pairedCourse.uid));

    let actionBtn = "";
    if (user.role === "student") {
      if (isSelected) {
        actionBtn = `<button class="btn btn-danger btn-sm" onclick="window.YZU_V5.MAIN.removeCourseFromPlan('${c.uid}')">從課表移除</button>`;
      } else if (elig.status === "BLOCK") {
        actionBtn = `<button class="btn btn-sm" disabled>擋修受限</button>`;
      } else if (conflicts.length > 0) {
        actionBtn = `<button class="btn btn-warn btn-sm" onclick="window.YZU_V5.MAIN.tryAddCourse('${c.uid}')">衝堂・一鍵換班</button>`;
      } else if (ext.isExternalRequired) {
        actionBtn = `<button class="btn btn-warn btn-sm" onclick="window.YZU_V5.MAIN.tryAddCourse('${c.uid}')">加選（待核准）</button>`;
      } else {
        actionBtn = `<button class="btn btn-primary btn-sm" onclick="window.YZU_V5.MAIN.tryAddCourse('${c.uid}')">加入課表</button>`;
      }
    }

    const quotaLabel = overBy > 0
      ? `登記 ${c.enrolled} / 上限 ${c.capacity}（超額 +${overBy}）`
      : `已選 ${c.enrolled} / 上限 ${c.capacity}（餘 ${remaining}）`;

    const statusTagCls = elig.status === "OK" ? "ok" : elig.status === "WARN" ? "warn" : "danger";

    return `
      <article class="course-card ${isSelected ? (ext.isExternalRequired ? "is-pending-ext" : "is-selected") : ""}">
        <div class="course-card-top">
          <div>
            <div class="course-code-row">
              <span class="tag solid">${c.code} ${c.section}</span>
              <span class="tag">${c.credits} 學分</span>
              ${ST.getCourseCategoryBadges(c, user)}
              <span class="tag ${statusTagCls}">
                <span class="status-dot ${elig.status === "OK" ? "ok" : elig.status === "WARN" ? "warn" : "block"}"></span>
                ${elig.label}
              </span>
            </div>
            <div>
              <span class="course-name">${c.name}</span>
              ${c.nameEn ? `<span class="course-name-en">${c.nameEn}</span>` : ""}
            </div>
          </div>
          <div class="quota-box">
            <div class="quota-numbers" style="color:${fillColor};">${quotaLabel}</div>
            <div class="quota-bar"><div class="quota-fill" style="width:${pct}%; background:${fillColor};"></div></div>
          </div>
        </div>

        <div class="course-meta-row">
          <span><span class="meta-label">教師</span>${c.instructor}</span>
          <span><span class="meta-label">單位</span>${c.deptName}・${c.grade}年級</span>
          <span>
            <span class="meta-label">時段</span>
            ${c.rawTimeCodes.length > 0 ? `<span class="slot-code-pill">${c.rawTimeCodes.join(" ")}</span>` : ""}
            ${ST.formatSlotsHuman(c.slots)}
          </span>
          <span><span class="meta-label">教室</span>${c.room}</span>
        </div>

        ${(c.microPrograms || []).length > 0 ? `
          <div style="font-size:11.5px; color:var(--ink-3); margin-bottom:7px;">
            微學程採計：${c.microPrograms.join(" ／ ")}
          </div>
        ` : ""}

        ${pairedNotSelected && user.role === "student" ? `
          <div class="notice-bar info paired">
            <span><strong>成對連動課程</strong>：建議與 <strong>${pairedCourse.code} ${pairedCourse.section} ${pairedCourse.name}</strong> 同時修習</span>
            <button class="btn btn-primary btn-xs" onclick="window.YZU_V5.MAIN.addPairedCourses('${c.uid}', '${pairedCourse.uid}')">一鍵雙選</button>
          </div>
        ` : ""}

        ${conflicts.length > 0 ? `
          <div class="notice-bar danger">
            <strong>時段衝堂</strong>：與已選「${conflicts.map(x => `${x.course.code} ${x.course.section} ${x.course.name} (${x.overlapCodes.join(",")})`).join("、")}」重疊，點擊右側按鈕可檢視一鍵換班。
          </div>
        ` : ""}

        <div class="notice-bar ${statusTagCls}">
          ${elig.reasons.join(" ")}
        </div>

        <div class="course-card-footer">
          <div style="font-size:12px; color:var(--ink-3);">
            ${c.workloadProfile.hasFinalExam ? `期末筆試 ${c.workloadProfile.examWeight}%` : "無期末筆試"}
            ｜ ${c.workloadProfile.hasMajorProject ? `專題實作 ${c.workloadProfile.projectWeight}%` : "無大型專題"}
            ｜ 甜度 ${c.sweetness}
          </div>
          <div class="course-actions">
            <button class="btn btn-sm" onclick="window.YZU_V5.MAIN.openSyllabus('${c.uid}', 'zh')">雙語課綱</button>
            <button class="btn btn-sm ${isBookmarked ? "btn-primary" : ""}" onclick="window.YZU_V5.MAIN.toggleBookmark('${c.uid}')">${isBookmarked ? "已收藏" : "稍後再看"}</button>
            ${actionBtn}
          </div>
        </div>
      </article>
    `;
  }

  function renderCatalogView() {
    const user = ST.getCurrentUser();
    const activePlan = ST.getActivePlan();
    const list = getFilteredCourses(user, activePlan);

    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    if (ST.state.currentPage > totalPages) ST.state.currentPage = totalPages;
    const startIdx = (ST.state.currentPage - 1) * PAGE_SIZE;
    const pageItems = list.slice(startIdx, startIdx + PAGE_SIZE);

    // 手機版折疊狀態同步
    const filterWrap = document.getElementById("catalogFilterCollapsible");
    const toggleBtn = document.getElementById("mobileFilterToggleBtn");
    if (filterWrap && toggleBtn) {
      filterWrap.classList.toggle("mobile-collapsed", !ST.state.mobileFiltersOpen);
      toggleBtn.textContent = ST.state.mobileFiltersOpen ? "收合篩選條件" : "展開篩選條件（系所／年級／屬性）";
    }

    const statsBar = document.getElementById("catalogStatsBar");
    const overCapCount = list.filter(c => c.enrolled > c.capacity).length;
    statsBar.innerHTML = `
      <div>
        顯示第 <strong>${list.length === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, list.length)}</strong> 筆，共 <strong>${list.length}</strong> 門符合（本學期全校 ${ST.getTermCourses().length} 門；超額抽籤 ${overCapCount} 門）
      </div>
      <div style="display:flex; align-items:center; gap:7px;">
        <span style="font-size:12px; color:var(--ink-3);">排序</span>
        <select id="catalogSortSelect" class="select" style="width:auto; padding:4px 8px; font-size:12px;">
          <option value="smart" ${ST.state.sortBy === "smart" ? "selected" : ""}>智慧排序（已選／本系優先）</option>
          <option value="code" ${ST.state.sortBy === "code" ? "selected" : ""}>課號排序 (A-Z)</option>
          <option value="seats" ${ST.state.sortBy === "seats" ? "selected" : ""}>剩餘名額由多到少</option>
          <option value="credits" ${ST.state.sortBy === "credits" ? "selected" : ""}>學分數由高到低</option>
        </select>
      </div>
    `;
    document.getElementById("catalogSortSelect").addEventListener("change", e => {
      ST.state.sortBy = e.target.value;
      ST.state.currentPage = 1;
      renderCatalogView();
    });

    const container = document.getElementById("courseList");
    if (pageItems.length === 0) {
      container.innerHTML = `<div class="panel" style="text-align:center; padding:34px; color:var(--ink-3);">找不到符合條件的課程，請放寬關鍵字或重設篩選。</div>`;
    } else {
      container.innerHTML = pageItems.map(c => renderCourseCardHTML(c, user, activePlan)).join("");
    }

    renderPaginationBar(list.length, totalPages);
    renderSidePanel();
  }

  function renderPaginationBar(totalItems, totalPages) {
    const bar = document.getElementById("paginationBar");
    if (totalItems <= PAGE_SIZE) { bar.classList.add("hidden"); return; }
    bar.classList.remove("hidden");

    const cur = ST.state.currentPage;
    const pages = [];
    const addP = p => { if (!pages.includes(p) && p >= 1 && p <= totalPages) pages.push(p); };
    addP(1);
    for (let p = cur - 2; p <= cur + 2; p++) addP(p);
    addP(totalPages);

    let html = `<button class="page-btn" ${cur <= 1 ? "disabled" : ""} onclick="window.YZU_V5.CATALOG.goToPage(${cur - 1})">上一頁</button>`;
    let prev = 0;
    for (const p of pages) {
      if (prev && p - prev > 1) html += `<span style="padding:0 4px; color:var(--ink-3);">...</span>`;
      html += `<button class="page-btn ${p === cur ? "active" : ""}" onclick="window.YZU_V5.CATALOG.goToPage(${p})">${p}</button>`;
      prev = p;
    }
    html += `<button class="page-btn" ${cur >= totalPages ? "disabled" : ""} onclick="window.YZU_V5.CATALOG.goToPage(${cur + 1})">下一頁</button>`;

    bar.innerHTML = `
      <div class="page-info">第 <strong>${cur}</strong> / ${totalPages} 頁（每頁 ${PAGE_SIZE} 門，共 ${totalItems} 門）</div>
      <div class="pagination-controls">${html}</div>
    `;
  }

  function goToPage(page) {
    ST.state.currentPage = Math.max(1, page);
    renderCatalogView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ==================== 稍後再看（收藏夾）分頁 ====================
  function renderBookmarksView() {
    const user = ST.getCurrentUser();
    const activePlan = ST.getActivePlan();
    const uids = ST.getUserBookmarks(user?.id);
    const items = uids.map(ST.getCourseByUid).filter(c => c && c.term === ST.state.currentTerm);
    const el = document.getElementById("bookmarksContainer");

    if (items.length === 0) {
      el.innerHTML = `
        <div class="panel" style="text-align:center; padding:36px; color:var(--ink-3);">
          本學期（${ST.state.currentTerm}）尚未收藏任何課程。<br/>
          在「全校課程總覽」點擊任一課程卡片上的「稍後再看」，即可集中於此比較與加選。
        </div>
      `;
      return;
    }

    el.innerHTML = `<div class="course-list">${items.map(c => renderCourseCardHTML(c, user, activePlan)).join("")}</div>`;
  }

  // ==================== 右側目前編輯課表側欄 ====================
  function renderSidePanel() {
    const user = ST.getCurrentUser();
    const switcher = document.getElementById("sidePlanSwitcher");
    const creditSum = document.getElementById("sideCreditSummary");
    const listEl = document.getElementById("sideSelectedList");
    const tierBox = document.getElementById("sideThreeTierSummary");

    if (!user || user.role !== "student") {
      switcher.innerHTML = "";
      creditSum.innerHTML = `<div class="notice-bar info" style="margin:0;">目前為教師管理模式。</div>`;
      listEl.innerHTML = "";
      tierBox.innerHTML = "";
      return;
    }

    const store = ST.getUserPlanStore(user.id, ST.state.currentTerm);
    const activePlan = ST.getActivePlan();
    const cr = ST.getPlanCredits(activePlan);
    const { min, max } = ST.getMinMaxCredits(user.grade);

    switcher.innerHTML = store.plans.map(p => `
      <button class="plan-pill ${p.id === activePlan.id ? "active" : ""}" onclick="window.YZU_V5.TIMETABLE.selectPlan('${p.id}')">${p.name.split("（")[0]}</button>
    `).join("");

    const cls = cr < min ? "warn" : cr > max ? "danger" : "ok";
    creditSum.innerHTML = `<div class="notice-bar ${cls}" style="margin:0;"><strong>${cr} 學分</strong>（${activePlan.courseUids.length} 門）｜下限 ${min}・上限 ${max}</div>`;

    if (activePlan.courseUids.length === 0) {
      listEl.innerHTML = `<div style="font-size:12.5px; color:var(--ink-3); padding:8px 0;">此方案尚未加入課程。</div>`;
    } else {
      listEl.innerHTML = activePlan.courseUids.map(uid => {
        const c = ST.getCourseByUid(uid);
        if (!c) return "";
        const ext = ST.checkExternalRequiredStatus(c, user);
        return `
          <div class="mini-course-item">
            <div>
              <strong>${c.code} ${c.section}</strong> ${c.name}
              ${ext.isExternalRequired ? `<span class="tag warn" style="font-size:10px; padding:0 4px;">待核准</span>` : ""}
              <div style="font-size:11px; color:var(--ink-3);">${c.credits}學分｜${c.rawTimeCodes.length > 0 ? c.rawTimeCodes.join(" ") : "無固定節次"}</div>
            </div>
            <button class="btn btn-xs" onclick="window.YZU_V5.MAIN.removeCourseFromPlan('${c.uid}')">移除</button>
          </div>
        `;
      }).join("");
    }

    if (user.deptId === "ee-b") {
      const t = ST.computeThreeTierElectives(user, activePlan);
      const pDone = t.donePrimaryCredits + t.plannedPrimaryCredits;
      const cDone = t.totalDoneCross + t.totalPlannedCross;
      tierBox.innerHTML = `
        <div class="panel-title" style="font-size:14px; margin-bottom:2px;">電機乙組三層學分速覽</div>
        <div class="panel-subtitle" style="margin-bottom:10px;">主修：${t.trackDef.shortName}</div>
        <div class="progress-row">
          <div class="progress-header"><span>1. 主修學程選修</span><strong>${pDone} / ${t.primaryMin}</strong></div>
          <div class="progress-track">
            <div class="progress-done" style="width:${Math.min(100, (t.donePrimaryCredits / t.primaryMin) * 100)}%"></div>
            <div class="progress-planned" style="width:${Math.min(100, (t.plannedPrimaryCredits / t.primaryMin) * 100)}%"></div>
          </div>
        </div>
        <div class="progress-row">
          <div class="progress-header"><span>2. 跨學程補足</span><strong>${cDone} / ${t.crossMin}</strong></div>
          <div class="progress-track">
            <div class="progress-done" style="width:${Math.min(100, (t.totalDoneCross / t.crossMin) * 100)}%"></div>
            <div class="progress-planned" style="width:${Math.min(100, (t.totalPlannedCross / t.crossMin) * 100)}%"></div>
          </div>
        </div>
        <div class="progress-row" style="margin-bottom:8px;">
          <div class="progress-header"><span>3. 外系採計上限</span><strong>${t.countableExtTotal} / ${t.EXT_CAP}${t.pendingPlannedExtCredits > 0 ? ` (+${t.pendingPlannedExtCredits}待核)` : ""}</strong></div>
          <div class="progress-track">
            <div class="progress-done" style="width:${Math.min(100, (t.doneExtCredits / t.EXT_CAP) * 100)}%"></div>
            <div class="progress-planned" style="width:${Math.min(100, (t.approvedPlannedExtCredits / t.EXT_CAP) * 100)}%"></div>
            <div class="progress-pending" style="width:${Math.min(100, (t.pendingPlannedExtCredits / t.EXT_CAP) * 100)}%"></div>
          </div>
        </div>
        <button class="btn btn-full btn-xs" onclick="window.YZU_V5.MAIN.navigate('audit', 'audit')">開啟完整三層規則引擎</button>
      `;
    } else {
      tierBox.innerHTML = `
        <div class="panel-title" style="font-size:14px; margin-bottom:2px;">畢業學分快速檢核</div>
        <div class="panel-subtitle" style="margin-bottom:10px;">${user.admissionYear} 入學・${DATA.getDeptShortName(user.deptId)}</div>
        <button class="btn btn-full btn-xs" onclick="window.YZU_V5.MAIN.navigate('audit', 'audit')">前往 128 學分畢業審核</button>
      `;
    }
  }

  return {
    populateDeptFilterDropdown,
    renderCatalogView,
    renderBookmarksView,
    renderSidePanel,
    goToPage
  };
})();
