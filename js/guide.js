// ============================================================================
// YZU Smart Course v5.0 — js/guide.js
// 完整使用說明彈窗（含 v5 改版操作變動對照、快速上手、進階功能實測與手機操作 FAQ）
// 以及鍵盤快捷鍵與動態介面輔助
// ============================================================================

window.YZU_V5 = window.YZU_V5 || {};

window.YZU_V5.GUIDE = (() => {
  let activeGuideTab = "changes";

  const TABS = [
    { id: "changes", label: "v5 改版操作變動" },
    { id: "quickstart", label: "三步驟快速上手" },
    { id: "advanced", label: "進階功能實測教學" },
    { id: "mobilefaq", label: "手機操作與常見問題" }
  ];

  function openGuide(tabId = "changes") {
    activeGuideTab = tabId;
    renderGuideModal();
    document.getElementById("guideModal")?.classList.remove("hidden");
  }

  function closeGuide() {
    document.getElementById("guideModal")?.classList.add("hidden");
  }

  function switchGuideTab(tabId) {
    activeGuideTab = tabId;
    renderGuideModal();
  }

  function renderGuideModal() {
    const tabsEl = document.getElementById("guideTabs");
    const bodyEl = document.getElementById("guideBody");
    if (!tabsEl || !bodyEl) return;

    tabsEl.innerHTML = TABS.map(t => `
      <button type="button" class="guide-tab-btn ${activeGuideTab === t.id ? "active" : ""}"
        onclick="window.YZU_V5.GUIDE.switchGuideTab('${t.id}')">${t.label}</button>
    `).join("");

    bodyEl.className = "reveal-anim";
    if (activeGuideTab === "changes") {
      bodyEl.innerHTML = `
        <div class="notice-bar info">
          如果您之前使用過 v3／v4 版本，請先看這份操作位置變動對照，能立刻找到每個功能的新入口：
        </div>
        <div class="guide-step-card">
          <h4>1. 頂部導覽改為「四大分類＋次級選單」（不再一整排擠在一起）</h4>
          <ul>
            <li><strong>課程選單</strong>：整併「全校課程總覽」、「偏好推薦與自動排課」、「稍後再看（收藏夾）」三項功能，點選後由下方次級列切換。</li>
            <li><strong>互動課表</strong>：右側原本一次堆疊的四個大區塊，改為「空堂補課／避雷雷達／落選備援／分享與比對／多方案比較」五個分類分頁，切換更清爽。</li>
            <li><strong>學分審核</strong>：獨立顯示「電機乙組三層式選修規則引擎」與「90～115 學年度歷年畢業學分審核」。</li>
            <li><strong>管理與工具</strong>：整併「教師開課管理」與「資料備份與重設」。</li>
          </ul>
        </div>
        <div class="guide-step-card">
          <h4>2. 全校 21 組各系快速登入（依六大學院分頁選擇）</h4>
          <p>登入畫面不再只有 4 個系，已涵蓋全校六大學院 19 個學士班與專任教師共 21 組帳號。請先點擊上方學院分頁（如電通、資訊、工程、管院、人社、醫護、教師），再點對應系所卡片即可登入，系統會自動載入該系真實 1151 零衝堂課表。</p>
        </div>
        <div class="guide-step-card">
          <h4>3. 新增「夜間模式」與「復原上一步」</h4>
          <ul>
            <li><strong>夜間模式</strong>：點擊登入頁右上角或主系統頂部「切換夜間模式」，整站（含雷達圖與匯出 PNG）即時轉為深色底色並自動記住設定。</li>
            <li><strong>復原上一步</strong>：誤刪課程、誤清空課表或換班後後悔，點擊頂部「復原上一步」即可退回前一個狀態（最多 25 步）。</li>
          </ul>
        </div>
        <div class="guide-step-card">
          <h4>4. 手機版操作優化</h4>
          <p>手機進入時會自動切換為「固定底部導覽列（課程／課表／審核／更多）」；找課篩選列預設折疊以節省螢幕空間；互動課表可點擊「手機單日條列」以週一至週五逐日瀏覽與補課。</p>
        </div>
      `;
    } else if (activeGuideTab === "quickstart") {
      bodyEl.innerHTML = `
        <div class="guide-step-card">
          <h4>步驟一：選擇所屬系所身分與學期</h4>
          <p>在登入頁選擇學院與學系（或進入系統後從頂部下拉選單切換身分與 1151／1152 學期）。登入後即可直通全校 1,632 門課的即時名額與雙語課綱，無須重複登入。</p>
        </div>
        <div class="guide-step-card">
          <h4>步驟二：篩選課程、先收藏或直接加入課表</h4>
          <p>在「課程選單 → 全校課程總覽」可用關鍵字（支援按鍵盤 <code>/</code> 快速聚焦搜尋框）、系所、年級、學程或快速標籤（只看本系、排除早八、尚有餘額、無期末筆試）篩選。猶豫中的課可點「稍後再看」集中比較；確定要修則點「加入課表」。</p>
        </div>
        <div class="guide-step-card">
          <h4>步驟三：切到「互動課表」調整空堂、避雷與備案</h4>
          <p>切換至「互動課表」後，可直接點任一空白格子啟動「空堂補課」；並切到「避雷雷達」檢查早八／午休／期末專題壓力，或在「落選備援」綁定熱門選修的替代組合。</p>
        </div>
      `;
    } else if (activeGuideTab === "advanced") {
      bodyEl.innerHTML = `
        <div class="guide-step-card">
          <h4>實測 A：電機乙組三層式規則引擎＋外系必修衝名偵測</h4>
          <p>以 <strong>林柏翰 (電機乙組大三 s1131208)</strong> 登入，在課程總覽將「課程屬性」選為「外系必修」：</p>
          <ul>
            <li>加選資工系 <strong>CS203 A 資料結構</strong>：跳出黃色提示框，暫列「待系辦核准之自由選修」。</li>
            <li>加選資工系 <strong>CS147 A 微積分（一）</strong>：偵測與本系必修衝名，判定為 0 學分不予重複採計。</li>
          </ul>
        </div>
        <div class="guide-step-card">
          <h4>實測 B：衝堂一鍵換班（One-Click Swap）</h4>
          <p>以 <strong>s1131208</strong> 在預設 Plan A 嘗試加選 <strong>EEB303 A 通訊系統</strong>（週二 2-4 節）：系統偵測與 <strong>GE204 A</strong> 衝堂，於彈窗直接推薦「一鍵將 GE204 A 換至 GE204 B 並同步加選 EEB303 A」。</p>
        </div>
        <div class="guide-step-card">
          <h4>實測 C：精細版 3 節選修落選換 2+2 節組合</h4>
          <p>在「互動課表 → 落選備援」中，Plan A 已預先綁定：若熱門選修 <strong>EEB333 A 資料庫程式設計（29/30）</strong> 沒上，點一下「模擬落選・執行替換」即可自動改選 <strong>CL201 A 經典選讀 (2學分)</strong> ＋ <strong>LC205 A 主題式英文 (2學分)</strong>（兩門皆大二起擋修）。</p>
        </div>
      `;
    } else {
      bodyEl.innerHTML = `
        <details class="faq-item" open>
          <summary>手機上要怎麼點空堂補課、不會太小不好點嗎？</summary>
          <div class="faq-body">在互動課表上方點擊「手機單日條列」，課表會變成週一至週五逐日清單，每個空堂右側都有清楚的「補課」按鈕；若習慣看整週格子，也可切回「週格檢視」左右滑動（左側節次欄會自動固定）。</div>
        </details>
        <details class="faq-item">
          <summary>我在電腦排好的課表，怎麼帶到手機繼續看？</summary>
          <div class="faq-body">切換到「互動課表 → 分享與比對」，點擊「複製」取得 <code>YZU5-1151:...</code> 分享代碼傳給自己，在手機打開網站後貼上並點「比對」或於「管理與工具 → 資料備份與重設」下載 JSON 備份。</div>
        </details>
        <details class="faq-item">
          <summary>不小心把整個課表清空或刪錯課怎麼辦？</summary>
          <div class="faq-body">點擊頁面上方的「復原上一步」按鈕即可立即還原；系統會保留最近 25 個排課與收藏操作紀錄。</div>
        </details>
        <details class="faq-item">
          <summary>「稍後再看（收藏夾）」與「偏好推薦」搬去哪裡了？</summary>
          <div class="faq-body">v5 將它們統一歸類在「課程選單」主分類底下，點選頂部「課程選單」（手機版點底部「課程」），再從上方次級列即可一鍵切換「全校課程總覽」、「偏好推薦與自動排課」與「稍後再看」。</div>
        </details>
        <details class="faq-item">
          <summary>鍵盤有哪些快捷鍵？</summary>
          <div class="faq-body">在課程總覽頁面按 <code>/</code> 可直接聚焦課程搜尋框；按 <code>Esc</code> 可快速關閉課綱抽屜、衝堂視窗或本使用說明視窗。</div>
        </details>
      `;
    }
  }

  function bindGlobalShortcuts() {
    if (typeof document === "undefined") return;
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        closeGuide();
        window.YZU_V5.TIMETABLE?.closeConflictSwapModal();
        window.YZU_V5.MAIN?.closeSyllabus();
      } else if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        const searchEl = document.getElementById("searchInput");
        if (searchEl && !document.getElementById("view-catalog")?.classList.contains("hidden")) {
          e.preventDefault();
          searchEl.focus();
        }
      }
    });
  }

  return {
    openGuide,
    closeGuide,
    switchGuideTab,
    bindGlobalShortcuts
  };
})();
