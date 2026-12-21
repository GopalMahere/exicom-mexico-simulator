/**
 * EXICOM | MEXICO MARKET ENTRY SIMULATOR
 * Verified Market & Tariff Datasets + Clearly Labeled Hypothetical Financial Scenarios
 *
 * DATA INTEGRITY POLICY:
 * - Company names, ownership, tower/site counts, metric definitions, dates, and URLs are
 *   sourced strictly from public filings, company websites, SNICE/DOF publications, and
 *   verified industry sources.
 * - Missing or non-disclosed country counts remain null (blank), never estimated.
 * - Counts reported as broad "sites" (incl. rooftops/DAS), "towers", and "state utility
 *   towers" are tagged separately and NEVER blended into one false comparable total.
 * - All Exicom BOM, freight, CapEx, overhead, and demand assumptions are explicitly
 *   flagged as HYPOTHETICAL illustrative scenarios.
 */

window.EXICOM_DATA = (function () {
  const CONFIDENCE_DEFINITIONS = {
    A: "Published by the company or a regulator (SEC 10-K, BMV filing, CFE report, official company site)",
    B: "Reported by a credible third party (BNamericas, TowerXchange / Capacity, IDB Invest, Ardian/MIP releases)",
    C: "Own estimate, clearly flagged (not pre-populated by default; user-entered estimates only)"
  };

  const DEFAULT_TOWERCOS = [
    {
      id: "tc-opsimex",
      company: "Operadora de Sites Mexicanos, S.A.B. de C.V. (Telesites / Opsimex)",
      assetType: "Pure-Play Commercial TowerCo",
      ownership: "Publicly listed (BMV: SITES) spun off from América Móvil (2015); Slim family / Controladora ecosystem (~65% in Fibra Sites / FSITES trust, 72.5% Opsimex-held)",
      towersMexico: 24660,
      countUnit: "Revenue-generating sites (towers, support structures & rooftops)",
      comparabilityTier: "commercial-sites",
      overlapRisk: "MNO spin-off (Telcel/América Móvil ecosystem)",
      asAtDate: "2025-12-31",
      otherCountries: "Costa Rica (310 sites). Note: Sitios Latinoamérica was spun off separately in 2022 for LatAm ex-Mexico & Colombia.",
      sourceUrl: "https://www.telesites.com.mx",
      confidence: "A",
      notes: "FY 2025 disclosure reports 24,660 revenue-generating sites in Mexico (30,583 leases). Note: reported as 'sites' (towers + support structures), not purely greenfield macro towers. Q3 2026 consolidated reached 25,215 incl. Costa Rica (~8,470 Opsimex + ~16,435 FSITES = 24,905 Mexico)."
    },
    {
      id: "tc-atc",
      company: "American Tower Corporation (ATC Mexico)",
      assetType: "Pure-Play Commercial TowerCo",
      ownership: "Subsidiary of American Tower Corporation (NYSE: AMT), publicly traded U.S. REIT",
      towersMexico: 8949,
      countUnit: "Communications sites (owned/leased towers, DAS & managed rooftops)",
      comparabilityTier: "commercial-sites",
      overlapRisk: "None (verify managed vs owned split in 10-K)",
      asAtDate: "2025-12-31",
      otherCountries: "USA, Brazil, Chile, Colombia, Costa Rica, Peru, Europe, Africa (20+ global markets)",
      sourceUrl: "https://www.americantower.com/investor-relations/overview.html",
      confidence: "A",
      notes: "FY 2025 SEC Form 10-K reports 8,949 'communications sites' in Mexico (down from 9,698 as of 2024-12-31). Per 10-K definitions, 'communications sites' encompasses towers, DAS networks, and rooftop/third-party managed sites."
    },
    {
      id: "tc-mtp",
      company: "Mexico Telecom Partners / Mexico Tower Partners (MTP)",
      assetType: "Pure-Play Commercial TowerCo",
      ownership: "Joint venture backed by DigitalBridge and Macquarie Asset Management (Macquarie Mexican Infrastructure Fund)",
      towersMexico: 3750,
      countUnit: "Stated tower floor ('more than 3,750 towers' + undisclosed DAS/edge)",
      comparabilityTier: "commercial-towers",
      overlapRisk: "None (independent commercial neutral host)",
      asAtDate: "Undated (2025–2026 site profile)",
      otherCountries: "None (Mexico-focused: macro towers, rooftops, DAS, small cells & edge data centers)",
      sourceUrl: "https://mtpsites.com",
      confidence: "A",
      notes: "Company publishes 'more than 3,750 towers' in Mexico on mtpsites.com (3,750 entered as stated floor; exact reporting cutoff date not published). Completely separate from MXT Holdings. Serves Telcel, AT&T, Movistar & Altán without legacy MNO parent lock-in."
    },
    {
      id: "tc-mxt",
      company: "MXT Holdings (MX Towers / MX Infra)",
      assetType: "Diversified Tower + Fiber / DAS",
      ownership: "50/50 co-control by Ardian and Mexico Infrastructure Partners (MIP)",
      towersMexico: 1440,
      countUnit: "Reported tower portfolio (~1,440–1,450+ macro/rooftop towers)",
      comparabilityTier: "commercial-towers",
      overlapRisk: "None (absorbed Centennial & Telefónica sites)",
      asAtDate: "2024–2026 (post-Centennial M&A)",
      otherCountries: "None (Mexico-focused: towers, indoor DAS, metro & long-haul fiber)",
      sourceUrl: "https://mxtholdings.com",
      confidence: "A",
      notes: "Owns/operates ~1,440–1,450+ telecom towers (1,440 conservative floor) alongside indoor DAS and thousands of km of fiber after acquiring Centennial Towers Mexico (~800 sites) and ~200 Telefónica sites. Multi-legacy fleet integration creates power/battery retrofit demand."
    },
    {
      id: "tc-cfe",
      company: "CFE Telecomunicaciones e Internet para Todos (CFE TEIT)",
      assetType: "State Utility Telecom Network",
      ownership: "State-owned productive subsidiary / commercial division of Comisión Federal de Electricidad (CFE), Government of Mexico",
      towersMexico: 5229,
      countUnit: "State utility 4G LTE telecom towers installed (non-commercial mandate)",
      comparabilityTier: "state-utility",
      overlapRisk: "State utility footprint; potential partner overlap with ISS/IIMT",
      asAtDate: "2025-12-31",
      otherCountries: "None (Mexico only)",
      sourceUrl: "https://www.cfe.mx",
      confidence: "A",
      notes: "Year-end 2025 CFE institutional reports cite 5,229 telecom towers installed (>5,100 active) leveraging CFE rights-of-way and electrical grid infrastructure for rural LTE / Red Compartida. EXCLUDED from commercial TowerCo comparable totals due to state non-commercial status and CFE partner overlap."
    },
    {
      id: "tc-sba",
      company: "SBA Communications (SBA Torres México)",
      assetType: "Pure-Play Commercial TowerCo",
      ownership: "Subsidiary of SBA Communications Corporation (NASDAQ: SBAC), U.S. REIT",
      towersMexico: null,
      countUnit: "Not disclosed separately",
      comparabilityTier: "undisclosed",
      overlapRisk: "None",
      asAtDate: "",
      otherCountries: "USA, Canada, Brazil, Guatemala & Central America, South America, Africa",
      sourceUrl: "https://www.sbasite.com",
      confidence: "A",
      notes: "Confirmed pure-play tower owner/operator in Mexico via SEC Form 10-K, but SBA aggregates Mexico within International operations (>24,000 non-US sites) without disclosing a standalone Mexico count. Left blank per assignment rules."
    },
    {
      id: "tc-pti",
      company: "Phoenix Tower International (PTI Mexico)",
      assetType: "Pure-Play Commercial TowerCo",
      ownership: "Backed by Blackstone (Blackstone Infrastructure Partners / Tactical Opportunities) & institutional investors",
      towersMexico: null,
      countUnit: "Not disclosed separately",
      comparabilityTier: "undisclosed",
      overlapRisk: "None",
      asAtDate: "",
      otherCountries: "USA, France, Italy, Spain, Germany, Colombia, Peru, Chile, Brazil, Dominican Republic, Central America (>12,000 LatAm/Caribbean sites)",
      sourceUrl: "https://www.phoenixintnl.com",
      confidence: "A",
      notes: "Confirmed pure-play tower owner/operator with Mexico City (Polanco) office and acquired/BTS wireless towers (incl. Uniti LatAm assets), but keeps individual country tower counts proprietary. Left blank per assignment rules."
    },
    {
      id: "tc-qmc",
      company: "QMC Telecom International (QMC Mexico)",
      assetType: "Diversified Tower + Fiber / DAS",
      ownership: "Backed by Accel Partners, Housatonic Partners, Quadrant Capital Advisors & TTCER Partners (with IDB Invest / Proparco debt facilities)",
      towersMexico: null,
      countUnit: "Not disclosed separately",
      comparabilityTier: "undisclosed",
      overlapRisk: "None",
      asAtDate: "",
      otherCountries: "Brazil, Colombia, Peru, Chile, Puerto Rico (USA)",
      sourceUrl: "https://www.qmctelecom.com",
      confidence: "B",
      notes: "Owns/operates macro towers, rooftops, indoor DAS & Street-Level Solutions (SLS) in Mexico (QMC Mexico / Conex). Verified wireless site operator (not mere ISP), though standalone Mexico tower count is unpublished."
    },
    {
      id: "tc-torrecom",
      company: "Torrecom",
      assetType: "Pure-Play Commercial TowerCo",
      ownership: "Independent private regional tower company (multi-market LatAm operator; IDB Invest debt-financed expansion)",
      towersMexico: null,
      countUnit: "Not disclosed separately (regional >2,550 towers)",
      comparabilityTier: "undisclosed",
      overlapRisk: "None",
      asAtDate: "",
      otherCountries: "Colombia, Chile, Central America & broader Latin America (>2,550 regional towers)",
      sourceUrl: "https://www.torrecom.com",
      confidence: "B",
      notes: "Pure-play BTS & acquisition towerco active across LatAm including Mexico (IDB Invest facility funds 2026–2028 tower rollouts in Mexico & region). Mexico-only count not broken out publicly."
    },
    {
      id: "tc-towerone",
      company: "Tower One Wireless (Mexico Operations)",
      assetType: "Pure-Play Commercial TowerCo",
      ownership: "Publicly listed small-cap BTS tower operator (CSE: TO / OTC Markets)",
      towersMexico: null,
      countUnit: "Not disclosed separately (~500–650 regional sites)",
      comparabilityTier: "undisclosed",
      overlapRisk: "None",
      asAtDate: "",
      otherCountries: "Colombia, Ecuador (historically Argentina)",
      sourceUrl: "https://www.toweronewireless.com",
      confidence: "B",
      notes: "Pure-play small independent BTS tower owner serving Altán Redes and national MNOs in Mexico (historically ~20% of ~500–650 regional sites). Exact current audited Mexico-only tower count not separately stated."
    },
    {
      id: "tc-neutral",
      company: "Neutral Networks (Neutral Towers)",
      assetType: "Diversified Tower + Fiber / DAS",
      ownership: "Privately held Mexican wholesale infrastructure operator controlled by Even Group",
      towersMexico: null,
      countUnit: "Not audited separately (trade press cites ~300 BTS sites)",
      comparabilityTier: "undisclosed",
      overlapRisk: "Fiber-first operator; secondary BTS tower unit (~300 sites)",
      asAtDate: "",
      otherCountries: "None (Mexico metro/long-haul fiber incl. Laredo, TX cross-border corridor)",
      sourceUrl: "https://www.neutralnetworks.mx/",
      confidence: "B",
      notes: "BUSINESS-MODEL CAVEAT: Primarily an underground dark/metro fiber provider (NEXT network Laredo–Querétaro), NOT a pure towerco—however, it operates a dedicated 'Neutral Towers' BTS cellular leasing division (~300 sites cited by BNamericas). Left blank pending audited company disclosure."
    },
    {
      id: "tc-iss",
      company: "Intelli Site Solutions S.A.P.I. de C.V. (ISS)",
      assetType: "Tower Developer / CFE Partner",
      ownership: "100% Mexican privately owned neutral-host infrastructure developer",
      towersMexico: null,
      countUnit: "Not disclosed (proprietary owned + CFE leased sites)",
      comparabilityTier: "undisclosed",
      overlapRisk: "Holds CFE/CFE TEIT contracts (e.g., CFETEIT-AD-0031-2021) — overlap risk",
      asAtDate: "",
      otherCountries: "None (Mexico only)",
      sourceUrl: "https://www.intellisite.com.mx",
      confidence: "B",
      notes: "Develops/operates owned rooftops, greenfield towers & indoor DAS AND holds CFE/CFE TEIT master lease agreements to commercialize CFE utility structures for MNOs (Telcel, AT&T, Movistar, Altán). Verify owned vs CFE-managed split before sizing."
    },
    {
      id: "tc-iimt",
      company: "IIMT (Inversiones e Infraestructura Mexicana en Telecomunicaciones)",
      assetType: "Tower Developer / CFE Partner",
      ownership: "Private Mexican telecom infrastructure developer (strategic alliance with CFE)",
      towersMexico: null,
      countUnit: "Not disclosed (CFE infrastructure partnership)",
      comparabilityTier: "undisclosed",
      overlapRisk: "Leverages CFE infrastructure — potential CFE overlap",
      asAtDate: "",
      otherCountries: "None (Mexico only)",
      sourceUrl: "https://www.iimtmexico.com",
      confidence: "B",
      notes: "Develops, administers & commercializes wireless sites (BTS & colocation) with a strategic alliance to deploy telecom sites on CFE physical infrastructure. Exact count of owned standalone towers vs CFE-hosted structures is not publicly disclosed."
    }
  ];

  const DEFAULT_TARIFFS = [
    {
      id: "tar-850760-in",
      category: "Finished Li-ion Battery Pack",
      hsCode: "8507.60",
      nationalCode: "8507.60.01 00",
      descEs: "Acumuladores eléctricos, incluidos sus separadores, aunque sean cuadrados o rectangulares — De iones de litio.",
      descEn: "Electric accumulators, including separators therefor, whether or not rectangular — Lithium-ion (finished telecom battery packs).",
      igiPct: 0,
      ivaPct: 16,
      nomFlags: "Anexo 2.4.1 lists NOM-024-SCFI-2013 (and related electrical safety NOM-001/003 when domestic) with acotación: 'Únicamente: De uso doméstico'. Informal 'cartas de excepción' were eliminated—industrial 48V telecom packs require formal DGN non-subjection criteria + engineering ficha técnica + UN3480/UN38.3 Hazmat docs (+ IFT if wireless telemetry included).",
      otherFees: "DTA 0.8% (8 al millar on Customs Value, Art. 49 LFD) + Prevalidación (~$25–$40 USD) + Broker + UN3480 Class 9 DG handling",
      originCountry: "India (MFN — No FTA)",
      sourceUrl: "https://www.snice.gob.mx",
      effectiveDate: "2022-12-12 (Check vs Apr 23, 2026 DOF 185-line & Dec 29, 2025 decrees)",
      decree2026Status: "Base TIGIE lists Ex. (0%). Dec 29, 2025 decree (1,463 lines) excluded 8507.60.01; verify exact 10-digit NICO against Apr 23, 2026 DOF 185-line annex & PROSEC Art. 5 in SNICE before dispatch.",
      verificationBadge: "Base IGI Verified (0%) · NOM-024 Industrial Exclusion Unverified",
      isVerifiedLegal: false,
      isSelectedPrimary: true,
      notes: "PRIMARY CODE FOR TASK 2. TIGIE 2022 consolidated lithium-ion accumulators under 8507.60.01 00 (8507.60.99 does not exist in current LIGIE). While Ex. (0%) applies in base TIGIE, NOM regulatory flags ('Únicamente: De uso doméstico') require documented proof of industrial telecom end-use to avoid customs holds. India has no active FTA with Mexico (PTA ToR signed, not yet in force)."
    },
    {
      id: "tar-850760-cn-cells",
      category: "Lithium-ion Cells",
      hsCode: "8507.60",
      nationalCode: "8507.60.01 00",
      descEs: "Acumuladores eléctricos — De iones de litio (celdas individuales o módulos para ensamble).",
      descEn: "Lithium-ion accumulators — Standalone LFP/NMC cells and unboxed battery modules imported for local pack assembly.",
      igiPct: 0,
      ivaPct: 16,
      nomFlags: "Anexo 2.4.1 NOM-024-SCFI-2013 ('Únicamente: De uso doméstico') — B2B industrial cells for assembly require documented industrial manufacturing use / ficha técnica + UN3480 Hazmat compliance.",
      otherFees: "DTA 0.8% (Art. 49 LFD) + Prevalidación + UN3480 Hazmat clearance",
      originCountry: "China (MFN — No FTA)",
      sourceUrl: "https://www.dof.gob.mx",
      effectiveDate: "2026-04-24 (Checked vs Dec 2025 & Apr 23, 2026 DOF decrees)",
      decree2026Status: "Base TIGIE lists Ex. (0%). Confirm Apr 23, 2026 PROSEC Art. 5 electrical/electronic eligibility and latest SNICE NICO table with agente aduanal.",
      verificationBadge: "Base IGI Verified (0%) · 2026 NICO & NOM Exclusion Unverified",
      isVerifiedLegal: false,
      isSelectedPrimary: false,
      notes: "Mexico has no FTA with China. Base TIGIE tariff for 8507.60.01 00 is Ex. (0%), meaning bare Chinese cells and finished Indian packs currently share 0% baseline IGI unless amended at NICO/PROSEC level."
    },
    {
      id: "tar-850790-parts",
      category: "Battery Parts & Components",
      hsCode: "8507.90",
      nationalCode: "8507.90.01 00",
      descEs: "Partes de acumuladores eléctricos (incluidos sus separadores).",
      descEn: "Parts of electric accumulators (separators, cell holders, internal accumulator sub-parts).",
      igiPct: 0,
      ivaPct: 16,
      nomFlags: "Review Anexo 2.4.1 per specific sub-part; electrical/industrial documentation required.",
      otherFees: "DTA 0.8% (Art. 49 LFD) + Customs brokerage",
      originCountry: "China / India (MFN — No FTA)",
      sourceUrl: "https://www.snice.gob.mx",
      effectiveDate: "2026-04-24 (Verify Apr 23, 2026 DOF 185-line & PROSEC Art. 5)",
      decree2026Status: "Verify against Apr 23, 2026 DOF 185-fraction reform (electrical/electronic parts & PROSEC Art. 5).",
      verificationBadge: "UNVERIFIED SKU Eligibility — Broker Ruling Required",
      isVerifiedLegal: false,
      isSelectedPrimary: false,
      notes: "Applies only to dedicated accumulator parts (separators, cell frames). Active BMS electronics and steel cabinets do NOT qualify automatically under 8507.90."
    },
    {
      id: "tar-853710-bms",
      category: "Battery Parts & Components",
      hsCode: "8537.10",
      nationalCode: "8537.10.99",
      descEs: "Cuadros, paneles, consolas, armarios y demás soportes equipados con aparatos eléctricos para control o distribución de electricidad (≤ 1,000 V) — Los demás.",
      descEn: "Control boards, panels & electronic distribution/protection assemblies (≤ 1,000 V) — Candidate classification for standalone BMS.",
      igiPct: 0,
      ivaPct: 16,
      nomFlags: "Verify NOM-001-SCFI-2018 / NOM-003-SCFI-2014 electrical safety compliance & industrial control panel exclusion.",
      otherFees: "DTA 0.8% + Broker technical classification opinion",
      originCountry: "China (MFN — No FTA)",
      sourceUrl: "https://www.snice.gob.mx",
      effectiveDate: "2026-04-24 (Verify 10-digit NICO vs Dec 2025 & Apr 2026 DOF)",
      decree2026Status: "HIGH SENSITIVITY: Dec 29, 2025 & Apr 23, 2026 DOF decrees adjusted electrical/electronic fractions (5%–35%) and PROSEC Art. 5. Confirm exact 10-digit NICO before assuming 0%.",
      verificationBadge: "UNVERIFIED 10-Digit NICO & 2026 Decree Exposure (0%–25%)",
      isVerifiedLegal: false,
      isSelectedPrimary: false,
      notes: "Standalone BMS boards imported for Mexico assembly may classify under 8537.10.99, 8504, or 8542 depending on PCB architecture. Stress-test 15%–25% duty risk in Module 5."
    },
    {
      id: "tar-732690-enclosure",
      category: "Battery Parts & Components",
      hsCode: "7326.90",
      nationalCode: "7326.90.99",
      descEs: "Las demás manufacturas de hierro o acero — Los demás.",
      descEn: "Other articles of iron or steel — Sheet-metal rack enclosures/chassis if classified by material rather than Chapter 85.",
      igiPct: 35,
      ivaPct: 16,
      nomFlags: "Steel sector automatic import notice / origin & mill certificate controls; verify Apr 23, 2026 PROSEC steel exemptions if registered manufacturer.",
      otherFees: "DTA 0.8% + Steel import compliance & potential antidumping scrutiny",
      originCountry: "China / India (MFN — No FTA)",
      sourceUrl: "https://www.dof.gob.mx",
      effectiveDate: "2026-04-24 (Extended/confirmed under Apr 23, 2026 DOF decree)",
      decree2026Status: "Apr 23, 2026 DOF decree made permanent/extended 5%–35% MFN steel tariffs from 2024 decrees (with narrow PROSEC Art. 5 exceptions for qualifying electrical/auto manufacturers).",
      verificationBadge: "35% Steel Tariff Confirmed · PROSEC Exclusion Unverified",
      isVerifiedLegal: false,
      isSelectedPrimary: false,
      notes: "CRITICAL SUPPLY-CHAIN TRAP: Unfitted sheet-metal enclosures from China/India without Chapter 85.37 switchgear dedication risk 35% IGI under 7326.90.99 (unless qualifying for PROSEC Art. 5 or 8538.10.01)."
    },
    {
      id: "tar-853810-cabinet",
      category: "Battery Parts & Components",
      hsCode: "8538.10",
      nationalCode: "8538.10.01",
      descEs: "Cuadros, paneles, consolas, armarios y demás soportes de la partida 85.37, sin sus aparatos.",
      descEn: "Unfitted cabinets, panels & housings identifiable as solely/principally for 85.37 electrical control/power assemblies.",
      igiPct: 0,
      ivaPct: 16,
      nomFlags: "Requires customs engineering dossier (fichas técnicas / CAD drawings) proving sole dedication to 85.37 assemblies.",
      otherFees: "DTA 0.8% + Broker technical dossier",
      originCountry: "China / India (MFN — No FTA)",
      sourceUrl: "https://www.snice.gob.mx",
      effectiveDate: "2026-04-24 (Verify NICO & Apr 23, 2026 DOF annex)",
      decree2026Status: "Verify against Apr 23, 2026 DOF 185-fraction list & PROSEC Art. 5.",
      verificationBadge: "UNVERIFIED Qualification — CAD Technical Dossier Req.",
      isVerifiedLegal: false,
      isSelectedPrimary: false,
      notes: "Alternative enclosure code if broker defends Chapter 85 classification. Enters at Ex. (0%) base IGI vs 35% under 7326.90.99."
    },
    {
      id: "tar-850440-rectifier",
      category: "Battery Parts & Components",
      hsCode: "8504.40",
      nationalCode: "8504.40.06 / .99",
      descEs: "Convertidores estáticos (incl. convertidores CC/CC para telecomunicaciones y rectificadores AC/DC) — Los demás.",
      descEn: "Static converters (telecom DC/DC converters, AC/DC rectifier shelves & battery chargers — Exicom's broader DC product line).",
      igiPct: 0,
      ivaPct: 16,
      nomFlags: "Verify NOM-001-SCFI-2018 / NOM-019-SCFI (power supply / ITE safety) + IFT homologation if equipment embeds wireless RF telemetry.",
      otherFees: "DTA 0.8% + Electrical safety NOM testing/exemption review",
      originCountry: "India / China (MFN — No FTA)",
      sourceUrl: "https://www.snice.gob.mx",
      effectiveDate: "2026-04-24 (Check Dec 2025 & Apr 23, 2026 DOF decrees)",
      decree2026Status: "Subheading-dependent (0%–25% exposure): 8504.40.06 (telecom DC/DC) vs .99 residual lines must be verified by 10-digit NICO in SNICE post-Apr 23, 2026 decree.",
      verificationBadge: "UNVERIFIED NICO (0%–25%) & NOM-001/019 Req.",
      isVerifiedLegal: false,
      isSelectedPrimary: false,
      notes: "Relevant to Exicom's rectifier/DC power system exports alongside Li-ion backup packs. Generic .99 converter lines carry non-FTA tariff & electrical NOM exposure."
    }
  ];

  const DEFAULT_GAPS = [
    {
      id: "gap-1",
      lookingFor: "Full 10-digit NICO text check for 8507.60.01, 8507.90.01, 8537.10.99, 8538.10.01, and 8504.40.06/.99 inside the April 23, 2026 DOF 185-fraction decree & PROSEC Art. 5 annex on SNICE",
      whereLooked: "SNICE ('Modificaciones a la TIGIE 2026': Dec 29, 2025, Apr 23, 2026, Oct 13, 2026 DOF decrees) and DOF legal summaries (Grant Thornton, Chevez, Basham, CCN)",
      whyStopped: "SNICE publishes the full 185-line & 1,463-line tariff tables inside downloadable Excel/PDF annexes and dynamic NICO lookup tables requiring exact 10-digit SKU technical parameters.",
      whatWouldFindIt: "Querying SNICE's live 10-digit tariff search tool (snice.gob.mx) and commissioning a formal tariff opinion (consulta de clasificación) from a licensed Mexican agente aduanal with Exicom's datasheets."
    },
    {
      id: "gap-2",
      lookingFor: "Formal customs clearance path for NOM-024-SCFI-2013 ('Únicamente: De uso doméstico') & NOM-001/019 flags on industrial 48V telecom battery packs & rectifiers",
      whereLooked: "SNICE Anexo 2.4.1 (Anexo de NOMs), Secretaría de Economía DGN criteria, Mexican customs compliance advisories",
      whyStopped: "Informal 'cartas de no comercialización' were eliminated by Mexico; whether customs accepts a DGN non-subjection opinion + technical datasheet depends on port customs criteria and exact product labeling/packaging.",
      whatWouldFindIt: "Pre-clearance consultation with a Mexican customs broker at Manzanillo/Veracruz plus DGN written criterion / accredited UVA compliance review before first shipment."
    },
    {
      id: "gap-3",
      lookingFor: "Consistent 'towers-only' counts (excluding rooftops/DAS) and verification of CFE infrastructure overlap across Telesites, ATC, MTP, MXT, CFE TEIT, ISS, and IIMT",
      whereLooked: "Telesites/Opsimex FY2025 & Q3 2026 reports, ATC 2025 Form 10-K, mtpsites.com, mxtholdings.com, CFE institutional reports, ISS/IIMT websites",
      whyStopped: "Telesites and ATC report 'sites' / 'communications sites' (blending macro towers, rooftops, and DAS), MTP states an undated '>3,750 towers' floor, and ISS/IIMT commercialize CFE rights-of-way without disclosing owned vs CFE-hosted splits.",
      whatWouldFindIt: "Direct commercial NDA discovery with each TowerCo, IFT passive infrastructure registry records, or paid TowerXchange / infraXchange asset-type database subscriptions."
    },
    {
      id: "gap-4",
      lookingFor: "Standalone Mexico tower counts for SBA, PTI, QMC Telecom, Torrecom, Tower One Wireless, and audited 'Neutral Towers' count vs fiber focus at Neutral Networks",
      whereLooked: "SEC Form 10-K (SBA), phoenixintnl.com, qmctelecom.com, torrecom.com, toweronewireless.com, BNamericas, IDB Invest / Proparco project pages",
      whyStopped: "Public filings aggregate Mexico into regional totals (SBA, PTI, Torrecom, Tower One) or cite un-audited trade figures (~300 Neutral Towers sites alongside Neutral Networks' core metro/cross-border fiber business).",
      whatWouldFindIt: "Direct BD outreach, TowerXchange Meetup Americas discovery, or confidential RFP data rooms."
    },
    {
      id: "gap-5",
      lookingFor: "Exicom internal manufacturing BOM (India vs China cell/pack cost), UN3480 Class 9 hazmat ocean/air freight quotes, and Mexican assembly CapEx/opex benchmarks",
      whereLooked: "Assignment workbook (BD_Assignment_Critical_Power_LATAM.xlsx) — contains assignment prompt and scope only, zero internal Exicom unit financials",
      whyStopped: "Internal unit costs, freight quotes, and factory CapEx budgets are proprietary Exicom operational figures outside public research.",
      whatWouldFindIt: "Exicom India costing sheets, DG ocean/air forwarder RFQs (Nhava Sheva/Shenzhen → Manzanillo), and local assembly park quotes (Monterrey/Querétaro)."
    }
  ];

  // Clearly flagged HYPOTHETICAL baseline inputs for Landed Cost Calculator (Module 4)
  const DEFAULT_LANDED_COST = {
    scenarioName: "Hypothetical 48V 100Ah (4.8 kWh) Telecom LFP Pack — India Ocean FCL",
    currency: "USD",
    fxUsdToMxn: 20.10,
    fxUsdToInr: 85.50,
    unitMfgCost: 750,
    quantity: 200,
    packagingPerUnit: 25,
    inlandExportPerShipment: 1800,
    exportHandlingPerShipment: 950,
    shippingMode: "sea",
    intlFreightSeaPerShipment: 6800,
    intlFreightAirPerShipment: 26500,
    insuranceRatePct: 0.45,
    destPortHandlingPerShipment: 1200,
    customsClearancePerShipment: 1100,
    localMexicoDeliveryPerShipment: 2400,
    customsValuationBasis: "cif",
    customValuationPct: 100,
    igiPct: 0,
    dtaPct: 0.8,
    ivaPct: 16,
    otherChargesPerShipment: 450,
    vatRecoverable: false
  };

  // Clearly flagged HYPOTHETICAL Supply Chain Strategy Simulator (Modules 5 & 6)
  const DEFAULT_STRATEGY = {
    scenarioLabel: "Illustrative Telecom 48V 100Ah LFP Pack (Hypothetical Cost Inputs)",
    vatRecoverable: false,
    fxUsdToMxn: 20.10,
    modelA: {
      cellAndComponentCost: 520,
      indiaMfgAssemblyCost: 185,
      indiaPackagingCost: 25,
      indiaInlandLogistics: 12,
      exportHandling: 8,
      intlFreight: 42,
      insuranceRatePct: 0.45,
      mexIgiPct: 0,
      mexDtaPct: 0.8,
      mexIvaPct: 16,
      customsClearancePort: 18,
      localDeliveryMex: 15,
      annualFixedCost: 35000
    },
    modelB: {
      components: [
        {
          id: "comp-cells",
          name: "Lithium-ion Cells (LFP Prismatic Set)",
          hsCode: "8507.60.01 00",
          unitCost: 375,
          freightPerUnit: 14,
          igiPct: 0,
          note: "Base TIGIE Ex. (0%) under 8507.60.01; verify Apr 2026 SNICE NICO/PROSEC"
        },
        {
          id: "comp-bms",
          name: "Battery Management System (BMS)",
          hsCode: "8537.10.99",
          unitCost: 85,
          freightPerUnit: 3,
          igiPct: 0,
          note: "Verify 10-digit NICO vs Dec 2025 & Apr 23, 2026 DOF decrees (0%–25% risk)"
        },
        {
          id: "comp-enclosure",
          name: "Housing & Steel Rack Enclosure",
          hsCode: "7326.90.99",
          unitCost: 72,
          freightPerUnit: 6,
          igiPct: 35,
          note: "35% steel tariff risk (extended Apr 23, 2026 DOF) vs 0% if 8538.10.01 / PROSEC"
        },
        {
          id: "comp-other",
          name: "Busbars, Harnesses, Thermal & Breakers",
          hsCode: "8507.90.01 / Misc.",
          unitCost: 38,
          freightPerUnit: 3,
          igiPct: 5,
          note: "Blended conservative component tariff assumption"
        }
      ],
      insuranceRatePct: 0.45,
      mexDtaPct: 0.8,
      mexIvaPct: 16,
      customsClearancePort: 15,
      assemblyLaborMex: 58,
      electricityOpexMex: 18,
      qualityTestingMex: 14,
      localPackagingMex: 18,
      wastagePct: 2.0,
      localDistributionMex: 15,
      annualFixedOverhead: 240000,
      initialCapEx: 450000,
      capexAmortYears: 5,
      annualCapacity: 10000,
      rulesOfOriginVerified: false
    },
    demand: {
      activePreset: "medium",
      presets: {
        low: 1200,
        medium: 3500,
        high: 7500
      },
      annualDemand: 3500,
      orderQuantity: 200
    }
  };

  // Module 7 — Customer Prioritisation Weighted Criteria & Default Scores (1-5 scale)
  const DEFAULT_CRITERIA = [
    {
      id: "crit-towers",
      name: "Number of Towers in Mexico",
      weight: 20,
      description: "Verified scale of addressable Mexican tower footprint (note: scale alone does not imply willingness to switch vendors)"
    },
    {
      id: "crit-ownership",
      name: "Ownership & Procurement Accessibility",
      weight: 25,
      description: "Absence of captive MNO parent lock-in or rigid public-tender barriers; agility of PE/independent infrastructure sponsors"
    },
    {
      id: "crit-geo",
      name: "Geographic Presence & Off-Grid Exposure",
      weight: 15,
      description: "Nationwide Mexican presence, urban densification (DAS/edge), or rural/weak-grid sites needing Li-ion backup"
    },
    {
      id: "crit-fit",
      name: "Business Relevance to Critical Power Equipment",
      weight: 25,
      description: "Multi-tenant / BTS growth, fleet consolidation upgrades, and DC rectifier + lithium battery retrofit relevance"
    },
    {
      id: "crit-evidence",
      name: "Evidence Quality & Information Availability",
      weight: 15,
      description: "Public transparency, Confidence A/B source verification, and clarity on asset ownership vs partner overlap"
    }
  ];

  const DEFAULT_SCORES = {
    "tc-mtp": {
      "crit-towers": 3.8,
      "crit-ownership": 5.0,
      "crit-geo": 4.5,
      "crit-fit": 4.8,
      "crit-evidence": 4.2,
      rationale: ">3,750 towers (largest pure independent non-MNO-spinoff TowerCo); DigitalBridge/Macquarie backed; multi-carrier tenant mix + edge data centers; clear commercial procurement path."
    },
    "tc-mxt": {
      "crit-towers": 3.0,
      "crit-ownership": 4.8,
      "crit-geo": 4.0,
      "crit-fit": 4.7,
      "crit-evidence": 4.4,
      rationale: "~1,440+ towers post-Centennial & Telefónica acquisitions; Ardian/MIP backed; heterogeneous acquired sites create urgent battery/rectifier standardization fit."
    },
    "tc-atc": {
      "crit-towers": 4.4,
      "crit-ownership": 3.0,
      "crit-geo": 4.8,
      "crit-fit": 4.2,
      "crit-evidence": 4.8,
      rationale: "8,949 verified communications sites (SEC 10-K Confidence A), but centralized NYSE-REIT global vendor contracts make initial cold entry slower than PE-backed independents."
    },
    "tc-opsimex": {
      "crit-towers": 4.9,
      "crit-ownership": 1.8,
      "crit-geo": 5.0,
      "crit-fit": 4.0,
      "crit-evidence": 4.8,
      rationale: "24,660 verified revenue-generating sites (#1 scale), but spun out of América Móvil/Telcel with entrenched ecosystem vendors—hardest first-customer wedge."
    },
    "tc-cfe": {
      "crit-towers": 3.8,
      "crit-ownership": 1.4,
      "crit-geo": 4.8,
      "crit-fit": 4.5,
      "crit-evidence": 4.2,
      rationale: "5,229 rural/off-grid utility LTE towers have high Li-ion/solar need, but state utility procurement, public licitación rules, and 2026 budget shifts create severe entry friction."
    },
    "tc-pti": {
      "crit-towers": 2.0,
      "crit-ownership": 4.0,
      "crit-geo": 3.5,
      "crit-fit": 3.8,
      "crit-evidence": 2.5,
      rationale: "Blackstone-backed pure-play TowerCo active in Mexico (Polanco office), but undisclosed Mexico site count limits sizing confidence until NDA discovery."
    },
    "tc-sba": {
      "crit-towers": 2.0,
      "crit-ownership": 3.2,
      "crit-geo": 3.2,
      "crit-fit": 3.5,
      "crit-evidence": 2.5,
      rationale: "Public U.S. REIT pure-play TowerCo active in Mexico, but no standalone Mexico site breakout in 10-K and centralized multinational procurement."
    },
    "tc-qmc": {
      "crit-towers": 1.8,
      "crit-ownership": 4.0,
      "crit-geo": 3.4,
      "crit-fit": 3.8,
      "crit-evidence": 2.6,
      rationale: "PE-backed macro + indoor DAS/SLS operator; good compact Li-ion module fit, but Mexico scale is unverified publicly."
    },
    "tc-torrecom": {
      "crit-towers": 1.8,
      "crit-ownership": 3.8,
      "crit-geo": 3.2,
      "crit-fit": 3.5,
      "crit-evidence": 2.4,
      rationale: "IDB Invest-backed regional BTS builder active in Mexico; Mexico-only count unpublished."
    },
    "tc-towerone": {
      "crit-towers": 1.4,
      "crit-ownership": 3.5,
      "crit-geo": 2.5,
      "crit-fit": 3.2,
      "crit-evidence": 2.3,
      rationale: "Small pure-play BTS builder serving Altán & MNOs; limited Mexico scale compared with MTP/MXT."
    },
    "tc-neutral": {
      "crit-towers": 1.4,
      "crit-ownership": 3.5,
      "crit-geo": 2.6,
      "crit-fit": 2.8,
      "crit-evidence": 2.2,
      rationale: "Primarily a metro/long-haul fiber wholesaler; secondary 'Neutral Towers' BTS division (~300 sites reported in trade press, unaudited) reduces pure-tower critical-power priority."
    },
    "tc-iss": {
      "crit-towers": 1.3,
      "crit-ownership": 3.4,
      "crit-geo": 2.5,
      "crit-fit": 3.0,
      "crit-evidence": 2.0,
      rationale: "Local neutral-host rooftop/DAS developer with CFE lease contracts—owned vs CFE-managed overlap unverified."
    },
    "tc-iimt": {
      "crit-towers": 1.2,
      "crit-ownership": 3.2,
      "crit-geo": 2.4,
      "crit-fit": 2.8,
      "crit-evidence": 2.0,
      rationale: "Niche tower developer leveraging CFE utility infrastructure; owned-site share unverified."
    }
  };

  return {
    CONFIDENCE_DEFINITIONS,
    DEFAULT_TOWERCOS,
    DEFAULT_TARIFFS,
    DEFAULT_GAPS,
    DEFAULT_LANDED_COST,
    DEFAULT_STRATEGY,
    DEFAULT_CRITERIA,
    DEFAULT_SCORES
  };
})();
