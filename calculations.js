/**
 * EXICOM | MEXICO MARKET ENTRY SIMULATOR
 * Pure Financial, Customs, Supply-Chain, Comparability & Prioritisation Calculation Engine
 * Zero DOM dependencies — 100% auditable and unit-testable.
 */

window.EXICOM_CALC = (function () {
  function safeNum(val, fallback = 0) {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function nonNeg(val, fallback = 0) {
    return Math.max(0, safeNum(val, fallback));
  }

  /**
   * Currency conversion helper (canonical base is USD)
   */
  function convertFromUsd(amountUsd, currency, fxUsdToMxn, fxUsdToInr) {
    const val = safeNum(amountUsd, 0);
    if (currency === "MXN") return val * nonNeg(fxUsdToMxn, 20.1);
    if (currency === "INR") return val * nonNeg(fxUsdToInr, 85.5);
    return val;
  }

  function formatMoney(amountUsd, currency = "USD", fxUsdToMxn = 20.1, fxUsdToInr = 85.5, decimals = 2) {
    if (amountUsd === null || amountUsd === undefined || !Number.isFinite(amountUsd)) {
      return "Data not available";
    }
    const converted = convertFromUsd(amountUsd, currency, fxUsdToMxn, fxUsdToInr);
    const symbol = currency === "MXN" ? "MX$" : currency === "INR" ? "₹" : "$";
    const absVal = Math.abs(converted);
    const formatted = absVal.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
    return (converted < 0 ? "-" : "") + symbol + formatted + (currency === "USD" ? " USD" : "");
  }

  function formatShortMoney(amountUsd, currency = "USD", fxUsdToMxn = 20.1, fxUsdToInr = 85.5) {
    if (amountUsd === null || amountUsd === undefined || !Number.isFinite(amountUsd)) {
      return "Data not available";
    }
    const converted = convertFromUsd(amountUsd, currency, fxUsdToMxn, fxUsdToInr);
    const symbol = currency === "MXN" ? "MX$" : currency === "INR" ? "₹" : "$";
    const absVal = Math.abs(converted);
    const sign = converted < 0 ? "-" : "";
    if (absVal >= 1e6) return `${sign}${symbol}${(absVal / 1e6).toFixed(2)}M`;
    if (absVal >= 1e3) return `${sign}${symbol}${(absVal / 1e3).toFixed(1)}k`;
    return `${sign}${symbol}${absVal.toFixed(0)}`;
  }

  /**
   * TowerCo Comparability Breakdown (Prevents falsely summing "sites", "towers", and state utility networks)
   */
  function computeTowerCoMetrics(towercos) {
    const totalCompanies = towercos.length;
    const verifiedOwnerCount = towercos.filter((t) => (t.ownership || "").trim().length > 0).length;
    const isNum = (t) => t.towersMexico !== null && t.towersMexico !== undefined && t.towersMexico !== "" && Number.isFinite(Number(t.towersMexico));

    const disclosedRows = towercos.filter(isNum);
    const undisclosedRows = towercos.filter((t) => !isNum(t));

    // Separate strictly by reported asset definition & commercial vs state mandate
    const commercialTowerFloorRows = disclosedRows.filter((t) => t.comparabilityTier === "commercial-towers");
    const commercialSiteRows = disclosedRows.filter((t) => t.comparabilityTier === "commercial-sites");
    const stateUtilityRows = disclosedRows.filter((t) => t.comparabilityTier === "state-utility");
    const otherCommercialRows = disclosedRows.filter((t) => !["commercial-towers", "commercial-sites", "state-utility"].includes(t.comparabilityTier));

    const sumArr = (arr) => arr.reduce((s, x) => s + Number(x.towersMexico), 0);

    const pureTowerFloorsSum = sumArr(commercialTowerFloorRows) + sumArr(otherCommercialRows);
    const broadSitesSum = sumArr(commercialSiteRows);
    const stateUtilitySum = sumArr(stateUtilityRows);
    const commercialMixedSum = pureTowerFloorsSum + broadSitesSum;

    return {
      totalCompanies,
      verifiedOwnerCount,
      disclosedCount: disclosedRows.length,
      undisclosedCount: undisclosedRows.length,
      countCoveragePct: totalCompanies > 0 ? Math.round((disclosedRows.length / totalCompanies) * 100) : 0,
      pureTowerFloorCount: commercialTowerFloorRows.length + otherCommercialRows.length,
      pureTowerFloorsSum,
      broadSiteCount: commercialSiteRows.length,
      broadSitesSum,
      commercialMixedSum,
      stateUtilityCount: stateUtilityRows.length,
      stateUtilitySum,
      confACount: towercos.filter((t) => t.confidence === "A").length
    };
  }

  /**
   * MODULE 4 — Landed Cost Calculator
   */
  function computeLandedCost(params) {
    const qty = Math.max(1, Math.round(nonNeg(params.quantity, 1)));
    const unitMfgCost = nonNeg(params.unitMfgCost);
    const packagingPerUnit = nonNeg(params.packagingPerUnit);
    const inlandExport = nonNeg(params.inlandExportPerShipment);
    const exportHandling = nonNeg(params.exportHandlingPerShipment);
    const shippingMode = params.shippingMode === "air" ? "air" : "sea";
    const intlFreight = shippingMode === "air"
      ? nonNeg(params.intlFreightAirPerShipment)
      : nonNeg(params.intlFreightSeaPerShipment);
    const insuranceRatePct = nonNeg(params.insuranceRatePct);
    const destPortHandling = nonNeg(params.destPortHandlingPerShipment);
    const customsClearance = nonNeg(params.customsClearancePerShipment);
    const localMexDelivery = nonNeg(params.localMexicoDeliveryPerShipment);
    const otherCharges = nonNeg(params.otherChargesPerShipment);

    const productValue = unitMfgCost * qty;
    const totalPackaging = packagingPerUnit * qty;
    const fobValue = productValue + totalPackaging + inlandExport + exportHandling;
    const insuranceCost = (fobValue + intlFreight) * (insuranceRatePct / 100);
    const cifValue = fobValue + intlFreight + insuranceCost;

    let customsValue = cifValue;
    let basisLabel = "Statutory CIF (Valor en Aduana: Product + Packing + Export Inland/Handling + Int'l Freight + Insurance)";
    if (params.customsValuationBasis === "fob") {
      customsValue = productValue + totalPackaging;
      basisLabel = "FOB Product + Packaging Only (Sensitivity Reference — non-statutory for Mexican ocean/air import)";
    } else if (params.customsValuationBasis === "custom") {
      const pct = nonNeg(params.customValuationPct, 100);
      customsValue = cifValue * (pct / 100);
      basisLabel = `Custom Valuation Basis (${pct}% of CIF)`;
    }

    const igiPct = nonNeg(params.igiPct);
    const dtaPct = nonNeg(params.dtaPct);
    const ivaPct = nonNeg(params.ivaPct);

    const importDuty = customsValue * (igiPct / 100);
    const dtaFee = customsValue * (dtaPct / 100);
    const ivaBase = customsValue + importDuty + dtaFee + otherCharges;
    const importIva = ivaBase * (ivaPct / 100);

    const totalImportCashAtCustoms = importDuty + dtaFee + importIva + destPortHandling + customsClearance + otherCharges;
    const totalLandedCostCash = cifValue + importDuty + dtaFee + importIva + destPortHandling + customsClearance + localMexDelivery + otherCharges;

    const vatRecoverable = Boolean(params.vatRecoverable);
    const totalLandedCostEconomic = vatRecoverable ? (totalLandedCostCash - importIva) : totalLandedCostCash;

    const unitCash = totalLandedCostCash / qty;
    const unitEconomic = totalLandedCostEconomic / qty;

    const formulas = [
      {
        step: "1. Product & Export FOB Value",
        formula: "(Unit Mfg Cost × Qty) + (Pkg/Unit × Qty) + Export Inland + Export Handling",
        calculation: `(${unitMfgCost.toFixed(2)} × ${qty}) + (${packagingPerUnit.toFixed(2)} × ${qty}) + ${inlandExport.toFixed(2)} + ${exportHandling.toFixed(2)}`,
        resultUsd: fobValue
      },
      {
        step: "2. Cargo Insurance & CIF Value",
        formula: "Insurance = (FOB + Int'l Freight) × Insurance%;  CIF = FOB + Int'l Freight + Insurance",
        calculation: `(${fobValue.toFixed(2)} + ${intlFreight.toFixed(2)}) × ${insuranceRatePct}% = ${insuranceCost.toFixed(2)} → CIF`,
        resultUsd: cifValue
      },
      {
        step: "3. Customs Value (Valor en Aduana)",
        formula: basisLabel,
        calculation: `Customs Valuation Base = ${customsValue.toFixed(2)}`,
        resultUsd: customsValue
      },
      {
        step: "4. Mexican Import Duty (IGI)",
        formula: "Customs Value × IGI %",
        calculation: `${customsValue.toFixed(2)} × ${igiPct.toFixed(2)}%`,
        resultUsd: importDuty
      },
      {
        step: "5. Customs Processing Fee (DTA)",
        formula: "Customs Value × DTA % (Art. 49 Ley Federal de Derechos — standard 0.8% / 8 al millar)",
        calculation: `${customsValue.toFixed(2)} × ${dtaPct.toFixed(2)}%`,
        resultUsd: dtaFee
      },
      {
        step: "6. Import VAT / IVA (Compounded Base)",
        formula: "(Customs Value + IGI + DTA + Other Dutiable Fees) × IVA %",
        calculation: `(${customsValue.toFixed(2)} + ${importDuty.toFixed(2)} + ${dtaFee.toFixed(2)} + ${otherCharges.toFixed(2)}) × ${ivaPct.toFixed(2)}%`,
        resultUsd: importIva
      },
      {
        step: "7. Import Cash Requirement at Customs",
        formula: "IGI + DTA + Import IVA + Port Handling + Brokerage + Other Fees",
        calculation: `${importDuty.toFixed(2)} + ${dtaFee.toFixed(2)} + ${importIva.toFixed(2)} + ${destPortHandling.toFixed(2)} + ${customsClearance.toFixed(2)} + ${otherCharges.toFixed(2)}`,
        resultUsd: totalImportCashAtCustoms
      },
      {
        step: "8. Total Landed Cost (Cash Basis)",
        formula: "CIF + IGI + DTA + Import IVA + Port Handling + Customs Clearance + Local Mex Delivery + Other",
        calculation: `Total for ${qty} units = ${totalLandedCostCash.toFixed(2)} (${unitCash.toFixed(2)} / unit)`,
        resultUsd: totalLandedCostCash
      },
      {
        step: "9. Economic Landed Cost (Ex-Recoverable VAT)",
        formula: vatRecoverable
          ? "Total Cash Landed Cost − Recoverable Import IVA (verified Mexican VAT-creditable entity)"
          : "Equals Total Cash Landed Cost (VAT recovery NOT assumed — non-creditable / unverified)",
        calculation: vatRecoverable
          ? `${totalLandedCostCash.toFixed(2)} − ${importIva.toFixed(2)} = ${totalLandedCostEconomic.toFixed(2)} (${unitEconomic.toFixed(2)} / unit)`
          : `${totalLandedCostEconomic.toFixed(2)} (${unitEconomic.toFixed(2)} / unit)`,
        resultUsd: totalLandedCostEconomic
      }
    ];

    return {
      qty,
      shippingMode,
      productValue,
      totalPackaging,
      inlandExport,
      exportHandling,
      fobValue,
      intlFreight,
      insuranceCost,
      cifValue,
      customsValue,
      basisLabel,
      importDuty,
      dtaFee,
      ivaBase,
      importIva,
      destPortHandling,
      customsClearance,
      localMexDelivery,
      otherCharges,
      totalImportCashAtCustoms,
      totalLandedCostCash,
      totalLandedCostEconomic,
      unitCash,
      unitEconomic,
      effectiveDutyAndTaxLoadPct: customsValue > 0 ? ((importDuty + dtaFee + importIva) / customsValue) * 100 : 0,
      totalCustomsCashPctOfCv: customsValue > 0 ? (totalImportCashAtCustoms / customsValue) * 100 : 0,
      formulas
    };
  }

  /**
   * MODULE 5 — Supply Chain Strategy Simulator (Model A vs Model B)
   */
  function computeSupplyChainComparison(strategyParams, overrides = {}) {
    const a = { ...strategyParams.modelA, ...(overrides.modelA || {}) };
    const b = { ...strategyParams.modelB, ...(overrides.modelB || {}) };
    const vatRecoverable = overrides.vatRecoverable !== undefined
      ? Boolean(overrides.vatRecoverable)
      : Boolean(strategyParams.vatRecoverable);

    const aCell = nonNeg(a.cellAndComponentCost);
    const aMfg = nonNeg(a.indiaMfgAssemblyCost);
    const aPkg = nonNeg(a.indiaPackagingCost);
    const aInland = nonNeg(a.indiaInlandLogistics);
    const aExpHandling = nonNeg(a.exportHandling);
    const aFob = aCell + aMfg + aPkg + aInland + aExpHandling;
    const aFreight = nonNeg(a.intlFreight);
    const aIns = (aFob + aFreight) * (nonNeg(a.insuranceRatePct) / 100);
    const aCif = aFob + aFreight + aIns;
    const aDuty = aCif * (nonNeg(a.mexIgiPct) / 100);
    const aDta = aCif * (nonNeg(a.mexDtaPct) / 100);
    const aIvaBase = aCif + aDuty + aDta;
    const aIva = aIvaBase * (nonNeg(a.mexIvaPct) / 100);
    const aClearance = nonNeg(a.customsClearancePort);
    const aLocalDeliv = nonNeg(a.localDeliveryMex);

    const aVarCashUnit = aCif + aDuty + aDta + aIva + aClearance + aLocalDeliv;
    const aVarEconomicUnit = vatRecoverable ? (aVarCashUnit - aIva) : aVarCashUnit;
    const aFixedAnnual = nonNeg(a.annualFixedCost);

    const components = (b.components || []).map((c) => {
      const unitCost = nonNeg(c.unitCost);
      const freight = nonNeg(c.freightPerUnit);
      const fobPlusFreight = unitCost + freight;
      const ins = fobPlusFreight * (nonNeg(b.insuranceRatePct) / 100);
      const cif = fobPlusFreight + ins;
      const igiPct = nonNeg(c.igiPct);
      const duty = cif * (igiPct / 100);
      return {
        ...c,
        unitCost,
        freight,
        ins,
        cif,
        igiPct,
        duty
      };
    });

    const bBomFob = components.reduce((s, c) => s + c.unitCost, 0);
    const bCompFreight = components.reduce((s, c) => s + c.freight, 0);
    const bCompIns = components.reduce((s, c) => s + c.ins, 0);
    const bCompCif = components.reduce((s, c) => s + c.cif, 0);
    const bCompDuty = components.reduce((s, c) => s + c.duty, 0);
    const bDta = bCompCif * (nonNeg(b.mexDtaPct) / 100);
    const bIvaBase = bCompCif + bCompDuty + bDta;
    const bIva = bIvaBase * (nonNeg(b.mexIvaPct) / 100);
    const bClearance = nonNeg(b.customsClearancePort);

    const bLabor = nonNeg(b.assemblyLaborMex);
    const bElec = nonNeg(b.electricityOpexMex);
    const bQa = nonNeg(b.qualityTestingMex);
    const bPkg = nonNeg(b.localPackagingMex);
    const bWastage = bBomFob * (nonNeg(b.wastagePct) / 100);
    const bLocalDist = nonNeg(b.localDistributionMex);
    const bAssemblyOpsTotal = bLabor + bElec + bQa + bPkg + bWastage;

    const bVarCashUnit = bCompCif + bCompDuty + bDta + bIva + bClearance + bAssemblyOpsTotal + bLocalDist;
    const bVarEconomicUnit = vatRecoverable ? (bVarCashUnit - bIva) : bVarCashUnit;

    const bFixedAnnualOverhead = nonNeg(b.annualFixedOverhead);
    const bInitialCapEx = nonNeg(b.initialCapEx);
    const bCapexYears = Math.max(1, nonNeg(b.capexAmortYears, 5));
    const bAmortAnnualCapex = bInitialCapEx / bCapexYears;
    const bCapacity = Math.max(1, Math.round(nonNeg(b.annualCapacity, 10000)));

    const demand = Math.max(1, Math.round(nonNeg(
      overrides.annualDemand !== undefined ? overrides.annualDemand : strategyParams.demand.annualDemand,
      3500
    )));

    const aVarActive = vatRecoverable ? aVarEconomicUnit : aVarCashUnit;
    const bVarActive = vatRecoverable ? bVarEconomicUnit : bVarCashUnit;

    const aTotalAnnual = aFixedAnnual + demand * aVarActive;
    const bTotalAnnualExCapex = bFixedAnnualOverhead + demand * bVarActive;
    const bTotalAnnualInclAmort = bFixedAnnualOverhead + bAmortAnnualCapex + demand * bVarActive;

    const aFixedPerUnit = aFixedAnnual / demand;
    const bFixedPerUnit = bFixedAnnualOverhead / demand;
    const bAmortCapexPerUnit = bAmortAnnualCapex / demand;

    const aAllInUnit = aTotalAnnual / demand;
    const bAllInUnitExCapex = bTotalAnnualExCapex / demand;
    const bAllInUnitInclAmort = bTotalAnnualInclAmort / demand;

    return {
      vatRecoverable,
      demand,
      modelA: {
        cellAndComponentCost: aCell,
        indiaMfgAssemblyCost: aMfg,
        indiaPackagingCost: aPkg,
        indiaInlandLogistics: aInland,
        exportHandling: aExpHandling,
        fobUnit: aFob,
        freightUnit: aFreight,
        insuranceUnit: aIns,
        cifUnit: aCif,
        dutyUnit: aDuty,
        dtaUnit: aDta,
        ivaUnit: aIva,
        clearanceUnit: aClearance,
        localDeliveryUnit: aLocalDeliv,
        variableCashUnit: aVarCashUnit,
        variableEconomicUnit: aVarEconomicUnit,
        variableActiveUnit: aVarActive,
        fixedAnnual: aFixedAnnual,
        fixedPerUnit: aFixedPerUnit,
        amortCapexPerUnit: 0,
        totalAnnual: aTotalAnnual,
        allInUnit: aAllInUnit,
        allInUnitExCapex: aAllInUnit,
        allInUnitInclAmort: aAllInUnit
      },
      modelB: {
        components,
        bomFobUnit: bBomFob,
        freightUnit: bCompFreight,
        insuranceUnit: bCompIns,
        cifUnit: bCompCif,
        dutyUnit: bCompDuty,
        dtaUnit: bDta,
        ivaUnit: bIva,
        clearanceUnit: bClearance,
        laborUnit: bLabor,
        electricityOpexUnit: bElec,
        qaUnit: bQa,
        localPackagingUnit: bPkg,
        wastageUnit: bWastage,
        assemblyOpsUnit: bAssemblyOpsTotal,
        localDistributionUnit: bLocalDist,
        variableCashUnit: bVarCashUnit,
        variableEconomicUnit: bVarEconomicUnit,
        variableActiveUnit: bVarActive,
        fixedAnnualOverhead: bFixedAnnualOverhead,
        fixedPerUnit: bFixedPerUnit,
        initialCapEx: bInitialCapEx,
        capexAmortYears: bCapexYears,
        amortAnnualCapex: bAmortAnnualCapex,
        amortCapexPerUnit: bAmortCapexPerUnit,
        annualCapacity: bCapacity,
        exceedsCapacity: demand > bCapacity,
        rulesOfOriginVerified: Boolean(b.rulesOfOriginVerified),
        totalAnnualExCapex: bTotalAnnualExCapex,
        totalAnnualInclAmort: bTotalAnnualInclAmort,
        allInUnitExCapex: bAllInUnitExCapex,
        allInUnitInclAmort: bAllInUnitInclAmort
      }
    };
  }

  /**
   * MODULE 6 — Break-Even & Financial Feasibility Simulator
   */
  function computeBreakEvenAnalysis(strategyParams, overrides = {}) {
    const sim = computeSupplyChainComparison(strategyParams, overrides);
    const demand = sim.demand;
    const capacity = sim.modelB.annualCapacity;

    const varSavingPerUnit = sim.modelA.variableActiveUnit - sim.modelB.variableActiveUnit;
    const additionalFixedOpex = sim.modelB.fixedAnnualOverhead - sim.modelA.fixedAnnual;
    const additionalFixedInclAmort = (sim.modelB.fixedAnnualOverhead + sim.modelB.amortAnnualCapex) - sim.modelA.fixedAnnual;

    let operatingBreakEvenVolume = null;
    let operatingBreakEvenStatus = "meaningful";
    let operatingBreakEvenReason = "";

    if (varSavingPerUnit <= 0) {
      operatingBreakEvenStatus = "not_viable_variable";
      operatingBreakEvenReason = "Not mathematically meaningful: Model B variable unit cost equals or exceeds Model A.";
    } else if (additionalFixedOpex <= 0) {
      operatingBreakEvenVolume = 0;
      operatingBreakEvenStatus = "immediate";
      operatingBreakEvenReason = "Model B has lower variable cost and no higher fixed overhead (favorable from unit 1).";
    } else {
      operatingBreakEvenVolume = Math.ceil(additionalFixedOpex / varSavingPerUnit);
      if (operatingBreakEvenVolume > capacity) {
        operatingBreakEvenStatus = "exceeds_capacity";
        operatingBreakEvenReason = `Break-even (${operatingBreakEvenVolume.toLocaleString()} units/yr) exceeds stated plant capacity (${capacity.toLocaleString()} units/yr).`;
      }
    }

    let amortizedBreakEvenVolume = null;
    if (varSavingPerUnit > 0 && additionalFixedInclAmort > 0) {
      amortizedBreakEvenVolume = Math.ceil(additionalFixedInclAmort / varSavingPerUnit);
    } else if (varSavingPerUnit > 0 && additionalFixedInclAmort <= 0) {
      amortizedBreakEvenVolume = 0;
    }

    const annualSavingsOpex = sim.modelA.totalAnnual - sim.modelB.totalAnnualExCapex;
    const annualSavingsInclAmort = sim.modelA.totalAnnual - sim.modelB.totalAnnualInclAmort;
    const unitDiffExCapex = sim.modelA.allInUnit - sim.modelB.allInUnitExCapex;

    let paybackYears = null;
    let paybackStatus = "Data not available";
    if (sim.modelB.initialCapEx === 0) {
      paybackYears = 0;
      paybackStatus = "No CapEx entered";
    } else if (annualSavingsOpex > 0) {
      paybackYears = sim.modelB.initialCapEx / annualSavingsOpex;
      paybackStatus = `${paybackYears.toFixed(1)} years`;
    } else {
      paybackStatus = "No payback at selected demand (negative annual savings)";
    }

    const maxCurveVol = Math.max(capacity, demand, operatingBreakEvenVolume || 0, 6000);
    const stepCount = 10;
    const stepSize = Math.ceil((maxCurveVol * 1.1) / stepCount / 100) * 100;
    const curvePoints = [];
    for (let i = 0; i <= stepCount; i++) {
      const v = i * stepSize;
      curvePoints.push({
        volume: v,
        modelACost: sim.modelA.fixedAnnual + v * sim.modelA.variableActiveUnit,
        modelBOpexCost: sim.modelB.fixedAnnualOverhead + v * sim.modelB.variableActiveUnit,
        modelBAmortCost: sim.modelB.fixedAnnualOverhead + sim.modelB.amortAnnualCapex + v * sim.modelB.variableActiveUnit
      });
    }

    const baseFreightA = nonNeg(strategyParams.modelA.intlFreight);
    const baseIgiA = nonNeg(strategyParams.modelA.mexIgiPct);
    const encComp = (strategyParams.modelB.components || []).find((c) => c.id === "comp-enclosure") || (strategyParams.modelB.components || [])[2];
    const cellComp = (strategyParams.modelB.components || []).find((c) => c.id === "comp-cells") || (strategyParams.modelB.components || [])[0];
    const baseEncIgi = encComp ? nonNeg(encComp.igiPct) : 0;
    const baseCellIgi = cellComp ? nonNeg(cellComp.igiPct) : 0;
    const baseLaborB = nonNeg(strategyParams.modelB.assemblyLaborMex);

    const lowFreightA = Number((baseFreightA * 0.7).toFixed(2));
    const highFreightA = Number((baseFreightA * 1.5).toFixed(2));
    const lowIgiA = 0;
    const highIgiA = baseIgiA + 15;
    const lowEncIgi = 0;
    const highEncIgi = baseEncIgi > 35 ? baseEncIgi + 15 : 35;
    const lowCellIgi = 0;
    const highCellIgi = baseCellIgi + 20;
    const lowLaborB = Number((baseLaborB * 0.75).toFixed(2));
    const highLaborB = Number((baseLaborB * 1.35).toFixed(2));
    const lowDemand = Math.max(100, Math.min(strategyParams.demand.presets.low, Math.round(demand * 0.5)));
    const highDemand = Math.max(strategyParams.demand.presets.high, Math.round(demand * 1.5));

    const updateCompDuty = (targetComp, newDutyPct) => ({
      ...strategyParams.modelB,
      components: (strategyParams.modelB.components || []).map((c) =>
        (targetComp && c.id === targetComp.id) ? { ...c, igiPct: newDutyPct } : c
      )
    });

    const sensitivityRows = [
      {
        lever: "Model A Int'l Freight",
        changedVariable: "modelA.intlFreight ($/unit)",
        lowLabel: `-30% ($${lowFreightA})`,
        baseLabel: `$${baseFreightA}/u`,
        highLabel: `+50% ($${highFreightA})`,
        lowSim: computeSupplyChainComparison(strategyParams, { modelA: { intlFreight: lowFreightA } }),
        highSim: computeSupplyChainComparison(strategyParams, { modelA: { intlFreight: highFreightA } })
      },
      {
        lever: "Model A Mexican IGI Duty",
        changedVariable: "modelA.mexIgiPct (%)",
        lowLabel: `${lowIgiA}% IGI`,
        baseLabel: `${baseIgiA}% IGI`,
        highLabel: `${highIgiA}% IGI`,
        lowSim: computeSupplyChainComparison(strategyParams, { modelA: { mexIgiPct: lowIgiA } }),
        highSim: computeSupplyChainComparison(strategyParams, { modelA: { mexIgiPct: highIgiA } })
      },
      {
        lever: "Model B Enclosure Duty (8538 vs 7326)",
        changedVariable: "comp-enclosure.igiPct (%)",
        lowLabel: `${lowEncIgi}% (8538.10)`,
        baseLabel: `${baseEncIgi}%`,
        highLabel: baseEncIgi > 35 ? `${highEncIgi}% (Stress)` : `${highEncIgi}% (7326.90)`,
        lowSim: computeSupplyChainComparison(strategyParams, { modelB: updateCompDuty(encComp, lowEncIgi) }),
        highSim: computeSupplyChainComparison(strategyParams, { modelB: updateCompDuty(encComp, highEncIgi) })
      },
      {
        lever: "Model B Chinese Cell Duty",
        changedVariable: "comp-cells.igiPct (%)",
        lowLabel: `${lowCellIgi}% IGI`,
        baseLabel: `${baseCellIgi}% IGI`,
        highLabel: `${highCellIgi}% IGI`,
        lowSim: computeSupplyChainComparison(strategyParams, { modelB: updateCompDuty(cellComp, lowCellIgi) }),
        highSim: computeSupplyChainComparison(strategyParams, { modelB: updateCompDuty(cellComp, highCellIgi) })
      },
      {
        lever: "Model B Mex Assembly Labor",
        changedVariable: "modelB.assemblyLaborMex ($/u)",
        lowLabel: `-25% ($${lowLaborB})`,
        baseLabel: `$${baseLaborB}/u`,
        highLabel: `+35% ($${highLaborB})`,
        lowSim: computeSupplyChainComparison(strategyParams, { modelB: { assemblyLaborMex: lowLaborB } }),
        highSim: computeSupplyChainComparison(strategyParams, { modelB: { assemblyLaborMex: highLaborB } })
      },
      {
        lever: "Annual Demand Volume",
        changedVariable: "demand.annualDemand (units/yr)",
        lowLabel: `${lowDemand.toLocaleString()}/yr`,
        baseLabel: `${demand.toLocaleString()}/yr`,
        highLabel: `${highDemand.toLocaleString()}/yr`,
        lowSim: computeSupplyChainComparison(strategyParams, { annualDemand: lowDemand }),
        highSim: computeSupplyChainComparison(strategyParams, { annualDemand: highDemand })
      }
    ].map((item) => {
      const baseNet = sim.modelA.totalAnnual - sim.modelB.totalAnnualExCapex;
      const lowNet = item.lowSim.modelA.totalAnnual - item.lowSim.modelB.totalAnnualExCapex;
      const highNet = item.highSim.modelA.totalAnnual - item.highSim.modelB.totalAnnualExCapex;
      const winner = (n) => n > 0 ? "Model B" : "Model A";
      return {
        lever: item.lever,
        changedVariable: item.changedVariable,
        lowLabel: item.lowLabel,
        baseLabel: item.baseLabel,
        highLabel: item.highLabel,
        lowAnnualSavings: lowNet,
        highAnnualSavings: highNet,
        baseAnnualSavings: baseNet,
        lowWinner: winner(lowNet),
        baseWinner: winner(baseNet),
        highWinner: winner(highNet)
      };
    });

    return {
      sim,
      demand,
      capacity,
      varSavingPerUnit,
      additionalFixedOpex,
      additionalFixedInclAmort,
      operatingBreakEvenVolume,
      operatingBreakEvenStatus,
      operatingBreakEvenReason,
      amortizedBreakEvenVolume,
      annualSavingsOpex,
      annualSavingsInclAmort,
      unitDiffExCapex,
      paybackYears,
      paybackStatus,
      recommendedModelAtDemand: annualSavingsOpex > 0 ? "Model B (Mexico Assembly)" : "Model A (India Export)",
      curvePoints,
      sensitivityRows
    };
  }

  /**
   * MODULE 7 — Weighted Customer Prioritisation Engine
   */
  function computeTowerCoRankings(towercos, criteria, scoresMap) {
    const rawWeightSum = criteria.reduce((sum, c) => sum + nonNeg(c.weight), 0);
    const normalizedCriteria = criteria.map((c) => ({
      ...c,
      weight: nonNeg(c.weight),
      normWeight: rawWeightSum > 0 ? nonNeg(c.weight) / rawWeightSum : 1 / Math.max(1, criteria.length)
    }));

    const ranked = towercos.map((tc) => {
      const sc = scoresMap[tc.id] || {};
      let weightedSum = 0;
      const criterionDetails = normalizedCriteria.map((c) => {
        const rawScore = sc[c.id] !== undefined ? Math.min(5, Math.max(1, safeNum(sc[c.id], 2.5))) : 2.5;
        const points = (rawScore / 5) * (c.normWeight * 100);
        weightedSum += points;
        return {
          criterionId: c.id,
          name: c.name,
          rawScore,
          normWeightPct: c.normWeight * 100,
          weightedPoints: points
        };
      });

      const missingFields = [];
      if (tc.towersMexico === null || tc.towersMexico === undefined || tc.towersMexico === "") {
        missingFields.push("Mexico tower count undisclosed");
      }
      if (!tc.asAtDate) missingFields.push("Reporting date");
      if (!tc.sourceUrl) missingFields.push("Source URL");

      return {
        ...tc,
        criterionDetails,
        totalScore: weightedSum,
        rationale: sc.rationale || "User-defined or baseline evaluation.",
        missingFields
      };
    }).sort((a, b) => b.totalScore - a.totalScore);

    return {
      rawWeightSum,
      normalizedCriteria,
      ranked
    };
  }

  /**
   * Dynamic Task 3 Recommendation Text Generator
   */
  function buildTask3Recommendation(rankingResult, breakEvenResult) {
    const ranked = rankingResult.ranked || [];
    if (ranked.length === 0) {
      return {
        topCompany: "Data not available",
        whichCompany: "No TowerCo records available in database. Add verified TowerCo entries in Module 2 to generate a recommendation.",
        whySelected: "Data not available.",
        whatCouldChange: "Data not available."
      };
    }

    const top = ranked[0];
    const second = ranked[1] || null;
    const towerLabel = (top.towersMexico !== null && top.towersMexico !== undefined && top.towersMexico !== "")
      ? `${Number(top.towersMexico).toLocaleString()} (${top.countUnit || "reported count"})`
      : "Mexico tower count not publicly verified";

    const beText = breakEvenResult.operatingBreakEvenVolume !== null
      ? `At current hypothetical assumptions, local assembly breaks even at ${breakEvenResult.operatingBreakEvenVolume.toLocaleString()} batteries/yr — reinforcing an export-first pilot (Model A) at 0% base IGI (HS 8507.60.01) while scaling account volume.`
      : `At current hypothetical assumptions (${breakEvenResult.operatingBreakEvenReason}), Model A (direct export from India under 0% IGI HS 8507.60.01) is favored over local assembly.`;

    const whichCompany = `${top.company} (Weighted Score: ${top.totalScore.toFixed(1)}/100 · ${towerLabel} · Confidence ${top.confidence}).`;

    const whySelected = [
      `Exicom should approach ${top.company} first because it offers the strongest balance of verifiable Mexican commercial tower scale, procurement accessibility, and critical-power equipment relevance rather than chasing raw 'site' counts or state utility footprints alone.`,
      `Ownership & decision dynamics: ${top.ownership}. ${top.rationale}`,
      second
        ? `Why not larger incumbents or other peers first? While larger MNO-linked or global REIT portfolios (such as Telesites / Opsimex with 24,660 revenue-generating sites or American Tower with 8,949 communications sites) report larger site footprints, captive América Móvil vendor relationships and centralized multi-year REIT OEM agreements create much higher barriers for a new LATAM entrant. Meanwhile, CFE TEIT's 5,229 rural LTE towers are state utility assets subject to public licitación rules, and Neutral Networks is primarily a fiber operator (~300 secondary BTS sites). ${second.company} (Score: ${second.totalScore.toFixed(1)}/100) serves as the strongest secondary commercial target.`
        : "",
      `Supply-chain alignment: ${beText}`
    ].filter(Boolean).join("\n\n");

    const whatCouldChange = [
      `1. Incumbent Vendor Lock-In at ${top.company}: Discovery showing multi-year exclusive global/regional Li-ion and rectifier supply contracts (e.g., Huawei, ZTE, Vertiv, or Delta) with no near-term RFP window would shift priority toward ${second ? second.company : "the runner-up"}.`,
      `2. Immediate Fleet Standardization Tenders Elsewhere: If MXT Holdings launches a unified power-upgrade RFQ across its acquired Centennial (~800) and Telefónica (~200) legacy sites, or if Telesites opens an unbundled battery retrofit tender, Exicom should pivot immediately.`,
      `3. Verified Tower-Only Scale & Outage Data on Undisclosed Pure TowerCos: Obtaining confidential Mexico tower-only counts for Phoenix Tower International (PTI) or SBA Communications—especially if skewed toward weak-grid rural towers requiring deep-cycle lithium storage—could elevate them above current rankings.`,
      `4. 2026 Tariff & NOM Regulatory Outcomes: Any 10-digit NICO customs classification ruling under Mexico's April 23, 2026 / Dec 29, 2025 DOF decrees affecting India-origin batteries or rectifiers, or prolonged DGN NOM-024 industrial non-subjection clearance timelines.`
    ].join("\n\n");

    return {
      topCompany: top.company,
      topScore: top.totalScore,
      whichCompany,
      whySelected,
      whatCouldChange
    };
  }

  /**
   * RFC-4180 Compliant CSV Export & Import Helpers
   */
  function toCsv(headers, rows) {
    const escapeCell = (v) => {
      const s = v === null || v === undefined ? "" : String(v);
      if (/[",\r\n]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const lines = [headers.map(escapeCell).join(",")];
    for (const r of rows) {
      lines.push(r.map(escapeCell).join(","));
    }
    return lines.join("\r\n");
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;
    const clean = String(text || "").replace(/^\uFEFF/, "");

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(cell);
          cell = "";
        } else if (ch === "\r" && next === "\n") {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = "";
          i++;
        } else if (ch === "\n" || ch === "\r") {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = "";
        } else {
          cell += ch;
        }
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter((r) => r.some((c) => c.trim() !== ""));
  }

  return {
    convertFromUsd,
    formatMoney,
    formatShortMoney,
    computeTowerCoMetrics,
    computeLandedCost,
    computeSupplyChainComparison,
    computeBreakEvenAnalysis,
    computeTowerCoRankings,
    buildTask3Recommendation,
    toCsv,
    parseCsv
  };
})();
