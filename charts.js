/**
 * EXICOM | MEXICO MARKET ENTRY SIMULATOR
 * Dependency-Free Interactive SVG Charting Engine
 * Works identically online, offline, over file://, and in print/PDF exports.
 */

window.EXICOM_CHARTS = (function () {
  const C = window.EXICOM_CALC;

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function attachTooltipHandlers(container) {
    const tooltip = document.getElementById("chart-tooltip");
    if (!tooltip) return;
    const targets = container.querySelectorAll("[data-tip]");
    targets.forEach((el) => {
      el.addEventListener("mouseenter", (e) => {
        tooltip.innerHTML = el.getAttribute("data-tip");
        tooltip.classList.add("visible");
        positionTooltip(tooltip, e);
      });
      el.addEventListener("mousemove", (e) => positionTooltip(tooltip, e));
      el.addEventListener("mouseleave", () => {
        tooltip.classList.remove("visible");
      });
    });
  }

  function positionTooltip(tooltip, e) {
    const pad = 14;
    let x = e.clientX + pad;
    let y = e.clientY + pad;
    const rect = tooltip.getBoundingClientRect();
    if (x + rect.width > window.innerWidth - 12) x = e.clientX - rect.width - pad;
    if (y + rect.height > window.innerHeight - 12) y = e.clientY - rect.height - pad;
    tooltip.style.left = `${Math.max(8, x)}px`;
    tooltip.style.top = `${Math.max(8, y)}px`;
  }

  /**
   * 1. TowerCo Verified Portfolio Horizontal Bar Chart
   */
  function renderTowerCoChart(containerId, towercos) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const verified = towercos
      .filter((t) => t.towersMexico !== null && t.towersMexico !== undefined && t.towersMexico !== "" && Number.isFinite(Number(t.towersMexico)))
      .map((t) => ({ ...t, towers: Number(t.towersMexico) }))
      .sort((a, b) => b.towers - a.towers);

    const unverifiedCount = towercos.length - verified.length;

    if (verified.length === 0) {
      el.innerHTML = `<div class="chart-empty">Data not available — no verified numeric tower counts entered.</div>`;
      return;
    }

    const maxVal = Math.max(...verified.map((d) => d.towers), 1);
    const W = 680;
    const rowH = 42;
    const topPad = 14;
    const leftPad = 195;
    const rightPad = 95;
    const bottomPad = 24;
    const H = topPad + verified.length * rowH + bottomPad;
    const plotW = W - leftPad - rightPad;

    const bars = verified.map((d, i) => {
      const y = topPad + i * rowH;
      const barW = Math.max(4, (d.towers / maxVal) * plotW);
      const shortName = d.company.length > 26 ? d.company.slice(0, 25) + "…" : d.company;
      const unitShort = d.comparabilityTier === "commercial-sites"
        ? "sites"
        : d.comparabilityTier === "state-utility"
          ? "state LTE towers"
          : "towers (floor)";
      const fill = d.comparabilityTier === "state-utility"
        ? "#D97706"
        : d.id === "tc-mtp"
          ? "#0D9488"
          : d.comparabilityTier === "commercial-sites"
            ? "#1F3864"
            : "#0284C7";
      const tip = `<strong>${esc(d.company)}</strong><br/>Asset Type: ${esc(d.assetType || "TowerCo")}<br/>Reported: <strong>${d.towers.toLocaleString()}</strong> (${esc(d.countUnit || unitShort)})<br/>Confidence: ${esc(d.confidence)} · As at: ${esc(d.asAtDate || "Not specified")}<br/>Overlap/Caveat: ${esc(d.overlapRisk || "None")}`;
      return `
        <g class="chart-hover" data-tip="${esc(tip)}">
          <text x="${leftPad - 10}" y="${y + 20}" text-anchor="end" class="svg-label-dark">${esc(shortName)}</text>
          <rect x="${leftPad}" y="${y + 5}" width="${plotW}" height="22" rx="4" fill="#F1F5F9" />
          <rect x="${leftPad}" y="${y + 5}" width="${barW.toFixed(1)}" height="22" rx="4" fill="${fill}" />
          <text x="${(leftPad + barW + 8).toFixed(1)}" y="${y + 20}" class="svg-val-text">${d.towers.toLocaleString()} ${unitShort}</text>
        </g>
      `;
    }).join("");

    const legendY = topPad + verified.length * rowH + 6;
    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H + 20}" class="svg-chart" role="img" aria-label="Disclosed Mexican Tower and Site Portfolios">
        ${bars}
        <g transform="translate(${leftPad}, ${legendY})">
          <rect x="0" y="0" width="10" height="10" rx="2" fill="#1F3864" /><text x="14" y="9" class="svg-legend-text">Broad "Sites" (incl. rooftops/DAS)</text>
          <rect x="200" y="0" width="10" height="10" rx="2" fill="#0D9488" /><text x="214" y="9" class="svg-legend-text">Commercial Towers (floor)</text>
          <rect x="370" y="0" width="10" height="10" rx="2" fill="#D97706" /><text x="384" y="9" class="svg-legend-text">State Utility LTE</text>
        </g>
        <text x="${leftPad}" y="${H + 14}" class="svg-axis-note">Definitions differ ('sites' vs 'towers' vs state utility); ${unverifiedCount} operators left blank — do not sum as one homogeneous total</text>
      </svg>
    `;
    attachTooltipHandlers(el);
  }

  /**
   * 2. Model A (India Export) vs Model B (China -> Mexico Assembly) Stacked Unit Cost Chart
   */
  function renderUnitCostCompareChart(containerId, sim, currency, fxMxn, fxInr) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const mA = sim.modelA;
    const mB = sim.modelB;

    const segmentsA = [
      { label: "Product / BOM", val: mA.fobUnit, color: "#1D4ED8" },
      { label: "Int'l Freight & Ins.", val: mA.freightUnit + mA.insuranceUnit, color: "#0284C7" },
      { label: "IGI Duty", val: mA.dutyUnit, color: "#E11D48" },
      { label: "DTA & Clearance", val: mA.dtaUnit + mA.clearanceUnit, color: "#D97706" },
      { label: "Import IVA", val: sim.vatRecoverable ? 0 : mA.ivaUnit, color: "#7C3AED" },
      { label: "Local Mex Delivery", val: mA.localDeliveryUnit, color: "#0D9488" },
      { label: "Fixed Retainer/Unit", val: mA.fixedPerUnit, color: "#475569" }
    ];

    const segmentsB = [
      { label: "Chinese BOM (Cells/BMS/Enc.)", val: mB.bomFobUnit, color: "#1D4ED8" },
      { label: "Int'l Freight & Ins.", val: mB.freightUnit + mB.insuranceUnit, color: "#0284C7" },
      { label: "Component IGI Duty", val: mB.dutyUnit, color: "#E11D48" },
      { label: "DTA & Clearance", val: mB.dtaUnit + mB.clearanceUnit, color: "#D97706" },
      { label: "Import IVA", val: sim.vatRecoverable ? 0 : mB.ivaUnit, color: "#7C3AED" },
      { label: "Mex Assembly & Dist.", val: mB.assemblyOpsUnit + mB.localDistributionUnit, color: "#0D9488" },
      { label: "Fixed OpEx Overhead/u", val: mB.fixedPerUnit, color: "#475569" },
      { label: "CapEx Amortisation/u", val: mB.amortCapexPerUnit, color: "#94A3B8" }
    ];

    const totalA = segmentsA.reduce((s, x) => s + x.val, 0);
    const totalB = segmentsB.reduce((s, x) => s + x.val, 0);
    const maxTotal = Math.max(totalA, totalB, 1);

    const W = 680;
    const H = 250;
    const leftPad = 148;
    const rightPad = 95;
    const plotW = W - leftPad - rightPad;

    function drawRow(label, subMeta, segs, yPos, totalUsd) {
      let curX = leftPad;
      const rects = segs.filter((s) => s.val > 0.01).map((s) => {
        const w = (s.val / maxTotal) * plotW;
        const tip = `<strong>${esc(label)} — ${esc(s.label)}</strong><br/>${C.formatMoney(s.val, currency, fxMxn, fxInr)} / battery`;
        const out = `<rect x="${curX.toFixed(1)}" y="${yPos}" width="${Math.max(1.5, w).toFixed(1)}" height="32" fill="${s.color}" data-tip="${esc(tip)}" class="chart-hover" />`;
        curX += w;
        return out;
      }).join("");
      return `
        <text x="${leftPad - 10}" y="${yPos + 20}" text-anchor="end" class="svg-label-dark">${esc(label)}</text>
        ${rects}
        <text x="${(curX + 8).toFixed(1)}" y="${yPos + 20}" class="svg-val-strong">${esc(C.formatMoney(totalUsd, currency, fxMxn, fxInr))}</text>
        <text x="${leftPad}" y="${yPos + 46}" class="svg-axis-text">${esc(subMeta)}</text>
      `;
    }

    const metaA = `All-In Unit = Var ${C.formatMoney(mA.variableActiveUnit, currency, fxMxn, fxInr)} + Fixed ${C.formatMoney(mA.fixedPerUnit, currency, fxMxn, fxInr)}`;
    const metaB = `Fully Loaded = Var ${C.formatMoney(mB.variableActiveUnit, currency, fxMxn, fxInr)} + OpEx ${C.formatMoney(mB.fixedPerUnit, currency, fxMxn, fxInr)} + CapEx ${C.formatMoney(mB.amortCapexPerUnit, currency, fxMxn, fxInr)} (Ex-CapEx: ${C.formatMoney(mB.allInUnitExCapex, currency, fxMxn, fxInr)})`;

    const rowA = drawRow("Model A (India Export)", metaA, segmentsA, 18, mA.allInUnitInclAmort);
    const rowB = drawRow("Model B (Mex Assembly)", metaB, segmentsB, 86, mB.allInUnitInclAmort);

    const legendItems = [
      { label: "Product / BOM", color: "#1D4ED8" },
      { label: "Freight & Ins.", color: "#0284C7" },
      { label: "IGI Duty", color: "#E11D48" },
      { label: "DTA & Clearance", color: "#D97706" },
      { label: sim.vatRecoverable ? "IVA (Recovered)" : "Import IVA", color: "#7C3AED" },
      { label: "Mex Assembly / Deliv.", color: "#0D9488" },
      { label: "Fixed OpEx", color: "#475569" },
      { label: "CapEx Amort.", color: "#94A3B8" }
    ];

    const legendSvg = legendItems.map((it, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const lx = 20 + col * 162;
      const ly = 186 + row * 22;
      return `
        <rect x="${lx}" y="${ly}" width="11" height="11" rx="2" fill="${it.color}" />
        <text x="${lx + 16}" y="${ly + 10}" class="svg-legend-text">${esc(it.label)}</text>
      `;
    }).join("");

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Model A vs Model B Unit Cost Comparison">
        ${rowA}
        ${rowB}
        ${legendSvg}
      </svg>
    `;
    attachTooltipHandlers(el);
  }

  /**
   * 3. Cost Composition Chart (Landed Cost Breakdown for Module 1 & Module 4)
   */
  function renderCostCompositionChart(containerId, landedResult, currency, fxMxn, fxInr) {
    const el = document.getElementById(containerId);
    if (!el || !landedResult) return;

    const items = [
      { label: "Battery Mfg + Packaging", val: landedResult.productValue + landedResult.totalPackaging, color: "#1D4ED8" },
      { label: "Export Inland & Handling", val: landedResult.inlandExport + landedResult.exportHandling, color: "#475569" },
      { label: "Int'l Freight & Insurance", val: landedResult.intlFreight + landedResult.insuranceCost, color: "#0284C7" },
      { label: "Mexican IGI Duty", val: landedResult.importDuty, color: "#E11D48" },
      { label: "DTA + Customs + Port + Other", val: landedResult.dtaFee + landedResult.destPortHandling + landedResult.customsClearance + landedResult.otherCharges, color: "#D97706" },
      { label: "Import IVA (16%)", val: landedResult.importIva, color: "#7C3AED" },
      { label: "Local Mexico Delivery", val: landedResult.localMexDelivery, color: "#0D9488" }
    ];

    const total = items.reduce((s, x) => s + x.val, 0) || 1;
    const W = 640;
    const H = 220;
    const leftPad = 210;
    const rightPad = 110;
    const plotW = W - leftPad - rightPad;

    const rows = items.map((it, idx) => {
      const y = 12 + idx * 28;
      const pct = (it.val / total) * 100;
      const w = (it.val / total) * plotW;
      const tip = `<strong>${esc(it.label)}</strong><br/>Total Batch: ${C.formatMoney(it.val, currency, fxMxn, fxInr)}<br/>Share of Cash Landed Cost: ${pct.toFixed(1)}%`;
      return `
        <g class="chart-hover" data-tip="${esc(tip)}">
          <text x="${leftPad - 10}" y="${y + 15}" text-anchor="end" class="svg-label-dark">${esc(it.label)}</text>
          <rect x="${leftPad}" y="${y + 2}" width="${plotW}" height="17" rx="3" fill="#F1F5F9" />
          <rect x="${leftPad}" y="${y + 2}" width="${Math.max(it.val > 0 ? 3 : 0, w).toFixed(1)}" height="17" rx="3" fill="${it.color}" />
          <text x="${(leftPad + Math.max(it.val > 0 ? 3 : 0, w) + 8).toFixed(1)}" y="${y + 15}" class="svg-val-text">${esc(C.formatShortMoney(it.val, currency, fxMxn, fxInr))} (${pct.toFixed(1)}%)</text>
        </g>
      `;
    }).join("");

    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Landed Cost Composition Breakdown">${rows}</svg>`;
    attachTooltipHandlers(el);
  }

  /**
   * 4. Break-Even Annual Volume Cost Curve
   */
  function renderBreakEvenChart(containerId, be, currency, fxMxn, fxInr) {
    const el = document.getElementById(containerId);
    if (!el || !be || !be.curvePoints.length) return;

    const pts = be.curvePoints;
    const W = 680;
    const H = 290;
    const padL = 78;
    const padR = 28;
    const padT = 26;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxX = Math.max(...pts.map((p) => p.volume), 1);
    const maxY = Math.max(
      ...pts.map((p) => Math.max(p.modelACost, p.modelBOpexCost, p.modelBAmortCost)),
      1
    );

    const xOf = (v) => padL + (v / maxX) * plotW;
    const yOf = (cost) => padT + plotH - (cost / maxY) * plotH;

    const linePath = (key) => pts.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.volume).toFixed(1)},${yOf(p[key]).toFixed(1)}`).join(" ");

    // Gridlines
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const val = maxY * f;
      const y = yOf(val);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="3,3" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="svg-axis-text">${esc(C.formatShortMoney(val, currency, fxMxn, fxInr))}</text>
      `;
    }).join("");

    const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const v = Math.round(maxX * f);
      const x = xOf(v);
      return `
        <line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="#F1F5F9" />
        <text x="${x.toFixed(1)}" y="${H - 22}" text-anchor="middle" class="svg-axis-text">${v.toLocaleString()}</text>
      `;
    }).join("");

    // Current demand marker
    const curX = xOf(Math.min(be.demand, maxX));
    const curMarker = `
      <line x1="${curX.toFixed(1)}" y1="${padT}" x2="${curX.toFixed(1)}" y2="${padT + plotH}" stroke="#0284C7" stroke-width="1.5" stroke-dasharray="4,3" />
      <text x="${Math.min(W - padR - 45, curX + 5).toFixed(1)}" y="${padT + 13}" class="svg-tag-blue">Demand: ${be.demand.toLocaleString()}</text>
    `;

    // Break-even marker if valid & inside chart
    let beMarker = "";
    if (be.operatingBreakEvenVolume !== null && be.operatingBreakEvenVolume > 0 && be.operatingBreakEvenVolume <= maxX) {
      const bx = xOf(be.operatingBreakEvenVolume);
      const byCost = be.sim.modelA.fixedAnnual + be.operatingBreakEvenVolume * be.sim.modelA.variableActiveUnit;
      const by = yOf(byCost);
      const tip = `<strong>Operating Break-Even</strong><br/>Volume: <strong>${be.operatingBreakEvenVolume.toLocaleString()} units/yr</strong><br/>Annual Cost: ${C.formatMoney(byCost, currency, fxMxn, fxInr)}`;
      beMarker = `
        <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="6" fill="#0D9488" stroke="#FFFFFF" stroke-width="2" class="chart-hover" data-tip="${esc(tip)}" />
        <text x="${Math.min(W - padR - 90, bx + 8).toFixed(1)}" y="${Math.max(padT + 26, by - 8).toFixed(1)}" class="svg-tag-teal">BEP: ${be.operatingBreakEvenVolume.toLocaleString()}/yr</text>
      `;
    }

    const hoverDots = pts.map((p) => {
      const cx = xOf(p.volume);
      const tip = `<strong>Volume: ${p.volume.toLocaleString()} units/yr</strong><br/>Model A (India): ${C.formatMoney(p.modelACost, currency, fxMxn, fxInr)}<br/>Model B (Mex OpEx): ${C.formatMoney(p.modelBOpexCost, currency, fxMxn, fxInr)}<br/>Model B (Incl. CapEx Amort): ${C.formatMoney(p.modelBAmortCost, currency, fxMxn, fxInr)}`;
      return `<rect x="${(cx - 14).toFixed(1)}" y="${padT}" width="28" height="${plotH}" fill="transparent" class="chart-hover" data-tip="${esc(tip)}" />`;
    }).join("");

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Break-Even Total Annual Cost Analysis">
        ${yTicks}
        ${xTicks}
        <path d="${linePath("modelACost")}" fill="none" stroke="#1F3864" stroke-width="2.8" />
        <path d="${linePath("modelBOpexCost")}" fill="none" stroke="#0D9488" stroke-width="2.8" />
        <path d="${linePath("modelBAmortCost")}" fill="none" stroke="#94A3B8" stroke-width="1.8" stroke-dasharray="5,4" />
        ${curMarker}
        ${beMarker}
        ${hoverDots}
        <text x="${padL + plotW / 2}" y="${H - 4}" text-anchor="middle" class="svg-axis-note">Annual Demand Volume (Batteries / Year)</text>
        <g transform="translate(${padL}, 10)">
          <rect x="0" y="0" width="12" height="3" fill="#1F3864" /><text x="16" y="4" class="svg-legend-text">Model A (India Export)</text>
          <rect x="165" y="0" width="12" height="3" fill="#0D9488" /><text x="181" y="4" class="svg-legend-text">Model B (Mex OpEx)</text>
          <rect x="315" y="0" width="12" height="3" fill="#94A3B8" /><text x="331" y="4" class="svg-legend-text">Model B (Incl. CapEx Amort.)</text>
        </g>
      </svg>
    `;
    attachTooltipHandlers(el);
  }

  /**
   * 5. Sensitivity Tornado Chart (Annual Net Savings Model A - Model B)
   */
  function renderSensitivityChart(containerId, sensitivityRows, currency, fxMxn, fxInr) {
    const el = document.getElementById(containerId);
    if (!el || !sensitivityRows || !sensitivityRows.length) return;

    const maxAbs = Math.max(
      ...sensitivityRows.map((r) => Math.max(Math.abs(r.lowAnnualSavings), Math.abs(r.highAnnualSavings), Math.abs(r.baseAnnualSavings))),
      1000
    );

    const W = 680;
    const rowH = 44;
    const topPad = 28;
    const leftPad = 240;
    const rightPad = 28;
    const H = topPad + sensitivityRows.length * rowH + 26;
    const plotW = W - leftPad - rightPad;
    const zeroX = leftPad + plotW / 2;
    const scale = (plotW / 2) / maxAbs;

    const baseNet = sensitivityRows[0].baseAnnualSavings;
    const baseX = zeroX + baseNet * scale;

    const bars = sensitivityRows.map((r, idx) => {
      const y = topPad + idx * rowH;
      const x1 = zeroX + Math.min(r.lowAnnualSavings, r.highAnnualSavings) * scale;
      const x2 = zeroX + Math.max(r.lowAnnualSavings, r.highAnnualSavings) * scale;
      const spanW = Math.max(4, x2 - x1);
      const lowX = zeroX + r.lowAnnualSavings * scale;
      const highX = zeroX + r.highAnnualSavings * scale;

      const tip = `<strong>${esc(r.lever)}</strong><br/>Variable: <code>${esc(r.changedVariable)}</code><br/>Low (${esc(r.lowLabel)}): ${C.formatMoney(r.lowAnnualSavings, currency, fxMxn, fxInr)} (${esc(r.lowWinner)})<br/>Base (${esc(r.baseLabel)}): ${C.formatMoney(r.baseAnnualSavings, currency, fxMxn, fxInr)} (${esc(r.baseWinner)})<br/>High (${esc(r.highLabel)}): ${C.formatMoney(r.highAnnualSavings, currency, fxMxn, fxInr)} (${esc(r.highWinner)})`;
      const shortLever = r.lever.length > 34 ? r.lever.slice(0, 33) + "…" : r.lever;
      return `
        <g class="chart-hover" data-tip="${esc(tip)}">
          <text x="${leftPad - 10}" y="${y + 22}" text-anchor="end" class="svg-label-dark">${esc(shortLever)}</text>
          <rect x="${x1.toFixed(1)}" y="${y + 8}" width="${spanW.toFixed(1)}" height="18" rx="4" fill="#CBD5E1" />
          <circle cx="${lowX.toFixed(1)}" cy="${y + 17}" r="5.5" fill="#1D4ED8" />
          <circle cx="${highX.toFixed(1)}" cy="${y + 17}" r="5.5" fill="#0D9488" />
        </g>
      `;
    }).join("");

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Sensitivity Analysis on Annual Net Savings">
        <line x1="${zeroX.toFixed(1)}" y1="${topPad - 6}" x2="${zeroX.toFixed(1)}" y2="${H - 22}" stroke="#475569" stroke-width="1.5" stroke-dasharray="3,3" />
        <line x1="${baseX.toFixed(1)}" y1="${topPad - 6}" x2="${baseX.toFixed(1)}" y2="${H - 22}" stroke="#D97706" stroke-width="1.5" />
        <text x="${(leftPad + plotW * 0.2).toFixed(1)}" y="15" text-anchor="middle" class="svg-axis-text">← Model A (India) Cheaper</text>
        <text x="${(leftPad + plotW * 0.8).toFixed(1)}" y="15" text-anchor="middle" class="svg-axis-text">Model B (Mexico) Savings →</text>
        ${bars}
        <text x="${zeroX.toFixed(1)}" y="${H - 6}" text-anchor="middle" class="svg-axis-note">Annual OpEx Savings (Model A − Model B; Amber Line = Base ${esc(C.formatShortMoney(baseNet, currency, fxMxn, fxInr))}, Blue = Low, Teal = High)</text>
      </svg>
    `;
    attachTooltipHandlers(el);
  }

  /**
   * 6. TowerCo Weighted Ranking Horizontal Stacked Bar Chart
   */
  function renderRankingChart(containerId, ranked) {
    const el = document.getElementById(containerId);
    if (!el || !ranked || !ranked.length) return;

    const topList = ranked.slice(0, 8);
    const colors = ["#1F3864", "#0D9488", "#0284C7", "#7C3AED", "#D97706"];
    const W = 680;
    const rowH = 34;
    const leftPad = 215;
    const rightPad = 70;
    const topPad = 14;
    const H = topPad + topList.length * rowH + 34;
    const plotW = W - leftPad - rightPad;

    const rows = topList.map((tc, i) => {
      const y = topPad + i * rowH;
      let curX = leftPad;
      const segs = tc.criterionDetails.map((cd, cIdx) => {
        const w = (cd.weightedPoints / 100) * plotW;
        const tip = `<strong>#${i + 1} ${esc(tc.company)}</strong><br/>${esc(cd.name)}: ${cd.rawScore.toFixed(1)}/5 (${cd.weightedPoints.toFixed(1)} pts)`;
        const out = `<rect x="${curX.toFixed(1)}" y="${y + 4}" width="${Math.max(1, w).toFixed(1)}" height="20" fill="${colors[cIdx % colors.length]}" class="chart-hover" data-tip="${esc(tip)}" />`;
        curX += w;
        return out;
      }).join("");
      const shortName = tc.company.length > 29 ? tc.company.slice(0, 28) + "…" : tc.company;
      return `
        <text x="${leftPad - 10}" y="${y + 18}" text-anchor="end" class="svg-label-dark">#${i + 1} ${esc(shortName)}</text>
        <rect x="${leftPad}" y="${y + 4}" width="${plotW}" height="20" rx="3" fill="#F1F5F9" />
        ${segs}
        <text x="${(curX + 8).toFixed(1)}" y="${y + 18}" class="svg-val-strong">${tc.totalScore.toFixed(1)}</text>
      `;
    }).join("");

    const legend = (topList[0]?.criterionDetails || []).map((cd, idx) => {
      const lx = 20 + (idx % 3) * 218;
      const ly = H - 24 + Math.floor(idx / 3) * 14;
      const shortCrit = cd.name.length > 28 ? cd.name.slice(0, 27) + "…" : cd.name;
      return `
        <rect x="${lx}" y="${ly}" width="9" height="9" rx="2" fill="${colors[idx % colors.length]}" />
        <text x="${lx + 13}" y="${ly + 8}" class="svg-legend-text">${esc(shortCrit)}</text>
      `;
    }).join("");

    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="TowerCo Prioritisation Weighted Score Ranking">${rows}${legend}</svg>`;
    attachTooltipHandlers(el);
  }

  return {
    renderTowerCoChart,
    renderUnitCostCompareChart,
    renderCostCompositionChart,
    renderBreakEvenChart,
    renderSensitivityChart,
    renderRankingChart
  };
})();
