// ============================================================================
// YZU Smart Course v5.0 — js/audit.js
// 三層式選修學分規則引擎、90～115 學年度畢業審核、偏好推薦與自動多方案排課
// ============================================================================

window.YZU_V5 = window.YZU_V5 || {};

window.YZU_V5.AUDIT = (() => {
  const DATA = window.YZU_V5.DATA;
  const ST = window.YZU_V5.STATE;

  function renderAuditView() {
    const user = ST.getCurrentUser();
    const activePlan = ST.getActivePlan();
    const aSel = ST.state.auditSelection;

    const colSel = document.getElementById("auditCollegeSelect");
    const deptSel = document.getElementById("auditDeptSelect");
    const yearSel = document.getElementById("auditYearSelect");
    const gradeSel = document.getElementById("auditGradeSelect");

    colSel.innerHTML = DATA.COLLEGES.map(c => `<option value="${c.id}" ${c.id === aSel.collegeId ? "selected" : ""}>${c.name}</option>`).join("");
    const colObj = DATA.COLLEGES.find(c => c.id === aSel.collegeId) || DATA.COLLEGES[0];
    if (!colObj.departments.some(d => d.id === aSel.deptId)) aSel.deptId = colObj.departments[0].id;
    deptSel.innerHTML = colObj.departments.map(d => `<option value="${d.id}" ${d.id === aSel.deptId ? "selected" : ""}>${d.name}</option>`).join("");
    yearSel.innerHTML = DATA.ADMISSION_YEARS.map(y => `<option value="${y}" ${y === aSel.admissionYear ? "selected" : ""}>${y} 學年度入學</option>`).join("");
    gradeSel.value = String(aSel.grade);

    const tierSec = document.getElementById("threeTierEngineSection");
    if (aSel.deptId === "ee-b") {
      tierSec.classList.remove("hidden");
      const t = ST.computeThreeTierElectives(user, activePlan);
      const totalPrimary = t.donePrimaryCredits + t.plannedPrimaryCredits;
      const totalCross = t.totalDoneCross + t.totalPlannedCross;

      document.getElementById("threeTierGrid").innerHTML = `
        <div class="tier-card">
          <div class="tier-header">
            <span class="tier-num">第一層・主修學程（三選一）</span>
            <span class="tag ${totalPrimary >= t.primaryMin ? "ok" : "warn"}">${totalPrimary} / ${t.primaryMin} 學分</span>
          </div>
          <div class="track-selector-row">
            ${Object.values(DATA.EEB_TRACKS).map(tr => `
              <div class="track-radio-card ${tr.id === t.primaryTrackId ? "selected" : ""}" onclick="window.YZU_V5.AUDIT.selectTrack('${tr.id}')">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <strong style="font-size:13px;">${tr.code}. ${tr.shortName}</strong>
                  ${tr.id === t.primaryTrackId ? `<span class="tag primary">目前主修</span>` : ""}
                </div>
                <div style="font-size:11.5px; color:var(--ink-3); margin-top:2px;">${tr.desc}</div>
              </div>
            `).join("")}
          </div>
          <div style="border-top:1px solid var(--border); padding-top:8px;">
            <div style="font-size:12px; font-weight:700; margin-bottom:5px;">主修學程核心課程（115 真實課號）：</div>
            ${t.coreStatus.map(core => `
              <div style="display:flex; justify-content:space-between; font-size:12px; padding:3px 0;">
                <span>${core.code} ${core.name} (${core.credits}學分)</span>
                <span class="tag ${core.done ? "ok" : core.planned ? "warn" : "danger"}" style="font-size:10.5px; padding:0 6px;">
                  ${core.done ? "已修畢" : core.planned ? "本期已排" : "未修"}
                </span>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="tier-card">
          <div class="tier-header">
            <span class="tier-num">第二層・跨學程選修補足</span>
            <span class="tag ${totalCross >= t.crossMin ? "ok" : "warn"}">${totalCross} / ${t.crossMin} 學分</span>
          </div>
          <div style="font-size:12.5px; color:var(--ink-2);">
            除主修「${t.trackDef.shortName}」外，須另選修其他兩大學程課程至少 <strong>${t.crossMin} 學分</strong>：
          </div>
          <div class="progress-row">
            <div class="progress-header"><span>跨學程總進度</span><strong>已修 ${t.totalDoneCross} ＋ 本期 ${t.totalPlannedCross} ／ ${t.crossMin}</strong></div>
            <div class="progress-track">
              <div class="progress-done" style="width:${Math.min(100, (t.totalDoneCross / t.crossMin) * 100)}%"></div>
              <div class="progress-planned" style="width:${Math.min(100, (t.totalPlannedCross / t.crossMin) * 100)}%"></div>
            </div>
          </div>
          ${t.otherTrackIds.map(tid => {
            const tr = DATA.EEB_TRACKS[tid];
            const dVal = t.doneCrossByTrack[tid] || 0;
            const pObj = t.plannedCrossByTrack[tid] || { credits: 0, courses: [] };
            return `
              <div style="background:var(--bg-surface); border:1px solid var(--border); padding:8px 10px;">
                <div style="display:flex; justify-content:space-between; font-size:12.5px; font-weight:700;">
                  <span>${tr.code}. ${tr.shortName}</span>
                  <span>已修 ${dVal} ＋ 本期 ${pObj.credits}</span>
                </div>
                <div style="font-size:11.5px; color:var(--ink-3); margin-top:3px;">
                  本期已排：${pObj.courses.length > 0 ? pObj.courses.map(c => `${c.code} ${c.name}`).join("、") : "尚未排入"}
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <div class="tier-card">
          <div class="tier-header">
            <span class="tier-num">第三層・外系採計與衝名判定</span>
            <span class="tag ok">${t.countableExtTotal} / ${t.EXT_CAP} 學分</span>
          </div>
          <div style="font-size:12.5px; color:var(--ink-2);">
            外系承認上限 <strong>${t.EXT_CAP} 學分</strong>；外系必修須經系辦核准，與本系必修同名者（如微積分、線性代數）不得重複採計。
          </div>
          <div class="progress-row">
            <div class="progress-header"><span>外系額度</span><strong>${t.countableExtTotal} ／ ${t.EXT_CAP} 學分</strong></div>
            <div class="progress-track">
              <div class="progress-done" style="width:${Math.min(100, (t.doneExtCredits / t.EXT_CAP) * 100)}%"></div>
              <div class="progress-planned" style="width:${Math.min(100, (t.approvedPlannedExtCredits / t.EXT_CAP) * 100)}%"></div>
              <div class="progress-pending" style="width:${Math.min(100, (t.pendingPlannedExtCredits / t.EXT_CAP) * 100)}%"></div>
            </div>
          </div>
          <div style="font-size:12px;">
            <div style="font-weight:700; color:var(--ok); margin-bottom:3px;">直接認列（外系選修／AI聯盟／探索跨域）：</div>
            ${t.approvedExtElectives.length > 0
              ? t.approvedExtElectives.map(x => `<div>• ${x.course.code} ${x.course.name}（+${x.course.credits}學分）</div>`).join("")
              : `<div style="color:var(--ink-3);">尚未排入外系專業選修</div>`
            }
          </div>
          ${t.pendingExtRequired.length > 0 ? `
            <div class="notice-bar warn" style="margin:0;">
              <strong>待系辦核准（外系必修・無衝名）</strong>：<br/>
              ${t.pendingExtRequired.map(x => `• ${x.course.code} ${x.course.name}（${x.course.deptName}必修・暫列 ${x.course.credits}學分）`).join("<br/>")}
            </div>
          ` : ""}
          ${t.rejectedCollision.length > 0 ? `
            <div class="notice-bar danger" style="margin:0;">
              <strong>衝名不採計（0 學分）</strong>：<br/>
              ${t.rejectedCollision.map(x => `• ${x.course.code} ${x.course.name}（衝名本系必修《${x.matchedOwnName}》）`).join("<br/>")}
            </div>
          ` : ""}
          ${t.pendingExtRequired.length === 0 && t.rejectedCollision.length === 0 ? `
            <div style="font-size:11.5px; color:var(--ink-3);">
              測試建議：於課程總覽篩選「外系必修」，加選資工系《CS203 資料結構》或《CS147 微積分（一）》即可即時觀察核准與衝名判斷。
            </div>
          ` : ""}
        </div>
      `;
    } else {
      tierSec.classList.add("hidden");
    }

    const deptObj = DATA.getDepartmentObj(aSel.deptId);
    const rules = DATA.getGraduationRules(aSel.deptId, aSel.admissionYear);
    const histBanner = document.getElementById("auditHistoryBanner");

    if (deptObj && aSel.admissionYear < deptObj.foundedYear) {
      histBanner.innerHTML = `<div class="notice-bar warn"><strong>歷史年分提示</strong>：${deptObj.name} 係於 <strong>${deptObj.foundedYear} 學年度</strong>設立，${aSel.admissionYear} 學年度尚未開辦此學系。</div>`;
    } else if (deptObj) {
      const matched = deptObj.history.find(h => aSel.admissionYear >= h.from && aSel.admissionYear <= h.to) || deptObj.history[0];
      histBanner.innerHTML = `<div class="notice-bar info"><strong>${rules.ruleLabel}</strong><br/>該年度系所名稱：<strong>${matched.name}</strong> — ${matched.note}</div>`;
    }

    const isSame = user?.role === "student" && user.deptId === aSel.deptId;
    const doneByCat = isSame ? (user.completedCreditsByCat || {}) : {};
    const plannedByCat = {};
    if (activePlan && isSame) {
      activePlan.courseUids.map(ST.getCourseByUid).filter(Boolean).forEach(c => {
        const ext = ST.checkExternalRequiredStatus(c, user);
        if (ext.isExternalRequired && ext.nameCollision) return;
        const catKey = (ext.isExternal || c.deptId === "taica" || c.deptId === "explore") ? "free_elec" : c.category;
        plannedByCat[catKey] = (plannedByCat[catKey] || 0) + c.credits;
      });
    }

    const totalDone = Object.values(doneByCat).reduce((a, b) => a + b, 0);
    const totalPlanned = Object.values(plannedByCat).reduce((a, b) => a + b, 0);
    const { min, max } = ST.getMinMaxCredits(aSel.grade);

    document.getElementById("auditStatsRow").innerHTML = `
      <div class="stat-card"><div class="stat-label">畢業總學分門檻</div><div class="stat-value">${rules.totalCredits}</div><div class="stat-sub">大學部標準</div></div>
      <div class="stat-card"><div class="stat-label">歷年已修畢</div><div class="stat-value" style="color:var(--accent);">${totalDone}</div><div class="stat-sub">${isSame ? "已連動學生紀錄" : "跨系預覽模式"}</div></div>
      <div class="stat-card"><div class="stat-label">本學期課表計入</div><div class="stat-value" style="color:var(--ok);">+${totalPlanned}</div><div class="stat-sub">已排除衝名 0 學分課</div></div>
      <div class="stat-card"><div class="stat-label">大${aSel.grade} 單學期限制</div><div class="stat-value">${min}–${max}</div><div class="stat-sub">大一至三 16-25；大四 9-25</div></div>
    `;

    document.getElementById("auditCategoryProgress").innerHTML = rules.categories.map(cat => {
      const done = doneByCat[cat.id] || 0;
      const planned = plannedByCat[cat.id] || 0;
      const donePct = Math.min(100, (done / cat.required) * 100);
      const planPct = Math.min(100 - donePct, (planned / cat.required) * 100);
      return `
        <div class="progress-row">
          <div class="progress-header">
            <span><strong>${cat.name}</strong> <span style="color:var(--ink-3); font-size:11.5px;">(${cat.note})</span></span>
            <span>已修 ${done} ＋ 本期 ${planned} ／ 須修 <strong>${cat.required}</strong> 學分</span>
          </div>
          <div class="progress-track">
            <div class="progress-done" style="width:${donePct}%"></div>
            <div class="progress-planned" style="width:${planPct}%"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  function selectTrack(trackId) {
    ST.state.auditSelection.selectedTrack = trackId;
    ST.saveState();
    ST.showToast(`已切換主修學程為：${DATA.EEB_TRACKS[trackId].shortName}`, "success");
    window.YZU_V5.MAIN.refreshCurrentView();
  }

  // ==================== 偏好推薦與自動多方案排課 ====================
  function renderRecommendView() {
    const user = ST.getCurrentUser();
    const activePlan = ST.getActivePlan();
    const kw = (document.getElementById("aiKeywordInput")?.value || "").trim().toLowerCase();
    const prefs = ST.state.aiPrefs;
    const primaryTrack = ST.state.auditSelection.selectedTrack || "smartinfo";

    const scored = ST.getTermCourses().map(c => {
      const elig = ST.evaluateEligibility(c, user);
      const conflicts = activePlan ? ST.findAllConflicts(c, activePlan.courseUids) : [];
      const inPlan = activePlan ? activePlan.courseUids.includes(c.uid) : false;

      if (prefs.has("eligibleOnly") && elig.status === "BLOCK") return null;
      if (prefs.has("noConflict") && !inPlan && conflicts.length > 0) return null;
      if (prefs.has("noEarly") && ST.hasEarlyEight(c)) return null;
      if (prefs.has("freeFriday") && ST.hasFridayClass(c)) return null;
      if (prefs.has("hasSeat") && !ST.hasRemainingSeat(c)) return null;

      let score = 45;
      const reasons = [];
      if (kw) {
        const hay = `${c.code} ${c.name} ${c.nameEn} ${c.deptName} ${c.instructor} ${(c.microPrograms || []).join(" ")}`.toLowerCase();
        if (hay.includes(kw)) { score += 45; reasons.push(`符合「${kw}」`); }
        else return null;
      }
      if (prefs.has("prioritizeTrack")) {
        if (user?.deptId === "ee-b" && c.trackIds.includes(primaryTrack)) { score += 28; reasons.push(`主修${DATA.EEB_TRACKS[primaryTrack].shortName}`); }
        else if (user?.deptId === "ee-b" && c.trackIds.length > 0) { score += 24; reasons.push("補足跨學程選修"); }
        else if (c.deptId === user?.deptId) { score += 24; reasons.push("本系開課優先"); }
      }
      if (prefs.has("noExam") && !c.workloadProfile.hasFinalExam) { score += 16; reasons.push("無期末筆試"); }
      if (c.category === "ge") { score += 10; reasons.push(`通識・${c.geDomain}`); }
      if (ST.hasRemainingSeat(c)) { score += 8; reasons.push(`餘 ${c.capacity - c.enrolled}`); }
      if (c.isEMI) { score += 4; reasons.push("EMI"); }

      return { course: c, score: Math.min(99, score), reasons, inPlan };
    }).filter(Boolean).sort((a, b) => b.score - a.score);

    const top = scored.slice(0, 18);
    document.getElementById("aiRecSummary").textContent = `從全校 ${ST.getTermCourses().length} 門中篩出 ${scored.length} 門，顯示前 ${top.length} 門高適配課程`;

    document.getElementById("aiRecGrid").innerHTML = top.length === 0
      ? `<div style="color:var(--ink-3); padding:16px;">沒有符合條件的課程，請放寬偏好或關鍵字（例如取消「週五空堂」）。</div>`
      : top.map(item => {
        const c = item.course;
        return `
          <div class="course-card">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:5px;">
              <div>
                <div class="course-code-row"><span class="tag solid">${c.code} ${c.section}</span><span class="tag">${c.credits}學分</span></div>
                <div class="course-name" style="font-size:14.5px;">${c.name}</div>
              </div>
              <span class="tag ok">適配 ${item.score}%</span>
            </div>
            <div style="font-size:12px; color:var(--ink-3); margin-bottom:7px;">
              ${c.deptName}｜${c.instructor}｜${ST.formatSlotsHuman(c.slots)}｜${c.enrolled}/${c.capacity}
            </div>
            <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:9px;">
              ${item.reasons.map(r => `<span class="tag">${r}</span>`).join("")}
            </div>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-xs" onclick="window.YZU_V5.MAIN.openSyllabus('${c.uid}', 'zh')">課綱</button>
              <button class="btn btn-xs" onclick="window.YZU_V5.MAIN.toggleBookmark('${c.uid}')">收藏</button>
              ${user.role === "student" ? (
                item.inPlan
                  ? `<button class="btn btn-xs" disabled>已在課表</button>`
                  : `<button class="btn btn-primary btn-xs" onclick="window.YZU_V5.MAIN.tryAddCourse('${c.uid}')">加入課表</button>`
              ) : ""}
            </div>
          </div>
        `;
      }).join("");
  }

  function generateAutoSchedules() {
    const user = ST.getCurrentUser();
    if (!user || user.role !== "student") return;
    const { min } = ST.getMinMaxCredits(user.grade);
    const primaryTrack = ST.state.auditSelection.selectedTrack || "smartinfo";
    const eligible = ST.getTermCourses().filter(c => ST.evaluateEligibility(c, user).status !== "BLOCK" && c.credits > 0);

    function build(title, desc, mode) {
      const picked = [];
      let cr = 0;
      const pool = [...eligible].sort((a, b) => {
        const sc = c => {
          let s = 0;
          if (c.deptId === user.deptId) s += 35;
          if (c.deptId === user.deptId && c.grade === user.grade) s += 20;
          if (c.category === "dept_req" && c.deptId === user.deptId) s += 30;
          if (mode === "safe" && ST.hasRemainingSeat(c) && (c.capacity - c.enrolled) >= 8) s += 32;
          if (mode === "light" && !c.workloadProfile.hasFinalExam) s += 32;
          if (mode === "light" && !ST.hasEarlyEight(c)) s += 20;
          if (mode === "main" && c.trackIds.includes(primaryTrack)) s += 30;
          if (c.category === "ge" || c.category === "common") s += 14;
          return s;
        };
        return sc(b) - sc(a);
      });
      for (const c of pool) {
        if (cr >= min + 2) break;
        if (mode === "light" && ST.hasEarlyEight(c)) continue;
        if (mode === "safe" && !ST.hasRemainingSeat(c)) continue;
        if (picked.some(x => x.code === c.code)) continue;
        if (ST.findAllConflicts(c, picked.map(x => x.uid)).length > 0) continue;
        picked.push(c);
        cr += c.credits;
      }
      return { title, desc, courses: picked, credits: cr };
    }

    ST.state.aiGeneratedBundles = [
      build("主力推薦：本系核心版", "優先鎖定本系核心與主修學程", "main"),
      build("備用方案 1：穩上免搶版", "優先選擇尚有充裕餘額之課程", "safe"),
      build("備用方案 2：無早八減壓版", "避開早八並優先無期末筆試課程", "light")
    ];

    const box = document.getElementById("aiAutoPlanResult");
    box.classList.remove("hidden");
    box.innerHTML = `
      <div class="panel reveal-anim">
        <div class="panel-header">
          <div><div class="panel-title">已依全校 ${ST.state.currentTerm} 真實課表生成 3 組零衝堂方案</div></div>
          <button class="btn btn-primary btn-sm" onclick="window.YZU_V5.AUDIT.applyAllAiBundles()">全部匯入並比較</button>
        </div>
        <div class="compare-grid">
          ${ST.state.aiGeneratedBundles.map((b, i) => `
            <div class="compare-card">
              <strong style="font-size:13.5px;">${b.title}</strong>
              <div style="font-size:11.5px; color:var(--ink-3); margin:3px 0 7px;">${b.desc}（${b.credits} 學分）</div>
              <div style="font-size:12px; margin-bottom:9px;">${b.courses.map(c => `• ${c.code} ${c.section} ${c.name} (${c.credits}學分)`).join("<br/>")}</div>
              <button class="btn btn-primary btn-xs btn-full" onclick="window.YZU_V5.AUDIT.applySingleAiBundle(${i})">套用此方案</button>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function applySingleAiBundle(i) {
    const user = ST.getCurrentUser();
    const b = ST.state.aiGeneratedBundles?.[i];
    if (!b || !user) return;
    ST.pushUndo(`套用自動排課方案：${b.title}`);
    const store = ST.getUserPlanStore(user.id, ST.state.currentTerm);
    const np = { id: `ai-${Date.now()}`, name: b.title, courseUids: b.courses.map(c => c.uid), fallbackRules: [] };
    store.plans.push(np);
    store.activePlanId = np.id;
    ST.saveState();
    ST.showToast(`已套用「${b.title}」並切換至互動課表。`, "success");
    window.YZU_V5.MAIN.navigate("timetable", "timetable");
  }

  function applyAllAiBundles() {
    const user = ST.getCurrentUser();
    if (!ST.state.aiGeneratedBundles || !user) return;
    ST.pushUndo("匯入 3 組自動排課方案");
    const store = ST.getUserPlanStore(user.id, ST.state.currentTerm);
    ST.state.aiGeneratedBundles.forEach((b, idx) => {
      store.plans.push({ id: `ai-${Date.now()}-${idx}`, name: b.title, courseUids: b.courses.map(c => c.uid), fallbackRules: [] });
    });
    store.activePlanId = store.plans[store.plans.length - 3].id;
    ST.saveState();
    ST.state.timetableToolTab = "compare";
    ST.showToast("已匯入 3 組方案，切換至多方案比較視角。", "success");
    window.YZU_V5.MAIN.navigate("timetable", "timetable");
  }

  return {
    renderAuditView,
    selectTrack,
    renderRecommendView,
    generateAutoSchedules,
    applySingleAiBundle,
    applyAllAiBundles
  };
})();
