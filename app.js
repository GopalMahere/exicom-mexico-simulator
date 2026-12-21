/**
 * EXICOM | MEXICO MARKET ENTRY SIMULATOR
 * Main Reactive Application Controller, State Persistence, Modals & Import/Export
 */

(function () {
  const STORAGE_KEY = "exicom_mexico_simulator_v1";
  const D = window.EXICOM_DATA;
  const C = window.EXICOM_CALC;
  const CH = window.EXICOM_CHARTS;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createInitialState() {
    return {
      activeModule: "mod-1",
      currency: "USD",
      towercos: deepClone(D.DEFAULT_TOWERCOS),
      tariffs: deepClone(D.DEFAULT_TARIFFS),
      gaps: deepClone(D.DEFAULT_GAPS),
      landedCost: deepClone(D.DEFAULT_LANDED_COST),
      strategy: deepClone(D.DEFAULT_STRATEGY),
      criteria: deepClone(D.DEFAULT_CRITERIA),
      scores: deepClone(D.DEFAULT_SCORES),
      ui: {
        dashScope: "split",
        tcSearch: "",
        tcFilterAsset: "ALL",
        tcFilterConf: "ALL",
        tcFilterVerified: "ALL",
        tcSort: "towers-desc",
        tcSelectedIds: [],
        tarCategory: "ALL",
        tarSearch: "",
        tarSelectedIds: []
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      return {
        ...base,
        ...parsed,
        landedCost: { ...base.landedCost, ...(parsed.landedCost || {}) },
        strategy: {
          ...base.strategy,
          ...(parsed.strategy || {}),
          modelA: { ...base.strategy.modelA, ...(parsed.strategy?.modelA || {}) },
          modelB: { ...base.strategy.modelB, ...(parsed.strategy?.modelB || {}) },
          demand: { ...base.strategy.demand, ...(parsed.strategy?.demand || {}) }
        },
        ui: { ...base.ui, ...(parsed.ui || {}) }
      };
    } catch (_err) {
      return createInitialState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const badge = document.getElementById("save-status");
      if (badge) {
        const now = new Date();
        badge.textContent = `Saved locally (${now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`;
      }
    } catch (_err) {
      // Ignore storage quota errors cleanly
    }
  }

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    const s = String(url || "").trim();
    if (/^https?:\/\//i.test(s)) return s;
    return "";
  }

  function containsPiiWarning(text) {
    const s = String(text || "");
    const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(s);
    const hasPhone = /(\+?\d{1,3}[\s-]?)?(\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})/.test(s);
    return hasEmail || hasPhone;
  }

  function fmt(usd, decimals = 2) {
    return C.formatMoney(usd, state.currency, state.landedCost.fxUsdToMxn, state.landedCost.fxUsdToInr, decimals);
  }

  function fmtShort(usd) {
    return C.formatShortMoney(usd, state.currency, state.landedCost.fxUsdToMxn, state.landedCost.fxUsdToInr);
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /* ==================== NAVIGATION & GLOBAL CONTROLS ==================== */
  function setActiveModule(modId) {
    state.activeModule = modId;
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      const isMatch = btn.getAttribute("data-module") === modId;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
    document.querySelectorAll(".module-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === modId);
    });
    saveState();
    renderAll();
  }

  function bindGlobalEvents() {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => setActiveModule(btn.getAttribute("data-module")));
    });

    document.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => setActiveModule(btn.getAttribute("data-jump")));
    });

    const curSel = document.getElementById("global-currency");
    const fxMxn = document.getElementById("global-fx-mxn");
    const fxInr = document.getElementById("global-fx-inr");

    curSel.value = state.currency;
    fxMxn.value = state.landedCost.fxUsdToMxn;
    fxInr.value = state.landedCost.fxUsdToInr;

    curSel.addEventListener("change", () => {
      state.currency = curSel.value;
      saveState();
      renderAll();
    });

    fxMxn.addEventListener("input", () => {
      const v = Math.max(1, Number(fxMxn.value) || 20.1);
      state.landedCost.fxUsdToMxn = v;
      state.strategy.fxUsdToMxn = v;
      saveState();
      renderAll();
    });

    fxInr.addEventListener("input", () => {
      state.landedCost.fxUsdToInr = Math.max(1, Number(fxInr.value) || 85.5);
      saveState();
      renderAll();
    });

    const scopeSel = document.getElementById("dash-scope-select");
    scopeSel.value = state.ui.dashScope || "split";
    scopeSel.addEventListener("change", () => {
      state.ui.dashScope = scopeSel.value;
      saveState();
      renderAll();
    });

    document.getElementById("btn-reset-all").addEventListener("click", () => {
      if (confirm("Reset all databases, tariffs, scores, and simulator inputs back to the verified research baseline?")) {
        localStorage.removeItem(STORAGE_KEY);
        state = createInitialState();
        curSel.value = state.currency;
        fxMxn.value = state.landedCost.fxUsdToMxn;
        fxInr.value = state.landedCost.fxUsdToInr;
        syncInputValues();
        saveState();
        renderAll();
      }
    });

    document.getElementById("btn-export-summary").addEventListener("click", exportFullProjectSummary);
    document.getElementById("btn-print-report").addEventListener("click", printExecutiveReport);
    document.getElementById("btn-print-task3").addEventListener("click", printExecutiveReport);

    // Modal close
    document.getElementById("modal-close-btn").addEventListener("click", closeModal);
    document.getElementById("modal-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") closeModal();
    });
  }

  /* ==================== MODAL ENGINE ==================== */
  function openModal(title, bodyHtml, footerButtons = [], wide = false) {
    const backdrop = document.getElementById("modal-backdrop");
    const box = document.getElementById("modal-box");
    const titleEl = document.getElementById("modal-title");
    const bodyEl = document.getElementById("modal-body");
    const footerEl = document.getElementById("modal-footer");

    box.classList.toggle("modal-wide", Boolean(wide));
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    footerEl.innerHTML = "";

    footerButtons.forEach((btnCfg) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `btn ${btnCfg.className || ""}`;
      btn.textContent = btnCfg.label;
      btn.addEventListener("click", btnCfg.onClick);
      footerEl.appendChild(btn);
    });

    backdrop.classList.add("open");
  }

  function closeModal() {
    document.getElementById("modal-backdrop").classList.remove("open");
  }

  /* ==================== MODULE 1: EXECUTIVE DASHBOARD ==================== */
  function renderDashboard(landedRes, breakEvenRes, rankingRes, task3Rec) {
    const towercos = state.towercos;
    const tcMetrics = C.computeTowerCoMetrics(towercos);
    const scope = state.ui.dashScope || "split";
    const sim = breakEvenRes.sim;
    const beDisplay = breakEvenRes.operatingBreakEvenVolume !== null
      ? `${breakEvenRes.operatingBreakEvenVolume.toLocaleString()} / yr`
      : "Not viable";

    let towerKpiLabel = "Disclosed Towers vs. Sites (MX)";
    let towerKpiVal = "Data not available";
    let towerKpiSub = "No disclosed counts";
    let towerKpiBadge = `<span class="badge badge-verified">Separated</span>`;
    let towerKpiSm = false;

    if (tcMetrics.disclosedCount > 0) {
      if (scope === "towers-only") {
        towerKpiLabel = "Commercial Tower-Only Floors (MX)";
        towerKpiVal = tcMetrics.pureTowerFloorCount > 0 ? `${tcMetrics.pureTowerFloorsSum.toLocaleString()}+` : "Data not available";
        towerKpiSub = `${tcMetrics.pureTowerFloorCount} pure-tower floors (MTP+MXT); excludes ${tcMetrics.broadSitesSum.toLocaleString()} 'sites' & ${tcMetrics.stateUtilitySum.toLocaleString()} CFE utility`;
        towerKpiBadge = `<span class="badge badge-verified">Strict Towers</span>`;
      } else if (scope === "sites-plus-towers") {
        towerKpiLabel = "Commercial Disclosed (Mixed Units)";
        towerKpiVal = tcMetrics.commercialMixedSum.toLocaleString();
        towerKpiSub = `Mixed: ${tcMetrics.broadSitesSum.toLocaleString()} broad 'sites' + ${tcMetrics.pureTowerFloorsSum.toLocaleString()} tower floors (excludes ${tcMetrics.stateUtilitySum.toLocaleString()} CFE)`;
        towerKpiBadge = `<span class="badge badge-warning">Mixed Units</span>`;
      } else {
        towerKpiLabel = "Verified Fleet by Definition (MX)";
        towerKpiVal = `${tcMetrics.pureTowerFloorsSum.toLocaleString()} towers · ${tcMetrics.broadSitesSum.toLocaleString()} sites`;
        towerKpiSub = `Separated to prevent mixing: ${tcMetrics.pureTowerFloorCount} tower floors + ${tcMetrics.broadSiteCount} site portfolios · CFE utility (${tcMetrics.stateUtilitySum.toLocaleString()}) excluded`;
        towerKpiSm = true;
      }
    }

    const kpiData = [
      {
        label: "Identified TowerCos & Infra Ops",
        value: tcMetrics.totalCompanies > 0 ? String(tcMetrics.totalCompanies) : "Data not available",
        sub: `${towercos.filter((t) => t.assetType === "Pure-Play Commercial TowerCo").length} pure-play · ${towercos.filter((t) => t.assetType !== "Pure-Play Commercial TowerCo").length} diversified/CFE/partner`,
        badge: `<span class="badge badge-verified">Task 1</span>`,
        accent: "accent-indigo"
      },
      {
        label: "Verified Ownership Coverage",
        value: tcMetrics.totalCompanies > 0 ? `${tcMetrics.verifiedOwnerCount} / ${tcMetrics.totalCompanies}` : "Data not available",
        sub: tcMetrics.totalCompanies > 0 ? `${Math.round((tcMetrics.verifiedOwnerCount / tcMetrics.totalCompanies) * 100)}% parent/investor verified` : "No records",
        badge: `<span class="badge badge-verified">Verified</span>`,
        accent: "accent-teal"
      },
      {
        label: towerKpiLabel,
        value: towerKpiVal,
        sub: towerKpiSub,
        badge: towerKpiBadge,
        accent: "accent-blue",
        smText: towerKpiSm
      },
      {
        label: "Research Evidence Coverage",
        value: tcMetrics.totalCompanies > 0 ? `${tcMetrics.countCoveragePct}%` : "Data not available",
        sub: `${tcMetrics.disclosedCount} numeric disclosures (${tcMetrics.undisclosedCount} blank) · ${tcMetrics.confACount} Conf. A`,
        badge: `<span class="badge badge-info">Audit Trail</span>`,
        accent: "accent-purple"
      },
      {
        label: "Model A Unit Cost (India Export)",
        value: fmt(sim.modelA.allInUnitInclAmort),
        sub: "All-In Unit Cost @ selected volume",
        breakdown: [
          ["Variable Unit (incl. tax)", fmt(sim.modelA.variableActiveUnit)],
          ["Fixed Retainer / Unit", fmt(sim.modelA.fixedPerUnit)],
          ["CapEx Amortisation / Unit", fmt(0)]
        ],
        badge: `<span class="badge badge-hypo">Hypothetical</span>`,
        accent: "accent-indigo"
      },
      {
        label: "Model B Unit Cost (Mex Assembly)",
        value: fmt(sim.modelB.allInUnitInclAmort),
        sub: "Fully Loaded (incl. CapEx Amort.)",
        breakdown: [
          ["Variable Unit (incl. tax)", fmt(sim.modelB.variableActiveUnit)],
          ["Annual OpEx Overhead / Unit", fmt(sim.modelB.fixedPerUnit)],
          ["All-In Ex-CapEx / Unit", fmt(sim.modelB.allInUnitExCapex)],
          ["CapEx Amortisation / Unit", fmt(sim.modelB.amortCapexPerUnit)]
        ],
        badge: `<span class="badge badge-hypo">Hypothetical</span>`,
        accent: "accent-teal"
      },
      {
        label: `Annual Cost @ ${sim.demand.toLocaleString()} Units`,
        value: `${fmtShort(sim.modelA.totalAnnual)} vs ${fmtShort(sim.modelB.totalAnnualExCapex)}`,
        sub: `OpEx Winner: ${breakEvenRes.recommendedModelAtDemand}`,
        breakdown: [
          ["OpEx Basis (A vs B)", `${fmtShort(sim.modelA.totalAnnual)} vs ${fmtShort(sim.modelB.totalAnnualExCapex)}`],
          ["Incl. CapEx Amort (A vs B)", `${fmtShort(sim.modelA.totalAnnual)} vs ${fmtShort(sim.modelB.totalAnnualInclAmort)}`],
          ["Annual OpEx Delta (A − B)", fmt(breakEvenRes.annualSavingsOpex, 0)]
        ],
        badge: `<span class="badge badge-hypo">Hypothetical</span>`,
        accent: "accent-amber"
      },
      {
        label: "1st Target & Break-Even Volume",
        value: task3Rec.topCompany ? task3Rec.topCompany.split("(")[0].trim() : "Data not available",
        sub: `Operating BEP (Ex-CapEx): ${beDisplay}`,
        breakdown: [
          ["Amortized BEP (Incl. CapEx)", breakEvenRes.amortizedBreakEvenVolume !== null ? `${breakEvenRes.amortizedBreakEvenVolume.toLocaleString()} / yr` : "Not viable"],
          ["Payback Period", breakEvenRes.paybackStatus]
        ],
        badge: `<span class="badge badge-verified">Task 3 + Mod 6</span>`,
        accent: "accent-teal",
        smText: true
      }
    ];

    document.getElementById("dash-kpis").innerHTML = kpiData.map((k) => `
      <div class="kpi-card ${k.accent}">
        <div class="kpi-top">
          <span class="kpi-label">${esc(k.label)}</span>
          ${k.badge}
        </div>
        <div class="kpi-value ${k.smText ? "sm-text" : ""}">${esc(k.value)}</div>
        <div class="kpi-sub">${esc(k.sub)}</div>
        ${k.breakdown ? `<div class="kpi-breakdown">${k.breakdown.map(([lbl, val]) => `<div class="kpi-line"><span>${esc(lbl)}</span><strong>${esc(val)}</strong></div>`).join("")}</div>` : ""}
      </div>
    `).join("");

    CH.renderTowerCoChart("chart-dash-towerco", state.towercos);
    CH.renderUnitCostCompareChart("chart-dash-supply", sim, state.currency, state.landedCost.fxUsdToMxn, state.landedCost.fxUsdToInr);
    CH.renderCostCompositionChart("chart-dash-composition", landedRes, state.currency, state.landedCost.fxUsdToMxn, state.landedCost.fxUsdToInr);
    CH.renderBreakEvenChart("chart-dash-breakeven", breakEvenRes, state.currency, state.landedCost.fxUsdToMxn, state.landedCost.fxUsdToInr);

    const primaryTariff = state.tariffs.find((t) => t.isSelectedPrimary) || state.tariffs[0];
    document.getElementById("dash-exec-summary").innerHTML = `
      <div class="grid-3" style="margin-bottom:0;">
        <div class="summary-tile tile-teal">
          <h4 style="margin:0 0 6px; color:var(--navy-900);">1. Recommended Entry Customer (Task 3)</h4>
          <p style="margin:0; font-size:13px; color:var(--slate-700);">
            <strong>${esc(task3Rec.topCompany)}</strong> ranks #1 (${task3Rec.topScore ? task3Rec.topScore.toFixed(1) : "—"}/100) by pairing verifiable commercial tower scale (&gt;3,750 towers) with PE-backed independent procurement—avoiding Telcel/América Móvil lock-in, CFE public-tender friction, and fiber-heavy operators.
          </p>
        </div>
        <div class="summary-tile tile-indigo">
          <h4 style="margin:0 0 6px; color:var(--navy-900);">2. 2026 Tariff &amp; NOM Regulatory Finding (Task 2)</h4>
          <p style="margin:0; font-size:13px; color:var(--slate-700);">
            Official TIGIE code <strong>${esc(primaryTariff ? primaryTariff.nationalCode : "8507.60.01 00")}</strong> lists <strong>${primaryTariff ? primaryTariff.igiPct : 0}% IGI</strong> (+0.8% DTA, 16% IVA), verified against Dec 29, 2025 &amp; Apr 23, 2026 DOF reforms—yet industrial exclusion from <strong>NOM-024 ("Únicamente: De uso doméstico")</strong> requires formal broker/DGN clearance. Bare steel enclosures risk <strong>35% IGI (7326.90.99)</strong>.
          </p>
        </div>
        <div class="summary-tile tile-amber">
          <h4 style="margin:0 0 6px; color:var(--navy-900);">3. Supply-Chain Strategy Verdict</h4>
          <p style="margin:0; font-size:13px; color:var(--slate-700);">
            At <strong>${sim.demand.toLocaleString()} batteries/yr</strong> (hypothetical scenario), Model A All-In = <strong>${fmt(sim.modelA.allInUnitInclAmort)}/u</strong> vs Model B OpEx = <strong>${fmt(sim.modelB.allInUnitExCapex)}/u</strong> (Fully Loaded incl. CapEx = <strong>${fmt(sim.modelB.allInUnitInclAmort)}/u</strong>). Export-first from India avoids ${fmt(sim.modelB.initialCapEx, 0)} CapEx &amp; USMCA origin risk until anchor volume clears BEP (${esc(beDisplay)}).
          </p>
        </div>
      </div>
    `;
  }

  /* ==================== MODULE 2: TOWERCO DATABASE ==================== */
  function getFilteredSortedTowerCos() {
    const q = state.ui.tcSearch.trim().toLowerCase();
    const assetF = state.ui.tcFilterAsset || "ALL";
    const conf = state.ui.tcFilterConf;
    const ver = state.ui.tcFilterVerified;
    const sort = state.ui.tcSort;

    const list = state.towercos.filter((t) => {
      if (assetF !== "ALL" && (t.assetType || "Pure-Play Commercial TowerCo") !== assetF) return false;
      if (conf !== "ALL" && t.confidence !== conf) return false;
      const hasCount = t.towersMexico !== null && t.towersMexico !== undefined && t.towersMexico !== "" && Number.isFinite(Number(t.towersMexico));
      if (ver === "VERIFIED" && !hasCount) return false;
      if (ver === "BLANK" && hasCount) return false;
      if (q) {
        const hay = `${t.company} ${t.assetType || ""} ${t.overlapRisk || ""} ${t.ownership} ${t.countUnit || ""} ${t.otherCountries} ${t.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const aNum = (a.towersMexico !== null && a.towersMexico !== "" && Number.isFinite(Number(a.towersMexico))) ? Number(a.towersMexico) : null;
      const bNum = (b.towersMexico !== null && b.towersMexico !== "" && Number.isFinite(Number(b.towersMexico))) ? Number(b.towersMexico) : null;

      if (sort === "towers-desc") {
        if (aNum === null && bNum === null) return a.company.localeCompare(b.company);
        if (aNum === null) return 1;
        if (bNum === null) return -1;
        return bNum - aNum;
      }
      if (sort === "towers-asc") {
        if (aNum === null && bNum === null) return a.company.localeCompare(b.company);
        if (aNum === null) return 1;
        if (bNum === null) return -1;
        return aNum - bNum;
      }
      if (sort === "conf-asc") {
        return a.confidence.localeCompare(b.confidence) || a.company.localeCompare(b.company);
      }
      return a.company.localeCompare(b.company);
    });

    return list;
  }

  function renderTowerCoModule() {
    const rows = getFilteredSortedTowerCos();
    const tbody = document.getElementById("tc-table-body");
    const m = C.computeTowerCoMetrics(state.towercos);
    document.getElementById("tc-stats-summary").textContent = `Showing ${rows.length}/${m.totalCompanies} (${m.pureTowerFloorsSum.toLocaleString()} tower floors · ${m.broadSitesSum.toLocaleString()} sites · ${m.stateUtilitySum.toLocaleString()} CFE · ${m.undisclosedCount} blank)`;
    document.getElementById("tc-selected-count").textContent = state.ui.tcSelectedIds.length;

    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="11" class="text-muted" style="text-align:center; padding:24px;">Data not available — no TowerCo rows match the active filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((t) => {
      const hasCount = t.towersMexico !== null && t.towersMexico !== undefined && t.towersMexico !== "";
      const url = safeUrl(t.sourceUrl);
      const checked = state.ui.tcSelectedIds.includes(t.id) ? "checked" : "";
      const modelBadgeClass = t.assetType === "Pure-Play Commercial TowerCo"
        ? "badge-verified"
        : t.assetType === "State Utility Telecom Network"
          ? "badge-warning"
          : "badge-info";
      return `
        <tr class="${checked ? "row-selected" : ""}">
          <td><input type="checkbox" class="tc-row-check" data-id="${esc(t.id)}" ${checked} aria-label="Select ${esc(t.company)}" /></td>
          <td class="cell-wrap"><strong>${esc(t.company)}</strong></td>
          <td class="cell-wrap">
            <span class="badge ${modelBadgeClass}">${esc(t.assetType || "TowerCo")}</span>
            ${t.overlapRisk && t.overlapRisk !== "None" ? `<div class="field-hint" style="margin-top:4px; color:#92400E;">${esc(t.overlapRisk)}</div>` : ""}
          </td>
          <td class="cell-wrap">${esc(t.ownership || "Not verified")}</td>
          <td class="text-right tabular">
            ${hasCount ? `<strong>${Number(t.towersMexico).toLocaleString()}</strong><div class="field-hint">${esc(t.countUnit || "")}</div>` : `<span class="text-muted">Not verified (blank)</span><div class="field-hint">${esc(t.countUnit || "")}</div>`}
          </td>
          <td>${esc(t.asAtDate || "—")}</td>
          <td class="cell-wrap">${esc(t.otherCountries || "—")}</td>
          <td>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">Open ↗</a>` : `<span class="text-muted">No URL</span>`}</td>
          <td><span class="badge badge-conf-${esc(t.confidence)}">${esc(t.confidence)}</span></td>
          <td class="cell-notes">${esc(t.notes || "")}</td>
          <td style="white-space:nowrap;">
            <button class="btn btn-sm tc-edit-btn" data-id="${esc(t.id)}">Edit</button>
            <button class="btn btn-sm btn-danger tc-del-btn" data-id="${esc(t.id)}">Delete</button>
          </td>
        </tr>
      `;
    }).join("");

    tbody.querySelectorAll(".tc-row-check").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.getAttribute("data-id");
        if (cb.checked) {
          if (!state.ui.tcSelectedIds.includes(id)) state.ui.tcSelectedIds.push(id);
        } else {
          state.ui.tcSelectedIds = state.ui.tcSelectedIds.filter((x) => x !== id);
        }
        saveState();
        renderTowerCoModule();
      });
    });

    tbody.querySelectorAll(".tc-edit-btn").forEach((btn) => {
      btn.addEventListener("click", () => openTowerCoModal(btn.getAttribute("data-id")));
    });

    tbody.querySelectorAll(".tc-del-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const tc = state.towercos.find((x) => x.id === id);
        if (tc && confirm(`Delete "${tc.company}" from the TowerCo database?`)) {
          state.towercos = state.towercos.filter((x) => x.id !== id);
          state.ui.tcSelectedIds = state.ui.tcSelectedIds.filter((x) => x !== id);
          delete state.scores[id];
          saveState();
          renderAll();
        }
      });
    });
  }

  function openTowerCoModal(existingId = null) {
    const tc = existingId ? state.towercos.find((x) => x.id === existingId) : null;
    const assetModels = ["Pure-Play Commercial TowerCo", "Diversified Tower + Fiber / DAS", "Tower Developer / CFE Partner", "State Utility Telecom Network"];
    const tiers = [
      ["commercial-towers", "Commercial Towers (Tower-Only Count)"],
      ["commercial-sites", "Commercial Sites (Broad Sites incl. Rooftops/DAS)"],
      ["state-utility", "State Utility Network (Excluded from Commercial Sum)"],
      ["undisclosed", "Undisclosed / Not Verified"]
    ];
    const html = `
      <div class="callout callout-navy">
        <strong>Data Integrity Reminder:</strong>
        <span>Leave "Disclosed Count" empty if unverified—never guess. Distinguish "sites" vs "towers" and flag any CFE/fiber overlap. Do not enter personal PII.</span>
      </div>
      <div class="form-grid">
        <div class="field full">
          <label>Company Name *</label>
          <input type="text" id="m-tc-company" value="${esc(tc ? tc.company : "")}" placeholder="e.g., Mexico Telecom Partners (MTP)" />
        </div>
        <div class="field">
          <label>Asset / Business Model</label>
          <select id="m-tc-asset">${assetModels.map((m) => `<option value="${esc(m)}" ${tc?.assetType === m ? "selected" : ""}>${esc(m)}</option>`).join("")}</select>
        </div>
        <div class="field">
          <label>Comparability Tier</label>
          <select id="m-tc-tier">${tiers.map(([v, l]) => `<option value="${esc(v)}" ${tc?.comparabilityTier === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
        </div>
        <div class="field full">
          <label>Ownership (Parent company, investor, or operator affiliation)</label>
          <input type="text" id="m-tc-ownership" value="${esc(tc ? tc.ownership : "")}" placeholder="e.g., DigitalBridge & Macquarie JV" />
        </div>
        <div class="field">
          <label>Disclosed Count in Mexico (Leave blank if unknown)</label>
          <input type="number" id="m-tc-towers" min="0" step="1" value="${tc && tc.towersMexico !== null && tc.towersMexico !== "" ? esc(tc.towersMexico) : ""}" placeholder="Blank if unverified" />
        </div>
        <div class="field">
          <label>Reported Metric Unit (Sites vs Towers)</label>
          <input type="text" id="m-tc-unit" value="${esc(tc ? tc.countUnit : "Not disclosed")}" placeholder="e.g., Macro towers only OR Revenue-generating sites" />
        </div>
        <div class="field">
          <label>As At (Reporting Date)</label>
          <input type="text" id="m-tc-date" value="${esc(tc ? tc.asAtDate : "")}" placeholder="YYYY-MM-DD" />
        </div>
        <div class="field">
          <label>Confidence Level (A / B / C)</label>
          <select id="m-tc-conf">
            <option value="A" ${tc?.confidence === "A" ? "selected" : ""}>A — Published by company or regulator</option>
            <option value="B" ${!tc || tc.confidence === "B" ? "selected" : ""}>B — Credible third-party report</option>
            <option value="C" ${tc?.confidence === "C" ? "selected" : ""}>C — Own estimate (clearly flagged)</option>
          </select>
        </div>
        <div class="field full">
          <label>Overlap / Caveat Flag</label>
          <input type="text" id="m-tc-overlap" value="${esc(tc ? tc.overlapRisk : "None")}" placeholder="e.g., CFE infrastructure partner overlap risk" />
        </div>
        <div class="field full">
          <label>Other Countries of Operation</label>
          <input type="text" id="m-tc-countries" value="${esc(tc ? tc.otherCountries : "")}" placeholder="e.g., Colombia, Chile, or None (Mexico only)" />
        </div>
        <div class="field full">
          <label>Source URL (https://...)</label>
          <input type="url" id="m-tc-url" value="${esc(tc ? tc.sourceUrl : "")}" placeholder="https://..." />
        </div>
        <div class="field full">
          <label>Notes &amp; Supporting Evidence</label>
          <textarea id="m-tc-notes" rows="3">${esc(tc ? tc.notes : "")}</textarea>
        </div>
      </div>
    `;

    openModal(tc ? `Edit TowerCo — ${tc.company}` : "Add Mexican TowerCo Record", html, [
      { label: "Cancel", onClick: closeModal },
      {
        label: tc ? "Save Changes" : "Add TowerCo",
        className: "btn-primary",
        onClick: () => {
          const company = document.getElementById("m-tc-company").value.trim();
          const assetType = document.getElementById("m-tc-asset").value;
          const comparabilityTier = document.getElementById("m-tc-tier").value;
          const ownership = document.getElementById("m-tc-ownership").value.trim();
          const towersRaw = document.getElementById("m-tc-towers").value.trim();
          const countUnit = document.getElementById("m-tc-unit").value.trim();
          const asAtDate = document.getElementById("m-tc-date").value.trim();
          const overlapRisk = document.getElementById("m-tc-overlap").value.trim();
          const otherCountries = document.getElementById("m-tc-countries").value.trim();
          const confidence = document.getElementById("m-tc-conf").value;
          const sourceUrl = document.getElementById("m-tc-url").value.trim();
          const notes = document.getElementById("m-tc-notes").value.trim();

          if (!company) {
            alert("Company Name is required.");
            return;
          }
          if (containsPiiWarning(`${company} ${ownership} ${notes}`)) {
            alert("Assignment rule violation detected: Do not store individual email addresses or phone numbers in the database.");
            return;
          }
          if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
            alert("Source URL must begin with http:// or https://");
            return;
          }

          const towersMexico = towersRaw === "" ? null : Math.max(0, Math.round(Number(towersRaw)));
          if (towersRaw !== "" && !Number.isFinite(towersMexico)) {
            alert("Tower count must be a valid non-negative integer or left blank.");
            return;
          }

          if (tc) {
            Object.assign(tc, { company, assetType, comparabilityTier, ownership, towersMexico, countUnit, asAtDate, overlapRisk, otherCountries, sourceUrl, confidence, notes });
          } else {
            const newId = "tc-" + Date.now();
            state.towercos.push({ id: newId, company, assetType, comparabilityTier, ownership, towersMexico, countUnit, asAtDate, overlapRisk, otherCountries, sourceUrl, confidence, notes });
            state.scores[newId] = {
              "crit-towers": towersMexico ? 2.5 : 1.5,
              "crit-ownership": 3.0,
              "crit-geo": 3.0,
              "crit-fit": 3.0,
              "crit-evidence": confidence === "A" ? 4.0 : 2.5,
              rationale: "Newly added TowerCo record — adjust criterion scores in Module 7."
            };
          }
          closeModal();
          saveState();
          renderAll();
        }
      }
    ]);
  }

  function openCompareTowerCosModal() {
    const selected = state.towercos.filter((t) => state.ui.tcSelectedIds.includes(t.id));
    if (selected.length < 2) {
      alert("Select at least 2 TowerCos using the checkboxes in the table to compare them side by side.");
      return;
    }
    const cols = selected.slice(0, 5);
    const body = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Attribute</th>
              ${cols.map((c) => `<th>${esc(c.company)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>Asset Model</strong></td>${cols.map((c) => `<td>${esc(c.assetType || "—")}</td>`).join("")}</tr>
            <tr><td><strong>Overlap / Caveat</strong></td>${cols.map((c) => `<td>${esc(c.overlapRisk || "None")}</td>`).join("")}</tr>
            <tr><td><strong>Ownership</strong></td>${cols.map((c) => `<td>${esc(c.ownership)}</td>`).join("")}</tr>
            <tr><td><strong>Disclosed Count (MX)</strong></td>${cols.map((c) => `<td class="tabular">${c.towersMexico !== null && c.towersMexico !== "" ? `${Number(c.towersMexico).toLocaleString()} (${esc(c.countUnit || "")})` : "<span class='text-muted'>Not verified</span>"}</td>`).join("")}</tr>
            <tr><td><strong>Reporting Date</strong></td>${cols.map((c) => `<td>${esc(c.asAtDate || "—")}</td>`).join("")}</tr>
            <tr><td><strong>Other Countries</strong></td>${cols.map((c) => `<td>${esc(c.otherCountries || "—")}</td>`).join("")}</tr>
            <tr><td><strong>Confidence</strong></td>${cols.map((c) => `<td><span class="badge badge-conf-${esc(c.confidence)}">${esc(c.confidence)}</span></td>`).join("")}</tr>
            <tr><td><strong>Source Link</strong></td>${cols.map((c) => `<td>${safeUrl(c.sourceUrl) ? `<a href="${esc(safeUrl(c.sourceUrl))}" target="_blank" rel="noopener noreferrer">${esc(c.sourceUrl)}</a>` : "—"}</td>`).join("")}</tr>
            <tr><td><strong>Notes</strong></td>${cols.map((c) => `<td class="cell-notes">${esc(c.notes)}</td>`).join("")}</tr>
          </tbody>
        </table>
      </div>
    `;
    openModal(`TowerCo Side-by-Side Comparison (${cols.length} companies)`, body, [{ label: "Close", className: "btn-primary", onClick: closeModal }], true);
  }

  function bindTowerCoEvents() {
    document.getElementById("tc-search").addEventListener("input", (e) => {
      state.ui.tcSearch = e.target.value;
      renderTowerCoModule();
    });
    document.getElementById("tc-filter-asset").addEventListener("change", (e) => {
      state.ui.tcFilterAsset = e.target.value;
      renderTowerCoModule();
    });
    document.getElementById("tc-filter-conf").addEventListener("change", (e) => {
      state.ui.tcFilterConf = e.target.value;
      renderTowerCoModule();
    });
    document.getElementById("tc-filter-verified").addEventListener("change", (e) => {
      state.ui.tcFilterVerified = e.target.value;
      renderTowerCoModule();
    });
    document.getElementById("tc-sort").addEventListener("change", (e) => {
      state.ui.tcSort = e.target.value;
      renderTowerCoModule();
    });
    document.getElementById("tc-select-all").addEventListener("change", (e) => {
      const visibleIds = getFilteredSortedTowerCos().map((t) => t.id);
      if (e.target.checked) {
        state.ui.tcSelectedIds = Array.from(new Set([...state.ui.tcSelectedIds, ...visibleIds]));
      } else {
        state.ui.tcSelectedIds = state.ui.tcSelectedIds.filter((id) => !visibleIds.includes(id));
      }
      saveState();
      renderTowerCoModule();
    });
    document.getElementById("btn-add-towerco").addEventListener("click", () => openTowerCoModal(null));
    document.getElementById("btn-compare-towercos").addEventListener("click", openCompareTowerCosModal);

    document.getElementById("btn-export-towercos-csv").addEventListener("click", () => {
      const headers = ["Company", "Who owns it", "Number of towers in Mexico", "As at (date)", "Other countries it operates in", "Source link", "Confidence A/B/C", "Notes", "Asset Model", "Reported Metric Unit", "Overlap/Caveat"];
      const rows = state.towercos.map((t) => [t.company, t.ownership, t.towersMexico ?? "", t.asAtDate, t.otherCountries, t.sourceUrl, t.confidence, t.notes, t.assetType || "", t.countUnit || "", t.overlapRisk || ""]);
      downloadFile("Exicom_Mexico_TowerCos_Task1.csv", C.toCsv(headers, rows), "text/csv;charset=utf-8");
    });

    document.getElementById("input-import-towercos-csv").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = C.parseCsv(reader.result);
        if (parsed.length < 2) {
          alert("CSV file appears empty or missing data rows.");
          return;
        }
        const imported = [];
        for (let i = 1; i < parsed.length; i++) {
          const r = parsed[i];
          const company = (r[0] || "").trim();
          if (!company) continue;
          if (containsPiiWarning(r.join(" "))) {
            alert(`Row ${i + 1} rejected: contains personal email or phone number.`);
            return;
          }
          const tRaw = (r[2] || "").trim();
          const tVal = tRaw === "" ? null : Number(tRaw.replace(/,/g, ""));
          const conf = ["A", "B", "C"].includes((r[6] || "").trim().toUpperCase()) ? (r[6] || "").trim().toUpperCase() : "B";
          const newId = "tc-imp-" + Date.now() + "-" + i;
          imported.push({
            id: newId,
            company,
            ownership: (r[1] || "").trim(),
            towersMexico: (tVal !== null && Number.isFinite(tVal)) ? Math.round(tVal) : null,
            asAtDate: (r[3] || "").trim(),
            otherCountries: (r[4] || "").trim(),
            sourceUrl: (r[5] || "").trim(),
            confidence: conf,
            notes: (r[7] || "").trim(),
            assetType: (r[8] || "Pure-Play Commercial TowerCo").trim(),
            countUnit: (r[9] || (tVal !== null ? "Reported count" : "Not disclosed")).trim(),
            comparabilityTier: tVal !== null ? "commercial-towers" : "undisclosed",
            overlapRisk: (r[10] || "None").trim()
          });
          if (!state.scores[newId]) {
            state.scores[newId] = { "crit-towers": tVal ? 2.5 : 1.5, "crit-ownership": 3, "crit-geo": 3, "crit-fit": 3, "crit-evidence": conf === "A" ? 4 : 2.5, rationale: "Imported from CSV" };
          }
        }
        if (imported.length === 0) {
          alert("No valid company rows found in CSV.");
          return;
        }
        state.towercos = imported;
        state.ui.tcSelectedIds = [];
        saveState();
        renderAll();
        alert(`Imported ${imported.length} TowerCo records.`);
      };
      reader.readAsText(file);
      e.target.value = "";
    });
  }

  /* ==================== MODULE 3: TARIFF RESEARCH WORKSPACE ==================== */
  function getFilteredTariffs() {
    const cat = state.ui.tarCategory;
    const q = state.ui.tarSearch.trim().toLowerCase();
    return state.tariffs.filter((t) => {
      if (cat !== "ALL" && t.category !== cat) return false;
      if (q) {
        const hay = `${t.hsCode} ${t.nationalCode} ${t.descEs} ${t.descEn} ${t.nomFlags || ""} ${t.decree2026Status || ""} ${t.originCountry} ${t.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderTariffModule() {
    const rows = getFilteredTariffs();
    const tbody = document.getElementById("tar-table-body");
    document.getElementById("tar-selected-count").textContent = state.ui.tarSelectedIds.length;

    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="12" class="text-muted" style="text-align:center; padding:24px;">Data not available — no tariff classifications match this filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((t) => {
      const checked = state.ui.tarSelectedIds.includes(t.id) ? "checked" : "";
      const url = safeUrl(t.sourceUrl);
      const dutyBadge = Number(t.igiPct) === 0
        ? `<span class="badge badge-verified">0% (Ex.)</span>`
        : `<span class="badge badge-warning">${Number(t.igiPct).toFixed(1)}%</span>`;
      return `
        <tr class="${checked ? "row-selected" : ""}">
          <td><input type="checkbox" class="tar-row-check" data-id="${esc(t.id)}" ${checked} /></td>
          <td><span class="badge badge-info">${esc(t.category)}</span>${t.isSelectedPrimary ? `<div style="margin-top:4px;"><span class="badge badge-conf-A">Primary Task 2</span></div>` : ""}</td>
          <td class="tabular"><strong>${esc(t.hsCode)}</strong></td>
          <td class="tabular"><strong>${esc(t.nationalCode)}</strong></td>
          <td class="cell-wrap">
            <div><em>${esc(t.descEs)}</em></div>
            <div style="color:var(--slate-600); margin-top:3px;">${esc(t.descEn)}</div>
          </td>
          <td class="text-right tabular">${dutyBadge}</td>
          <td class="text-right tabular">${Number(t.ivaPct).toFixed(1)}%</td>
          <td class="cell-wrap">
            <div><strong>NOM / RRNA:</strong> ${esc(t.nomFlags || "Verify Anexo 2.4.1")}</div>
            <div class="field-hint" style="margin-top:4px;"><strong>Fees:</strong> ${esc(t.otherFees)}</div>
          </td>
          <td>${esc(t.originCountry)}</td>
          <td class="cell-wrap">
            <div style="margin-bottom:4px;"><span class="badge ${t.isVerifiedLegal ? "badge-verified" : "badge-warning"}">${esc(t.verificationBadge || "Verify 10-digit NICO")}</span></div>
            <div style="font-size:11.5px; font-weight:600;">${esc(t.effectiveDate)}</div>
            <div class="field-hint" style="margin-top:3px;">${esc(t.decree2026Status || "")}</div>
            ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm" style="margin-top:4px;">Official Source ↗</a>` : ""}
          </td>
          <td class="cell-notes">${esc(t.notes)}</td>
          <td style="white-space:nowrap;">
            <div style="display:flex; flex-direction:column; gap:4px;">
              <button class="btn btn-sm btn-teal tar-apply-btn" data-id="${esc(t.id)}" title="Push IGI & IVA rates into Landed Cost & Model A">Apply Rate →</button>
              <button class="btn btn-sm tar-edit-btn" data-id="${esc(t.id)}">Edit</button>
              <button class="btn btn-sm btn-danger tar-del-btn" data-id="${esc(t.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    tbody.querySelectorAll(".tar-row-check").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.getAttribute("data-id");
        if (cb.checked) {
          if (!state.ui.tarSelectedIds.includes(id)) state.ui.tarSelectedIds.push(id);
        } else {
          state.ui.tarSelectedIds = state.ui.tarSelectedIds.filter((x) => x !== id);
        }
        saveState();
        renderTariffModule();
      });
    });

    tbody.querySelectorAll(".tar-apply-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = state.tariffs.find((x) => x.id === btn.getAttribute("data-id"));
        if (!t) return;
        state.landedCost.igiPct = Number(t.igiPct);
        state.landedCost.ivaPct = Number(t.ivaPct);
        state.strategy.modelA.mexIgiPct = Number(t.igiPct);
        state.strategy.modelA.mexIvaPct = Number(t.ivaPct);
        syncInputValues();
        saveState();
        setActiveModule("mod-4");
      });
    });

    tbody.querySelectorAll(".tar-edit-btn").forEach((btn) => {
      btn.addEventListener("click", () => openTariffModal(btn.getAttribute("data-id")));
    });

    tbody.querySelectorAll(".tar-del-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const t = state.tariffs.find((x) => x.id === id);
        if (t && confirm(`Delete tariff classification "${t.nationalCode}"?`)) {
          state.tariffs = state.tariffs.filter((x) => x.id !== id);
          state.ui.tarSelectedIds = state.ui.tarSelectedIds.filter((x) => x !== id);
          saveState();
          renderAll();
        }
      });
    });
  }

  function openTariffModal(existingId = null) {
    const t = existingId ? state.tariffs.find((x) => x.id === existingId) : null;
    const cats = ["Finished Li-ion Battery Pack", "Lithium-ion Cells", "Battery Modules", "Battery Parts & Components"];
    const html = `
      <div class="callout callout-navy">
        <strong>Official Schedule Rule:</strong>
        <span>Cite Mexico's official LIGIE/TIGIE schedule (SNICE or DOF). Never rely solely on freight-forwarder calculators.</span>
      </div>
      <div class="form-grid">
        <div class="field">
          <label>Product Category</label>
          <select id="m-tar-cat">${cats.map((c) => `<option value="${esc(c)}" ${t?.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
        </div>
        <div class="field">
          <label>Country of Origin</label>
          <input type="text" id="m-tar-origin" value="${esc(t ? t.originCountry : "India (MFN — No FTA)")}" />
        </div>
        <div class="field">
          <label>International HS Code *</label>
          <input type="text" id="m-tar-hs" value="${esc(t ? t.hsCode : "8507.60")}" />
        </div>
        <div class="field">
          <label>Mexican National Tariff Code (NICO) *</label>
          <input type="text" id="m-tar-nat" value="${esc(t ? t.nationalCode : "")}" placeholder="e.g., 8507.60.01 00" />
        </div>
        <div class="field">
          <label>Import Duty — IGI %</label>
          <input type="number" id="m-tar-igi" min="0" max="100" step="0.5" value="${t ? t.igiPct : 0}" />
        </div>
        <div class="field">
          <label>VAT / IVA %</label>
          <input type="number" id="m-tar-iva" min="0" max="30" step="1" value="${t ? t.ivaPct : 16}" />
        </div>
        <div class="field full">
          <label>Spanish Product Description</label>
          <input type="text" id="m-tar-es" value="${esc(t ? t.descEs : "")}" />
        </div>
        <div class="field full">
          <label>English Product Description</label>
          <input type="text" id="m-tar-en" value="${esc(t ? t.descEn : "")}" />
        </div>
        <div class="field full">
          <label>NOM / RRNA Regulatory Flags (Anexo 2.4.1)</label>
          <textarea id="m-tar-nom" rows="2">${esc(t ? (t.nomFlags || "") : "")}</textarea>
        </div>
        <div class="field full">
          <label>Other Charges &amp; Customs Fees</label>
          <input type="text" id="m-tar-fees" value="${esc(t ? t.otherFees : "DTA 0.8% (Art. 49 LFD) + Prevalidación")}" />
        </div>
        <div class="field">
          <label>Source URL (SNICE / DOF)</label>
          <input type="url" id="m-tar-url" value="${esc(t ? t.sourceUrl : "https://www.snice.gob.mx")}" />
        </div>
        <div class="field">
          <label>Effective Date</label>
          <input type="text" id="m-tar-date" value="${esc(t ? t.effectiveDate : "2026-04-24")}" />
        </div>
        <div class="field full">
          <label>2026 SNICE / DOF Decree Status</label>
          <textarea id="m-tar-decree2026" rows="2">${esc(t ? (t.decree2026Status || "") : "")}</textarea>
        </div>
        <div class="field full">
          <label>Classification Notes &amp; Justification</label>
          <textarea id="m-tar-notes" rows="3">${esc(t ? t.notes : "")}</textarea>
        </div>
      </div>
    `;

    openModal(t ? `Edit Tariff — ${t.nationalCode}` : "Add Mexican Tariff Classification", html, [
      { label: "Cancel", onClick: closeModal },
      {
        label: t ? "Save Changes" : "Add Tariff Entry",
        className: "btn-primary",
        onClick: () => {
          const hsCode = document.getElementById("m-tar-hs").value.trim();
          const nationalCode = document.getElementById("m-tar-nat").value.trim();
          if (!hsCode || !nationalCode) {
            alert("Both International HS Code and Mexican National Tariff Code are required.");
            return;
          }
          const payload = {
            category: document.getElementById("m-tar-cat").value,
            originCountry: document.getElementById("m-tar-origin").value.trim(),
            hsCode,
            nationalCode,
            igiPct: Math.max(0, Number(document.getElementById("m-tar-igi").value) || 0),
            ivaPct: Math.max(0, Number(document.getElementById("m-tar-iva").value) || 0),
            descEs: document.getElementById("m-tar-es").value.trim(),
            descEn: document.getElementById("m-tar-en").value.trim(),
            nomFlags: document.getElementById("m-tar-nom").value.trim(),
            otherFees: document.getElementById("m-tar-fees").value.trim(),
            sourceUrl: document.getElementById("m-tar-url").value.trim(),
            effectiveDate: document.getElementById("m-tar-date").value.trim(),
            decree2026Status: document.getElementById("m-tar-decree2026").value.trim(),
            notes: document.getElementById("m-tar-notes").value.trim()
          };
          if (t) {
            Object.assign(t, payload);
          } else {
            state.tariffs.push({
              id: "tar-" + Date.now(),
              isSelectedPrimary: false,
              verificationBadge: "User Entry — Verify 10-Digit NICO",
              isVerifiedLegal: false,
              ...payload
            });
          }
          closeModal();
          saveState();
          renderAll();
        }
      }
    ]);
  }

  function openCompareTariffsModal() {
    const selected = state.tariffs.filter((t) => state.ui.tarSelectedIds.includes(t.id));
    if (selected.length < 2) {
      alert("Select 2 or more tariff rows to compare side by side.");
      return;
    }
    const cols = selected.slice(0, 5);
    const body = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              ${cols.map((c) => `<th>${esc(c.nationalCode)} (${esc(c.originCountry)})</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>Category</strong></td>${cols.map((c) => `<td>${esc(c.category)}</td>`).join("")}</tr>
            <tr><td><strong>Int'l HS</strong></td>${cols.map((c) => `<td>${esc(c.hsCode)}</td>`).join("")}</tr>
            <tr><td><strong>IGI Duty %</strong></td>${cols.map((c) => `<td><strong>${Number(c.igiPct).toFixed(1)}%</strong></td>`).join("")}</tr>
            <tr><td><strong>IVA %</strong></td>${cols.map((c) => `<td>${Number(c.ivaPct).toFixed(1)}%</td>`).join("")}</tr>
            <tr><td><strong>NOM / RRNA Flags</strong></td>${cols.map((c) => `<td class="cell-notes">${esc(c.nomFlags || "—")}</td>`).join("")}</tr>
            <tr><td><strong>Other Fees</strong></td>${cols.map((c) => `<td>${esc(c.otherFees)}</td>`).join("")}</tr>
            <tr><td><strong>2026 Decree Status</strong></td>${cols.map((c) => `<td class="cell-notes">${esc(c.decree2026Status || "—")}</td>`).join("")}</tr>
            <tr><td><strong>Effective Date</strong></td>${cols.map((c) => `<td>${esc(c.effectiveDate)}</td>`).join("")}</tr>
            <tr><td><strong>Spanish Desc.</strong></td>${cols.map((c) => `<td>${esc(c.descEs)}</td>`).join("")}</tr>
            <tr><td><strong>English Desc.</strong></td>${cols.map((c) => `<td>${esc(c.descEn)}</td>`).join("")}</tr>
            <tr><td><strong>Notes</strong></td>${cols.map((c) => `<td class="cell-notes">${esc(c.notes)}</td>`).join("")}</tr>
          </tbody>
        </table>
      </div>
    `;
    openModal(`Tariff Classification Comparison (${cols.length} entries)`, body, [{ label: "Close", className: "btn-primary", onClick: closeModal }], true);
  }

  function bindTariffEvents() {
    document.querySelectorAll("#tar-category-filter button").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#tar-category-filter button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.ui.tarCategory = btn.getAttribute("data-cat");
        renderTariffModule();
      });
    });

    document.getElementById("tar-search").addEventListener("input", (e) => {
      state.ui.tarSearch = e.target.value;
      renderTariffModule();
    });

    document.getElementById("tar-select-all").addEventListener("change", (e) => {
      const visibleIds = getFilteredTariffs().map((t) => t.id);
      if (e.target.checked) {
        state.ui.tarSelectedIds = Array.from(new Set([...state.ui.tarSelectedIds, ...visibleIds]));
      } else {
        state.ui.tarSelectedIds = state.ui.tarSelectedIds.filter((id) => !visibleIds.includes(id));
      }
      saveState();
      renderTariffModule();
    });

    document.getElementById("btn-add-tariff").addEventListener("click", () => openTariffModal(null));
    document.getElementById("btn-compare-tariffs").addEventListener("click", openCompareTariffsModal);

    document.getElementById("btn-export-tariffs-csv").addEventListener("click", () => {
      const headers = ["Category", "International HS", "Mexican Code (NICO)", "Description (Spanish)", "Description (English)", "Import Duty %", "VAT/IVA %", "NOM/RRNA Flags", "Other Charges/Fees", "Origin", "Source URL", "Effective Date", "2026 Decree Status", "Notes"];
      const rows = state.tariffs.map((t) => [t.category, t.hsCode, t.nationalCode, t.descEs, t.descEn, t.igiPct, t.ivaPct, t.nomFlags || "", t.otherFees, t.originCountry, t.sourceUrl, t.effectiveDate, t.decree2026Status || "", t.notes]);
      downloadFile("Exicom_Mexico_Tariffs_Task2.csv", C.toCsv(headers, rows), "text/csv;charset=utf-8");
    });

    document.getElementById("input-import-tariffs-csv").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = C.parseCsv(reader.result);
        if (parsed.length < 2) {
          alert("Tariff CSV is empty.");
          return;
        }
        const header = parsed[0].map((h) => h.trim().toLowerCase());
        const hasExtendedCols = header.includes("nom/rrna flags") || parsed[1].length >= 14;
        const imported = [];
        for (let i = 1; i < parsed.length; i++) {
          const r = parsed[i];
          if (!(r[2] || "").trim()) continue;
          imported.push({
            id: "tar-imp-" + Date.now() + "-" + i,
            category: (r[0] || "Finished Li-ion Battery Pack").trim(),
            hsCode: (r[1] || "8507.60").trim(),
            nationalCode: (r[2] || "").trim(),
            descEs: (r[3] || "").trim(),
            descEn: (r[4] || "").trim(),
            igiPct: Math.max(0, Number(r[5]) || 0),
            ivaPct: Math.max(0, Number(r[6]) || 16),
            nomFlags: hasExtendedCols ? (r[7] || "").trim() : "",
            otherFees: (hasExtendedCols ? r[8] : r[7] || "").trim(),
            originCountry: (hasExtendedCols ? r[9] : r[8] || "India (MFN — No FTA)").trim(),
            sourceUrl: (hasExtendedCols ? r[10] : r[9] || "").trim(),
            effectiveDate: (hasExtendedCols ? r[11] : r[10] || "").trim(),
            decree2026Status: hasExtendedCols ? (r[12] || "").trim() : "",
            notes: (hasExtendedCols ? r[13] : r[11] || "").trim(),
            isSelectedPrimary: i === 1
          });
        }
        if (imported.length === 0) {
          alert("No valid tariff rows found.");
          return;
        }
        state.tariffs = imported;
        state.ui.tarSelectedIds = [];
        saveState();
        renderAll();
      };
      reader.readAsText(file);
      e.target.value = "";
    });
  }

  /* ==================== MODULE 4: LANDED COST CALCULATOR ==================== */
  function renderLandedCostModule(lcRes) {
    const lc = state.landedCost;
    document.getElementById("lc-productValue-display").value = fmt(lcRes.productValue);
    document.getElementById("lc-mode-badge").textContent = lc.shippingMode === "air" ? "Air Freight (UN3480 DG)" : "Ocean Freight (Sea DG)";
    document.getElementById("lc-freight-label").textContent = lc.shippingMode === "air" ? "Int'l Air Freight (USD)" : "Int'l Ocean Freight (USD)";
    document.getElementById("lc-custom-pct-wrap").style.display = lc.customsValuationBasis === "custom" ? "flex" : "none";

    document.getElementById("lc-kpis").innerHTML = [
      {
        label: "Landed Cost / Battery (Cash)",
        value: fmt(lcRes.unitCash),
        sub: `Includes 16% import IVA cash outlay (${fmt(lcRes.importIva / lcRes.qty)}/u)`,
        accent: "accent-indigo"
      },
      {
        label: "Economic Cost / Battery",
        value: fmt(lcRes.unitEconomic),
        sub: lc.vatRecoverable ? "Excludes recoverable IVA (verified Mexican entity)" : "Equals Cash (VAT recovery UNVERIFIED / not assumed)",
        accent: "accent-teal"
      },
      {
        label: "Total Import Cash at Customs",
        value: fmt(lcRes.totalImportCashAtCustoms),
        sub: `IGI + DTA + IVA + Port + Brokerage`,
        breakdown: [
          ["Customs Cash % of Customs Value", `${lcRes.totalCustomsCashPctOfCv.toFixed(1)}%`],
          ["Effective Taxes Only (IGI+DTA+IVA)", `${lcRes.effectiveDutyAndTaxLoadPct.toFixed(1)}% of CV`]
        ],
        accent: "accent-amber"
      }
    ].map((k) => `
      <div class="kpi-card ${k.accent}">
        <div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-value">${esc(k.value)}</div>
        <div class="kpi-sub">${esc(k.sub)}</div>
        ${k.breakdown ? `<div class="kpi-breakdown">${k.breakdown.map(([lbl, val]) => `<div class="kpi-line"><span>${esc(lbl)}</span><strong>${esc(val)}</strong></div>`).join("")}</div>` : ""}
      </div>
    `).join("");

    document.getElementById("lc-breakdown-list").innerHTML = `
      <div class="metric-list">
        <div class="metric-row"><span>Product Value (${lcRes.qty} × ${fmt(lc.unitMfgCost)})</span><strong class="tabular">${fmt(lcRes.productValue)}</strong></div>
        <div class="metric-row"><span>Export Packaging + Inland + Port Handling</span><strong class="tabular">${fmt(lcRes.totalPackaging + lcRes.inlandExport + lcRes.exportHandling)}</strong></div>
        <div class="metric-row"><span>International Freight (${lc.shippingMode.toUpperCase()}) + Insurance</span><strong class="tabular">${fmt(lcRes.intlFreight + lcRes.insuranceCost)}</strong></div>
        <div class="metric-row"><span>Customs Value (Valor en Aduana)</span><strong class="tabular">${fmt(lcRes.customsValue)}</strong></div>
        <div class="metric-row"><span>Mexican Import Duty — IGI (${lc.igiPct}%)</span><strong class="tabular">${fmt(lcRes.importDuty)}</strong></div>
        <div class="metric-row"><span>Customs Processing Fee — DTA (${lc.dtaPct}%)</span><strong class="tabular">${fmt(lcRes.dtaFee)}</strong></div>
        <div class="metric-row"><span>Import IVA (${lc.ivaPct}% on CV + IGI + DTA + Other)</span><strong class="tabular">${fmt(lcRes.importIva)}</strong></div>
        <div class="metric-row"><span>Dest. Port + Brokerage + Other Fees</span><strong class="tabular">${fmt(lcRes.destPortHandling + lcRes.customsClearance + lcRes.otherCharges)}</strong></div>
        <div class="metric-row"><span>Local Mexico Trucking Delivery</span><strong class="tabular">${fmt(lcRes.localMexDelivery)}</strong></div>
        <div class="metric-row total"><span>Total Batch Landed Cost (Cash)</span><span class="tabular">${fmt(lcRes.totalLandedCostCash)}</span></div>
        <div class="metric-row highlight"><span>Total Economic Cost (Ex-Recoverable VAT)</span><span class="tabular">${fmt(lcRes.totalLandedCostEconomic)}</span></div>
      </div>
    `;

    CH.renderCostCompositionChart("chart-landed-comp", lcRes, state.currency, lc.fxUsdToMxn, lc.fxUsdToInr);

    document.getElementById("lc-formula-audit").innerHTML = lcRes.formulas.map((f) => `
      <div class="formula-box">
        <div class="formula-step">${esc(f.step)}</div>
        <div class="formula-expr">${esc(f.formula)}</div>
        <div class="formula-expr">Plugged values (USD): ${esc(f.calculation)}</div>
        <div class="formula-val">Result: ${fmt(f.resultUsd)}</div>
      </div>
    `).join("");
  }

  function bindLandedCostEvents() {
    const map = [
      ["lc-unitMfgCost", "unitMfgCost"],
      ["lc-quantity", "quantity"],
      ["lc-packagingPerUnit", "packagingPerUnit"],
      ["lc-inlandExport", "inlandExportPerShipment"],
      ["lc-exportHandling", "exportHandlingPerShipment"],
      ["lc-insuranceRatePct", "insuranceRatePct"],
      ["lc-destPortHandling", "destPortHandlingPerShipment"],
      ["lc-customsClearance", "customsClearancePerShipment"],
      ["lc-localMexDelivery", "localMexicoDeliveryPerShipment"],
      ["lc-customValuationPct", "customValuationPct"],
      ["lc-igiPct", "igiPct"],
      ["lc-dtaPct", "dtaPct"],
      ["lc-ivaPct", "ivaPct"],
      ["lc-otherCharges", "otherChargesPerShipment"]
    ];

    map.forEach(([elId, key]) => {
      document.getElementById(elId).addEventListener("input", (e) => {
        const val = Math.max(0, Number(e.target.value) || 0);
        state.landedCost[key] = key === "quantity" ? Math.max(1, Math.round(val)) : val;
        saveState();
        renderAll();
      });
    });

    document.getElementById("lc-intlFreight").addEventListener("input", (e) => {
      const val = Math.max(0, Number(e.target.value) || 0);
      if (state.landedCost.shippingMode === "air") {
        state.landedCost.intlFreightAirPerShipment = val;
      } else {
        state.landedCost.intlFreightSeaPerShipment = val;
      }
      saveState();
      renderAll();
    });

    document.querySelectorAll("#lc-mode-group button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.landedCost.shippingMode = btn.getAttribute("data-mode");
        syncInputValues();
        saveState();
        renderAll();
      });
    });

    document.getElementById("lc-valuationBasis").addEventListener("change", (e) => {
      state.landedCost.customsValuationBasis = e.target.value;
      saveState();
      renderAll();
    });

    document.getElementById("lc-vatRecoverable").addEventListener("change", (e) => {
      state.landedCost.vatRecoverable = e.target.checked;
      saveState();
      renderAll();
    });

    document.getElementById("btn-lc-preset-sea").addEventListener("click", () => {
      Object.assign(state.landedCost, deepClone(D.DEFAULT_LANDED_COST));
      state.landedCost.fxUsdToMxn = Number(document.getElementById("global-fx-mxn").value) || 20.1;
      state.landedCost.fxUsdToInr = Number(document.getElementById("global-fx-inr").value) || 85.5;
      syncInputValues();
      saveState();
      renderAll();
    });

    document.getElementById("btn-lc-preset-air").addEventListener("click", () => {
      state.landedCost.shippingMode = "air";
      state.landedCost.quantity = 50;
      state.landedCost.intlFreightAirPerShipment = 26500;
      state.landedCost.igiPct = 0;
      syncInputValues();
      saveState();
      renderAll();
    });

    document.getElementById("btn-lc-preset-stress").addEventListener("click", () => {
      state.landedCost.igiPct = 15;
      syncInputValues();
      saveState();
      renderAll();
    });
  }

  /* ==================== MODULE 5: SUPPLY CHAIN STRATEGY ==================== */
  function renderStrategyModule(sim) {
    document.getElementById("m5-demand-badge").textContent = `Volume: ${sim.demand.toLocaleString()} units/yr · ${sim.vatRecoverable ? "Ex-VAT Economic" : "Cash incl. IVA"}`;

    const compTbody = document.getElementById("m5-comp-tbody");
    const activeInsideComp = compTbody.contains(document.activeElement);
    if (!activeInsideComp) {
      compTbody.innerHTML = sim.modelB.components.map((c, idx) => `
        <tr>
          <td>
            <strong>${esc(c.name)}</strong>
            <div class="field-hint">${esc(c.note)}</div>
          </td>
          <td><input type="text" class="inline-input comp-hs" data-idx="${idx}" value="${esc(c.hsCode)}" style="width:88px; text-align:left;" /></td>
          <td class="text-right"><input type="number" class="inline-input comp-cost" data-idx="${idx}" min="0" step="2" value="${c.unitCost}" style="width:58px;" /></td>
          <td class="text-right"><input type="number" class="inline-input comp-frt" data-idx="${idx}" min="0" step="1" value="${c.freight}" style="width:50px;" /></td>
          <td class="text-right"><input type="number" class="inline-input comp-igi" data-idx="${idx}" min="0" max="100" step="0.5" value="${c.igiPct}" style="width:52px;" /></td>
        </tr>
      `).join("");

      compTbody.querySelectorAll(".comp-hs").forEach((el) => {
        el.addEventListener("input", () => {
          state.strategy.modelB.components[Number(el.dataset.idx)].hsCode = el.value;
          saveState();
        });
      });
      compTbody.querySelectorAll(".comp-cost").forEach((el) => {
        el.addEventListener("input", () => {
          state.strategy.modelB.components[Number(el.dataset.idx)].unitCost = Math.max(0, Number(el.value) || 0);
          saveState();
          renderAll();
        });
      });
      compTbody.querySelectorAll(".comp-frt").forEach((el) => {
        el.addEventListener("input", () => {
          state.strategy.modelB.components[Number(el.dataset.idx)].freightPerUnit = Math.max(0, Number(el.value) || 0);
          saveState();
          renderAll();
        });
      });
      compTbody.querySelectorAll(".comp-igi").forEach((el) => {
        el.addEventListener("input", () => {
          state.strategy.modelB.components[Number(el.dataset.idx)].igiPct = Math.max(0, Number(el.value) || 0);
          saveState();
          renderAll();
        });
      });
    }

    const a = sim.modelA;
    const b = sim.modelB;
    document.getElementById("m5-comparison-table").innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cost Layer (Per Battery)</th>
              <th class="text-right">Model A (India Export)</th>
              <th class="text-right">Model B (Mex Assembly)</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Product / Imported BOM (FOB)</td><td class="text-right tabular">${fmt(a.fobUnit)}</td><td class="text-right tabular">${fmt(b.bomFobUnit)}</td></tr>
            <tr><td>Int'l Freight &amp; Cargo Insurance</td><td class="text-right tabular">${fmt(a.freightUnit + a.insuranceUnit)}</td><td class="text-right tabular">${fmt(b.freightUnit + b.insuranceUnit)}</td></tr>
            <tr><td>Mexican Import Duty (IGI)</td><td class="text-right tabular">${fmt(a.dutyUnit)}</td><td class="text-right tabular">${fmt(b.dutyUnit)}</td></tr>
            <tr><td>DTA + Port/Broker Clearance</td><td class="text-right tabular">${fmt(a.dtaUnit + a.clearanceUnit)}</td><td class="text-right tabular">${fmt(b.dtaUnit + b.clearanceUnit)}</td></tr>
            <tr><td>Mexican Import IVA (${sim.vatRecoverable ? "Recovered" : "Cash Cost"})</td><td class="text-right tabular">${sim.vatRecoverable ? fmt(0) : fmt(a.ivaUnit)}</td><td class="text-right tabular">${sim.vatRecoverable ? fmt(0) : fmt(b.ivaUnit)}</td></tr>
            <tr><td>Local Assembly, Testing, Pkg &amp; Wastage</td><td class="text-right tabular">—</td><td class="text-right tabular">${fmt(b.assemblyOpsUnit)}</td></tr>
            <tr><td>Local Mexico Distribution</td><td class="text-right tabular">${fmt(a.localDeliveryUnit)}</td><td class="text-right tabular">${fmt(b.localDistributionUnit)}</td></tr>
            <tr style="background:#F8FAFC; font-weight:700;"><td>Variable Unit Cost (Active Tax Basis)</td><td class="text-right tabular">${fmt(a.variableActiveUnit)}</td><td class="text-right tabular">${fmt(b.variableActiveUnit)}</td></tr>
            <tr><td>Annual Fixed Overhead / Unit (@ ${sim.demand.toLocaleString()}/yr)</td><td class="text-right tabular">${fmt(a.fixedPerUnit)}</td><td class="text-right tabular">${fmt(b.fixedPerUnit)}</td></tr>
            <tr style="background:#EFF6FF; font-weight:700;"><td>All-In Unit Cost Ex-CapEx (OpEx Basis)</td><td class="text-right tabular">${fmt(a.allInUnitExCapex)}</td><td class="text-right tabular">${fmt(b.allInUnitExCapex)}</td></tr>
            <tr><td>Amortized CapEx / Unit (${b.capexAmortYears} yrs)</td><td class="text-right tabular">${fmt(0)}</td><td class="text-right tabular">${fmt(b.amortCapexPerUnit)}</td></tr>
            <tr style="background:#ECFDF5; font-weight:800;"><td>Fully Loaded Unit Cost (Incl. CapEx Amort.)</td><td class="text-right tabular">${fmt(a.allInUnitInclAmort)}</td><td class="text-right tabular">${fmt(b.allInUnitInclAmort)}</td></tr>
            <tr><td><strong>Total Annual Cost (OpEx Basis)</strong></td><td class="text-right tabular"><strong>${fmt(a.totalAnnual, 0)}</strong></td><td class="text-right tabular"><strong>${fmt(b.totalAnnualExCapex, 0)}</strong></td></tr>
            <tr><td><strong>Total Annual Cost (Incl. CapEx Amort.)</strong></td><td class="text-right tabular"><strong>${fmt(a.totalAnnual, 0)}</strong></td><td class="text-right tabular"><strong>${fmt(b.totalAnnualInclAmort, 0)}</strong></td></tr>
          </tbody>
        </table>
      </div>
    `;

    CH.renderUnitCostCompareChart("chart-strategy-compare", sim, state.currency, state.landedCost.fxUsdToMxn, state.landedCost.fxUsdToInr);
  }

  function bindStrategyEvents() {
    const modelAMap = [
      ["m5-a-cell", "cellAndComponentCost"],
      ["m5-a-mfg", "indiaMfgAssemblyCost"],
      ["m5-a-pkg", "indiaPackagingCost"],
      ["m5-a-inland", "indiaInlandLogistics"],
      ["m5-a-exp", "exportHandling"],
      ["m5-a-freight", "intlFreight"],
      ["m5-a-ins", "insuranceRatePct"],
      ["m5-a-igi", "mexIgiPct"],
      ["m5-a-dta", "mexDtaPct"],
      ["m5-a-iva", "mexIvaPct"],
      ["m5-a-clr", "customsClearancePort"],
      ["m5-a-local", "localDeliveryMex"],
      ["m5-a-fixed", "annualFixedCost"]
    ];
    modelAMap.forEach(([id, key]) => {
      document.getElementById(id).addEventListener("input", (e) => {
        state.strategy.modelA[key] = Math.max(0, Number(e.target.value) || 0);
        syncInputValues();
        saveState();
        renderAll();
      });
    });

    const modelBMap = [
      ["m5-b-labor", "assemblyLaborMex"],
      ["m5-b-elec", "electricityOpexMex"],
      ["m5-b-qa", "qualityTestingMex"],
      ["m5-b-pkg", "localPackagingMex"],
      ["m5-b-waste", "wastagePct"],
      ["m5-b-dist", "localDistributionMex"],
      ["m5-b-clr", "customsClearancePort"],
      ["m5-b-dta", "mexDtaPct"],
      ["m5-b-iva", "mexIvaPct"],
      ["m5-b-fixed", "annualFixedOverhead"],
      ["m5-b-capex", "initialCapEx"],
      ["m5-b-cap", "annualCapacity"]
    ];
    modelBMap.forEach(([id, key]) => {
      document.getElementById(id).addEventListener("input", (e) => {
        const val = Math.max(key === "annualCapacity" ? 1 : 0, Number(e.target.value) || 0);
        state.strategy.modelB[key] = val;
        syncInputValues();
        saveState();
        renderAll();
      });
    });

    document.getElementById("m5-vat-recoverable").addEventListener("change", (e) => {
      state.strategy.vatRecoverable = e.target.checked;
      saveState();
      renderAll();
    });

    document.getElementById("m5-b-origin").addEventListener("change", (e) => {
      state.strategy.modelB.rulesOfOriginVerified = e.target.checked;
      saveState();
      renderAll();
    });

    document.getElementById("btn-toggle-enclosure").addEventListener("click", () => {
      const enc = state.strategy.modelB.components[2];
      if (!enc) return;
      if (Number(enc.igiPct) > 0) {
        enc.igiPct = 0;
        enc.hsCode = "8538.10.01";
        enc.note = "Tested as dedicated 85.37 switchgear enclosure (0% Ex. — requires broker technical dossier)";
      } else {
        enc.igiPct = 35;
        enc.hsCode = "7326.90.99";
        enc.note = "35% steel tariff risk under 7326.90.99 vs 0% if qualified as 8538.10.01";
      }
      saveState();
      renderAll();
    });
  }

  /* ==================== MODULE 6: BREAK-EVEN & FEASIBILITY ==================== */
  function renderBreakEvenModule(be) {
    const sim = be.sim;
    document.getElementById("m6-demand-label").textContent = `${be.demand.toLocaleString()} units/yr`;

    document.querySelectorAll("#m6-demand-presets button").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-preset") === state.strategy.demand.activePreset);
    });

    const bepText = be.operatingBreakEvenVolume !== null
      ? `${be.operatingBreakEvenVolume.toLocaleString()} units/yr`
      : "Not meaningful";

    const capUtilPct = ((be.demand / be.capacity) * 100).toFixed(0);
    const annualSaveVal = be.annualSavingsOpex;
    const winnerLabel = annualSaveVal > 0 ? "Model B Saves" : "Model A Cheaper By";

    document.getElementById("m6-kpis").innerHTML = [
      {
        label: "Total Annual Cost — Model A",
        value: fmt(sim.modelA.totalAnnual, 0),
        sub: `${fmt(sim.modelA.allInUnit)} / battery (All-in)`,
        accent: ""
      },
      {
        label: "Total Annual Cost — Model B (OpEx)",
        value: fmt(sim.modelB.totalAnnualExCapex, 0),
        sub: `${fmt(sim.modelB.allInUnitExCapex)} / battery (${capUtilPct}% of ${be.capacity.toLocaleString()} cap.)`,
        accent: "accent-teal"
      },
      {
        label: winnerLabel,
        value: fmt(Math.abs(annualSaveVal), 0),
        sub: `Unit Delta: ${fmt(Math.abs(be.unitDiffExCapex))}/u · CapEx Amort: ${fmt(be.annualSavingsInclAmort, 0)}`,
        accent: annualSaveVal > 0 ? "accent-teal" : "accent-amber"
      },
      {
        label: "Break-Even Volume & Payback",
        value: bepText,
        sub: `Payback: ${be.paybackStatus}`,
        accent: be.operatingBreakEvenStatus === "meaningful" ? "accent-blue" : "accent-amber"
      }
    ].map((k) => `
      <div class="kpi-card ${k.accent}">
        <div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-value">${esc(k.value)}</div>
        <div class="kpi-sub">${esc(k.sub)}</div>
      </div>
    `).join("");

    CH.renderBreakEvenChart("chart-m6-breakeven", be, state.currency, state.landedCost.fxUsdToMxn, state.landedCost.fxUsdToInr);
    CH.renderSensitivityChart("chart-m6-sensitivity", be.sensitivityRows, state.currency, state.landedCost.fxUsdToMxn, state.landedCost.fxUsdToInr);

    document.getElementById("m6-formula-box").innerHTML = `
      <div class="formula-box">
        <div class="formula-step">1. Additional Annual Fixed Cost of Local Assembly</div>
        <div class="formula-expr">Model B Fixed Overhead − Model A Fixed Cost = ${fmt(sim.modelB.fixedAnnualOverhead, 0)} − ${fmt(sim.modelA.fixedAnnual, 0)}</div>
        <div class="formula-val">Result: ${fmt(be.additionalFixedOpex, 0)} / year</div>
      </div>
      <div class="formula-box">
        <div class="formula-step">2. Variable Cost Saving per Battery</div>
        <div class="formula-expr">Model A Variable Unit Cost − Model B Variable Unit Cost = ${fmt(sim.modelA.variableActiveUnit)} − ${fmt(sim.modelB.variableActiveUnit)}</div>
        <div class="formula-val">Result: ${fmt(be.varSavingPerUnit)} / battery</div>
      </div>
      <div class="formula-box">
        <div class="formula-step">3. Operating Break-Even Volume</div>
        <div class="formula-expr">Additional Annual Fixed Cost ÷ Variable Cost Saving per Battery</div>
        <div class="formula-val">${
          be.operatingBreakEvenVolume !== null
            ? `${be.operatingBreakEvenVolume.toLocaleString()} batteries / year${be.operatingBreakEvenStatus === "exceeds_capacity" ? ` (WARNING: exceeds ${be.capacity.toLocaleString()} capacity!)` : ""}`
            : esc(be.operatingBreakEvenReason)
        }</div>
      </div>
      <div class="formula-box">
        <div class="formula-step">4. Initial CapEx Recovery Period (Payback)</div>
        <div class="formula-expr">Initial Facility CapEx (${fmt(sim.modelB.initialCapEx, 0)}) ÷ Annual Operating Savings (${fmt(be.annualSavingsOpex, 0)})</div>
        <div class="formula-val">${esc(be.paybackStatus)}${be.amortizedBreakEvenVolume !== null ? ` · Fully-amortized BEP (${sim.modelB.capexAmortYears}y): ${be.amortizedBreakEvenVolume.toLocaleString()} units/yr` : ""}</div>
      </div>
    `;

    document.getElementById("m6-sensitivity-tbody").innerHTML = be.sensitivityRows.map((r) => `
      <tr>
        <td>
          <strong>${esc(r.lever)}</strong>
          <div class="field-hint"><code>${esc(r.changedVariable)}</code></div>
        </td>
        <td class="tabular">${esc(r.lowLabel)}<br/><strong>${fmtShort(r.lowAnnualSavings)}</strong></td>
        <td class="tabular" style="background:#FFFBEB;">${esc(r.baseLabel)}<br/><strong>${fmtShort(r.baseAnnualSavings)}</strong></td>
        <td class="tabular">${esc(r.highLabel)}<br/><strong>${fmtShort(r.highAnnualSavings)}</strong></td>
        <td>${esc(r.lowWinner)} → ${esc(r.baseWinner)} → ${esc(r.highWinner)}</td>
      </tr>
    `).join("");
  }

  function bindBreakEvenEvents() {
    document.querySelectorAll("#m6-demand-presets button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.getAttribute("data-preset");
        state.strategy.demand.activePreset = p;
        state.strategy.demand.annualDemand = state.strategy.demand.presets[p];
        syncInputValues();
        saveState();
        renderAll();
      });
    });

    const onDemandChange = (val) => {
      state.strategy.demand.annualDemand = Math.max(1, Math.round(Number(val) || 1));
      state.strategy.demand.activePreset = "custom";
      syncInputValues();
      saveState();
      renderAll();
    };

    document.getElementById("m6-demand-slider").addEventListener("input", (e) => onDemandChange(e.target.value));
    document.getElementById("m6-demand-input").addEventListener("input", (e) => onDemandChange(e.target.value));

    const syncPairs = [
      ["m6-a-freight", () => state.strategy.modelA.intlFreight, (v) => { state.strategy.modelA.intlFreight = v; }],
      ["m6-a-igi", () => state.strategy.modelA.mexIgiPct, (v) => { state.strategy.modelA.mexIgiPct = v; }],
      ["m6-b-fixed", () => state.strategy.modelB.annualFixedOverhead, (v) => { state.strategy.modelB.annualFixedOverhead = v; }],
      ["m6-b-capex", () => state.strategy.modelB.initialCapEx, (v) => { state.strategy.modelB.initialCapEx = v; }],
      ["m6-b-labor", () => state.strategy.modelB.assemblyLaborMex, (v) => { state.strategy.modelB.assemblyLaborMex = v; }]
    ];

    syncPairs.forEach(([id, _getter, setter]) => {
      document.getElementById(id).addEventListener("input", (e) => {
        setter(Math.max(0, Number(e.target.value) || 0));
        syncInputValues();
        saveState();
        renderAll();
      });
    });
  }

  /* ==================== MODULE 7: PRIORITISATION, TASK 3 & TASK 4 ==================== */
  function renderPrioritisationModule(rankingRes, task3Rec) {
    document.getElementById("m7-weight-sum").textContent = `Sum: ${rankingRes.rawWeightSum.toFixed(0)}% (Auto-Normalized)`;

    const critEditor = document.getElementById("m7-criteria-editor");
    if (!critEditor.contains(document.activeElement)) {
      critEditor.innerHTML = rankingRes.normalizedCriteria.map((c, idx) => `
        <div style="padding:8px 0; border-bottom:1px dashed var(--slate-200);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div>
              <strong>${esc(c.name)}</strong>
              <div class="field-hint">${esc(c.description)}</div>
            </div>
            <div style="display:flex; align-items:center; gap:6px; white-space:nowrap;">
              <input type="number" class="inline-input crit-weight-input" data-idx="${idx}" min="0" max="100" step="5" value="${c.weight}" />
              <span class="badge badge-info" data-norm-badge="${idx}">${(c.normWeight * 100).toFixed(0)}%</span>
            </div>
          </div>
        </div>
      `).join("");

      critEditor.querySelectorAll(".crit-weight-input").forEach((inp) => {
        inp.addEventListener("input", () => {
          state.criteria[Number(inp.dataset.idx)].weight = Math.max(0, Number(inp.value) || 0);
          saveState();
          renderAll();
        });
      });
    } else {
      rankingRes.normalizedCriteria.forEach((c, idx) => {
        const badge = critEditor.querySelector(`[data-norm-badge="${idx}"]`);
        if (badge) badge.textContent = `${(c.normWeight * 100).toFixed(0)}%`;
      });
    }

    CH.renderRankingChart("chart-m7-ranking", rankingRes.ranked);

    const critIds = ["crit-towers", "crit-ownership", "crit-geo", "crit-fit", "crit-evidence"];
    const tbody = document.getElementById("m7-scoring-tbody");
    if (!tbody.contains(document.activeElement)) {
      tbody.innerHTML = rankingRes.ranked.map((tc, i) => {
        const sc = state.scores[tc.id] || {};
        const towersStr = tc.towersMexico !== null && tc.towersMexico !== "" ? Number(tc.towersMexico).toLocaleString() : "Data not available";
        return `
          <tr class="${i === 0 ? "row-selected" : ""}" data-score-row="${esc(tc.id)}">
            <td><strong>#${i + 1}</strong></td>
            <td class="cell-wrap"><strong>${esc(tc.company)}</strong></td>
            <td class="text-right tabular"><strong data-score-total="${esc(tc.id)}">${tc.totalScore.toFixed(1)}</strong></td>
            <td class="text-right tabular">${esc(towersStr)}</td>
            <td><span class="badge badge-conf-${esc(tc.confidence)}">${esc(tc.confidence)}</span></td>
            ${critIds.map((cid) => `
              <td>
                <input type="number" class="inline-input score-edit" data-tc="${esc(tc.id)}" data-crit="${cid}" min="1" max="5" step="0.1" value="${sc[cid] ?? 2.5}" style="width:58px;" />
              </td>
            `).join("")}
            <td class="cell-notes">
              <div>${esc(tc.rationale)}</div>
              ${tc.missingFields.length ? `<div style="margin-top:4px;"><span class="badge badge-warning">Missing: ${esc(tc.missingFields.join(", "))}</span></div>` : ""}
            </td>
          </tr>
        `;
      }).join("");

      tbody.querySelectorAll(".score-edit").forEach((inp) => {
        inp.addEventListener("input", () => {
          const tcId = inp.dataset.tc;
          const critId = inp.dataset.crit;
          if (!state.scores[tcId]) state.scores[tcId] = {};
          state.scores[tcId][critId] = Math.min(5, Math.max(1, Number(inp.value) || 1));
          saveState();
          renderAll();
        });
        inp.addEventListener("change", () => {
          // Re-sort table cleanly after user commits input
          if (document.activeElement && tbody.contains(document.activeElement)) {
            document.activeElement.blur();
          }
          renderAll();
        });
      });
    } else {
      rankingRes.ranked.forEach((tc) => {
        const el = tbody.querySelector(`[data-score-total="${tc.id}"]`);
        if (el) el.textContent = tc.totalScore.toFixed(1);
      });
    }

    document.getElementById("m7-task3-output").innerHTML = `
      <div class="rec-block">
        <div class="rec-block-title">Which company?</div>
        <div class="rec-block-body"><strong>${esc(task3Rec.whichCompany)}</strong></div>
      </div>
      <div class="rec-block">
        <div class="rec-block-title">Why that one — what did you weigh?</div>
        <div class="rec-block-body">${esc(task3Rec.whySelected)}</div>
      </div>
      <div class="rec-block">
        <div class="rec-block-title">What would make you change your mind?</div>
        <div class="rec-block-body">${esc(task3Rec.whatCouldChange)}</div>
      </div>
    `;

    const gapsTbody = document.getElementById("m7-gaps-tbody");
    gapsTbody.innerHTML = state.gaps.map((g) => `
      <tr>
        <td class="cell-wrap"><strong>${esc(g.lookingFor)}</strong></td>
        <td class="cell-wrap">${esc(g.whereLooked)}</td>
        <td class="cell-wrap">${esc(g.whyStopped)}</td>
        <td class="cell-wrap">${esc(g.whatWouldFindIt)}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-sm gap-edit-btn" data-id="${esc(g.id)}">Edit</button>
          <button class="btn btn-sm btn-danger gap-del-btn" data-id="${esc(g.id)}">Delete</button>
        </td>
      </tr>
    `).join("");

    gapsTbody.querySelectorAll(".gap-edit-btn").forEach((b) => {
      b.addEventListener("click", () => openGapModal(b.dataset.id));
    });
    gapsTbody.querySelectorAll(".gap-del-btn").forEach((b) => {
      b.addEventListener("click", () => {
        if (confirm("Delete this research gap entry?")) {
          state.gaps = state.gaps.filter((x) => x.id !== b.dataset.id);
          saveState();
          renderAll();
        }
      });
    });
  }

  function openGapModal(existingId = null) {
    const g = existingId ? state.gaps.find((x) => x.id === existingId) : null;
    const html = `
      <div class="form-grid">
        <div class="field full"><label>What I was looking for *</label><textarea id="m-gap-looking" rows="2">${esc(g ? g.lookingFor : "")}</textarea></div>
        <div class="field full"><label>Where I looked</label><textarea id="m-gap-where" rows="2">${esc(g ? g.whereLooked : "")}</textarea></div>
        <div class="field full"><label>Why I stopped / what blocked me</label><textarea id="m-gap-stopped" rows="2">${esc(g ? g.whyStopped : "")}</textarea></div>
        <div class="field full"><label>What I think would find it</label><textarea id="m-gap-find" rows="2">${esc(g ? g.whatWouldFindIt : "")}</textarea></div>
      </div>
    `;
    openModal(g ? "Edit Research Gap Entry" : "Add Research Gap Entry (Task 4)", html, [
      { label: "Cancel", onClick: closeModal },
      {
        label: g ? "Save" : "Add Gap",
        className: "btn-primary",
        onClick: () => {
          const lookingFor = document.getElementById("m-gap-looking").value.trim();
          if (!lookingFor) {
            alert("'What I was looking for' is required.");
            return;
          }
          const payload = {
            lookingFor,
            whereLooked: document.getElementById("m-gap-where").value.trim(),
            whyStopped: document.getElementById("m-gap-stopped").value.trim(),
            whatWouldFindIt: document.getElementById("m-gap-find").value.trim()
          };
          if (g) Object.assign(g, payload);
          else state.gaps.push({ id: "gap-" + Date.now(), ...payload });
          closeModal();
          saveState();
          renderAll();
        }
      }
    ]);
  }

  function bindPrioritisationEvents() {
    document.getElementById("btn-reset-weights").addEventListener("click", () => {
      state.criteria = deepClone(D.DEFAULT_CRITERIA);
      state.scores = deepClone(D.DEFAULT_SCORES);
      saveState();
      renderAll();
    });
    document.getElementById("btn-add-gap").addEventListener("click", () => openGapModal(null));
    document.getElementById("btn-export-gaps-csv").addEventListener("click", () => {
      const headers = ["What I was looking for", "Where I looked", "Why I stopped / what blocked me", "What I think would find it"];
      const rows = state.gaps.map((g) => [g.lookingFor, g.whereLooked, g.whyStopped, g.whatWouldFindIt]);
      downloadFile("Exicom_Mexico_Research_Gaps_Task4.csv", C.toCsv(headers, rows), "text/csv;charset=utf-8");
    });
  }

  /* ==================== EXPORT SUMMARY & PRINTABLE REPORT ==================== */
  function exportFullProjectSummary() {
    const lc = C.computeLandedCost(state.landedCost);
    const be = C.computeBreakEvenAnalysis(state.strategy);
    const rk = C.computeTowerCoRankings(state.towercos, state.criteria, state.scores);
    const rec = C.buildTask3Recommendation(rk, be);
    const bundle = {
      generatedAt: new Date().toISOString(),
      application: "EXICOM | MEXICO MARKET ENTRY SIMULATOR",
      dataIntegrityNotice: "TowerCo & tariff tables represent verified public sources (missing tower counts left blank). Financial unit costs, freight, CapEx & demand are hypothetical scenario assumptions.",
      currency: state.currency,
      exchangeRates: { usdToMxn: state.landedCost.fxUsdToMxn, usdToInr: state.landedCost.fxUsdToInr },
      task1TowerCos: state.towercos,
      task2Tariffs: state.tariffs,
      module4LandedCostResult: lc,
      module5And6BreakEvenResult: be,
      task3Recommendation: rec,
      task4ResearchGaps: state.gaps
    };
    downloadFile("Exicom_Mexico_Market_Entry_Summary.json", JSON.stringify(bundle, null, 2), "application/json");
  }

  function printExecutiveReport() {
    const lc = C.computeLandedCost(state.landedCost);
    const be = C.computeBreakEvenAnalysis(state.strategy);
    const rk = C.computeTowerCoRankings(state.towercos, state.criteria, state.scores);
    const rec = C.buildTask3Recommendation(rk, be);

    const tcM = C.computeTowerCoMetrics(state.towercos);

    document.getElementById("print-report").innerHTML = `
      <div class="print-section">
        <h1 style="margin:0; color:#1F3864;">EXICOM | MEXICO MARKET ENTRY &amp; SUPPLY CHAIN REPORT</h1>
        <p style="margin:4px 0 12px; color:#475569;">Critical Power Solutions – Latin America Expansion | Generated ${new Date().toLocaleDateString()}</p>
        <p style="font-size:9.5pt; background:#FFFBEB; border:1px solid #FCD34D; padding:6px 8px;">
          <strong>Integrity Notice:</strong> TowerCo records &amp; Mexican HS 8507.60 tariff data (checked vs Dec 2025, Apr 23, 2026 &amp; Oct 2026 DOF reforms + Anexo 2.4.1 NOM flags) come from public filings/SNICE/DOF (undisclosed counts left blank). Landed-cost and Model A/B financials reflect editable hypothetical modeling assumptions.
        </p>
      </div>

      <div class="print-section">
        <h2 style="color:#1F3864; border-bottom:2px solid #1F3864;">Task 3 — First Customer Recommendation</h2>
        <p><strong>Which company?</strong> ${esc(rec.whichCompany)}</p>
        <p><strong>Why that one — what did you weigh?</strong><br/>${esc(rec.whySelected).replace(/\n\n/g, "<br/><br/>")}</p>
        <p><strong>What would make you change your mind?</strong><br/>${esc(rec.whatCouldChange).replace(/\n\n/g, "<br/><br/>")}</p>
      </div>

      <div class="print-section">
        <h2 style="color:#1F3864; border-bottom:2px solid #1F3864;">Task 1 — Top Mexican TowerCos (${tcM.pureTowerFloorsSum.toLocaleString()} Commercial Tower Floors · ${tcM.broadSitesSum.toLocaleString()} Broad Sites · ${tcM.stateUtilitySum.toLocaleString()} CFE State LTE Separated)</h2>
        <table class="print-table">
          <thead><tr><th>Rank</th><th>Company</th><th>Asset Model</th><th>Disclosed Count &amp; Metric</th><th>Conf.</th><th>Score</th></tr></thead>
          <tbody>
            ${rk.ranked.slice(0, 10).map((r, i) => `
              <tr>
                <td>#${i + 1}</td>
                <td>${esc(r.company)}</td>
                <td>${esc(r.assetType || "—")}</td>
                <td>${r.towersMexico !== null && r.towersMexico !== "" ? `${Number(r.towersMexico).toLocaleString()} (${esc(r.countUnit || "")})` : "Not verified"}</td>
                <td>${esc(r.confidence)}</td>
                <td>${r.totalScore.toFixed(1)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="print-section">
        <h2 style="color:#1F3864; border-bottom:2px solid #1F3864;">Modules 4–6 — Landed Cost &amp; Supply Chain Economics [HYPOTHETICAL]</h2>
        <p>
          <strong>Module 4 Batch (${lc.qty} units, ${lc.shippingMode.toUpperCase()}):</strong>
          Cash Landed Cost = ${fmt(lc.unitCash)}/unit (${fmt(lc.totalLandedCostCash)} total) · Economic Ex-VAT = ${fmt(lc.unitEconomic)}/unit.<br/>
          <strong>Strategy Comparison @ ${be.demand.toLocaleString()} units/yr:</strong>
          Model A (India Export) = ${fmt(be.sim.modelA.totalAnnual, 0)}/yr (${fmt(be.sim.modelA.allInUnit)}/u) vs. Model B (Mexico Assembly) = ${fmt(be.sim.modelB.totalAnnualExCapex, 0)}/yr OpEx (${fmt(be.sim.modelB.allInUnitExCapex)}/u).<br/>
          <strong>Break-Even Volume:</strong> ${be.operatingBreakEvenVolume !== null ? be.operatingBreakEvenVolume.toLocaleString() + " units/yr" : esc(be.operatingBreakEvenReason)} · <strong>Payback:</strong> ${esc(be.paybackStatus)}.
        </p>
      </div>

      <div class="print-section">
        <h2 style="color:#1F3864; border-bottom:2px solid #1F3864;">Task 4 — Research Gaps Log</h2>
        <table class="print-table">
          <thead><tr><th>What I was looking for</th><th>Where I looked</th><th>Why I stopped</th><th>What would find it</th></tr></thead>
          <tbody>
            ${state.gaps.map((g) => `<tr><td>${esc(g.lookingFor)}</td><td>${esc(g.whereLooked)}</td><td>${esc(g.whyStopped)}</td><td>${esc(g.whatWouldFindIt)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;

    window.print();
  }

  /* ==================== SYNC FORM CONTROLS WITH STATE ==================== */
  function setValSafe(id, val) {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) {
      el.value = val;
    }
  }

  function syncInputValues() {
    const lc = state.landedCost;
    setValSafe("lc-unitMfgCost", lc.unitMfgCost);
    setValSafe("lc-quantity", lc.quantity);
    setValSafe("lc-packagingPerUnit", lc.packagingPerUnit);
    setValSafe("lc-inlandExport", lc.inlandExportPerShipment);
    setValSafe("lc-exportHandling", lc.exportHandlingPerShipment);
    setValSafe("lc-intlFreight", lc.shippingMode === "air" ? lc.intlFreightAirPerShipment : lc.intlFreightSeaPerShipment);
    setValSafe("lc-insuranceRatePct", lc.insuranceRatePct);
    setValSafe("lc-destPortHandling", lc.destPortHandlingPerShipment);
    setValSafe("lc-customsClearance", lc.customsClearancePerShipment);
    setValSafe("lc-localMexDelivery", lc.localMexicoDeliveryPerShipment);
    setValSafe("lc-valuationBasis", lc.customsValuationBasis);
    setValSafe("lc-customValuationPct", lc.customValuationPct);
    setValSafe("lc-igiPct", lc.igiPct);
    setValSafe("lc-dtaPct", lc.dtaPct);
    setValSafe("lc-ivaPct", lc.ivaPct);
    setValSafe("lc-otherCharges", lc.otherChargesPerShipment);
    document.getElementById("lc-vatRecoverable").checked = Boolean(lc.vatRecoverable);

    document.querySelectorAll("#lc-mode-group button").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-mode") === lc.shippingMode);
    });

    const a = state.strategy.modelA;
    setValSafe("m5-a-cell", a.cellAndComponentCost);
    setValSafe("m5-a-mfg", a.indiaMfgAssemblyCost);
    setValSafe("m5-a-pkg", a.indiaPackagingCost);
    setValSafe("m5-a-inland", a.indiaInlandLogistics);
    setValSafe("m5-a-exp", a.exportHandling);
    setValSafe("m5-a-freight", a.intlFreight);
    setValSafe("m5-a-ins", a.insuranceRatePct);
    setValSafe("m5-a-igi", a.mexIgiPct);
    setValSafe("m5-a-dta", a.mexDtaPct);
    setValSafe("m5-a-iva", a.mexIvaPct);
    setValSafe("m5-a-clr", a.customsClearancePort);
    setValSafe("m5-a-local", a.localDeliveryMex);
    setValSafe("m5-a-fixed", a.annualFixedCost);

    const b = state.strategy.modelB;
    setValSafe("m5-b-labor", b.assemblyLaborMex);
    setValSafe("m5-b-elec", b.electricityOpexMex);
    setValSafe("m5-b-qa", b.qualityTestingMex);
    setValSafe("m5-b-pkg", b.localPackagingMex);
    setValSafe("m5-b-waste", b.wastagePct);
    setValSafe("m5-b-dist", b.localDistributionMex);
    setValSafe("m5-b-clr", b.customsClearancePort);
    setValSafe("m5-b-dta", b.mexDtaPct);
    setValSafe("m5-b-iva", b.mexIvaPct);
    setValSafe("m5-b-fixed", b.annualFixedOverhead);
    setValSafe("m5-b-capex", b.initialCapEx);
    setValSafe("m5-b-cap", b.annualCapacity);
    document.getElementById("m5-vat-recoverable").checked = Boolean(state.strategy.vatRecoverable);
    document.getElementById("m5-b-origin").checked = Boolean(b.rulesOfOriginVerified);

    const slider = document.getElementById("m6-demand-slider");
    slider.max = String(Math.max(15000, state.strategy.demand.annualDemand));
    setValSafe("m6-demand-slider", state.strategy.demand.annualDemand);
    setValSafe("m6-demand-input", state.strategy.demand.annualDemand);
    setValSafe("m6-a-freight", a.intlFreight);
    setValSafe("m6-a-igi", a.mexIgiPct);
    setValSafe("m6-b-fixed", b.annualFixedOverhead);
    setValSafe("m6-b-capex", b.initialCapEx);
    setValSafe("m6-b-labor", b.assemblyLaborMex);
  }

  /* ==================== MASTER RENDER LOOP ==================== */
  function renderAll() {
    const landedRes = C.computeLandedCost(state.landedCost);
    const breakEvenRes = C.computeBreakEvenAnalysis(state.strategy);
    const rankingRes = C.computeTowerCoRankings(state.towercos, state.criteria, state.scores);
    const task3Rec = C.buildTask3Recommendation(rankingRes, breakEvenRes);

    renderDashboard(landedRes, breakEvenRes, rankingRes, task3Rec);
    renderTowerCoModule();
    renderTariffModule();
    renderLandedCostModule(landedRes);
    renderStrategyModule(breakEvenRes.sim);
    renderBreakEvenModule(breakEvenRes);
    renderPrioritisationModule(rankingRes, task3Rec);
  }

  /* ==================== BOOTSTRAP ==================== */
  document.addEventListener("DOMContentLoaded", () => {
    bindGlobalEvents();
    bindTowerCoEvents();
    bindTariffEvents();
    bindLandedCostEvents();
    bindStrategyEvents();
    bindBreakEvenEvents();
    bindPrioritisationEvents();
    syncInputValues();
    setActiveModule(state.activeModule || "mod-1");
  });
})();
