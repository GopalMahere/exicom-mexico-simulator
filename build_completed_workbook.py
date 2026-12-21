"""
Populates the original BD_Assignment_Critical_Power_LATAM.xlsx template cleanly
with verified research, leaving unverified counts blank per ground rules.
Outputs: BD_Assignment_Critical_Power_LATAM_Completed.xlsx
"""

import math
import os
import re
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

TEMPLATE_PATH = r"C:\Users\adity\.gemini\antigravity\brain\6a545678-a359-4b9e-96a6-89ab6f889279\.user_uploaded\media_1797796785452_9269d145.xlsx"
ROOT = os.path.dirname(os.path.abspath(__file__))
OUTPUT_PATH = os.path.join(ROOT, "BD_Assignment_Critical_Power_LATAM_Completed.xlsx")

THIN_BORDER = Border(
    left=Side(style="thin", color="D0D7DE"),
    right=Side(style="thin", color="D0D7DE"),
    top=Side(style="thin", color="D0D7DE"),
    bottom=Side(style="thin", color="D0D7DE"),
)

FONT_BODY = Font(name="Arial", size=10, color="111827")
FONT_BOLD = Font(name="Arial", size=10, bold=True, color="111827")
FONT_LINK = Font(name="Arial", size=10, underline="single", color="0563C1")
FONT_CONF_A = Font(name="Arial", size=10, bold=True, color="166534")
FONT_CONF_B = Font(name="Arial", size=10, bold=True, color="075985")
FONT_NOTE_FOOTER = Font(name="Arial", size=9, italic=True, color="475569")

FILL_INPUT = PatternFill("solid", fgColor="FFFFFDF0")
FILL_PRIMARY_ROW = PatternFill("solid", fgColor="ECFDF5")


def calc_row_height(texts_and_widths, min_h=24, line_h=14.5):
    max_lines = 1
    for txt, col_w in texts_and_widths:
        if txt is None:
            continue
        s = str(txt)
        eff_w = max(10, int(col_w * 0.92))
        lines = 0
        for para in s.split("\n"):
            lines += max(1, math.ceil(len(para) / eff_w))
        if lines > max_lines:
            max_lines = lines
    return max(min_h, max_lines * line_h + 8)


def style_cell(cell, font=FONT_BODY, align_h="left", fill=FILL_INPUT, num_fmt=None):
    cell.font = font
    cell.fill = fill
    cell.border = THIN_BORDER
    cell.alignment = Alignment(horizontal=align_h, vertical="top", wrap_text=True)
    if num_fmt:
        cell.number_format = num_fmt


def populate_task1(ws):
    # Ensure comfortable column widths while respecting template minimums
    widths = {"A": 36, "B": 46, "C": 18, "D": 18, "E": 34, "F": 48, "G": 14, "H": 56}
    for col, w in widths.items():
        ws.column_dimensions[col].width = w

    # 13 real Mexican TowerCos & infrastructure operators (rows 5..17)
    # Missing tower counts and dates are strictly None (blank), never estimated.
    rows = [
        (
            "Operadora de Sites Mexicanos, S.A.B. de C.V. (Telesites / Opsimex)",
            "Publicly listed (BMV: SITES) spun off from América Móvil (2015); Slim family / Controladora ecosystem (~65% in Fibra Sites / FSITES trust, 72.5% Opsimex-held)",
            24660,
            "2025-12-31",
            "Costa Rica (310 sites). Note: Sitios Latinoamérica was spun off separately in 2022 for LatAm ex-Mexico & Colombia.",
            "https://www.telesites.com.mx",
            "A",
            "Pure-Play TowerCo. Reported metric = 'revenue-generating sites' (towers, support structures & rooftops; 30,583 Mexico leases at FY2025). Q3 2026 consolidated grew to 25,215 incl. Costa Rica (~8,470 Opsimex + ~16,435 FSITES = 24,905 Mexico). Closely tied to Telcel/América Móvil vendor ecosystem."
        ),
        (
            "American Tower Corporation (ATC Mexico)",
            "Subsidiary of American Tower Corporation (NYSE: AMT), publicly traded U.S. REIT",
            8949,
            "2025-12-31",
            "USA, Brazil, Chile, Colombia, Costa Rica, Peru, Europe, Africa (20+ global markets)",
            "https://www.americantower.com/investor-relations/overview.html",
            "A",
            "Pure-Play Commercial TowerCo. FY 2025 SEC Form 10-K disclosure reports 8,949 'communications sites' in Mexico (down from 9,698 as of 2024-12-31). Per 10-K definitions, 'communications sites' covers owned/leased towers, DAS, and managed rooftops. Centralized global OEM procurement."
        ),
        (
            "CFE Telecomunicaciones e Internet para Todos (CFE TEIT)",
            "State-owned productive subsidiary / commercial division of Comisión Federal de Electricidad (CFE), Government of Mexico",
            5229,
            "2025-12-31",
            "None (Mexico only)",
            "https://www.cfe.mx",
            "A",
            "State Utility Telecom Network (NOT a commercial neutral-host TowerCo). Year-end 2025 CFE institutional reports cite 5,229 telecom towers installed (>5,100 active) for rural 4G LTE / Red Compartida access. Excluded from commercial TowerCo comparable sums; public licitación & 2026 budget constraints apply."
        ),
        (
            "Mexico Telecom Partners / Mexico Tower Partners (MTP)",
            "Joint venture backed by DigitalBridge and Macquarie Asset Management (Macquarie Mexican Infrastructure Fund)",
            3750,
            "Undated (2025–2026 site profile)",
            "None (Mexico-focused: macro towers, rooftops, DAS, small cells & edge data centers)",
            "https://mtpsites.com",
            "A",
            "Pure-Play Commercial TowerCo. Company publishes 'more than 3,750 towers' in Mexico on mtpsites.com (3,750 entered as stated floor; exact cutoff date unpublished). Separate from MXT Holdings. Largest non-MNO-spinoff independent neutral-host serving Telcel, AT&T, Movistar & Altán."
        ),
        (
            "MXT Holdings (MX Towers / MX Infra)",
            "50/50 co-control by Ardian and Mexico Infrastructure Partners (MIP)",
            1440,
            "2024–2026 (post-Centennial M&A)",
            "None (Mexico-focused: towers, indoor DAS, metro & long-haul fiber)",
            "https://mxtholdings.com",
            "A",
            "Diversified Tower + Fiber/DAS operator. Reported ~1,440–1,450+ telecom towers (1,440 conservative floor) after acquiring Centennial Towers Mexico (~800 sites) and ~200 Telefónica sites. Multi-legacy fleet integration creates near-term rectifier & Li-ion battery retrofit demand."
        ),
        (
            "SBA Communications (SBA Torres México)",
            "Subsidiary of SBA Communications Corporation (NASDAQ: SBAC), U.S. REIT",
            None,
            None,
            "USA, Canada, Brazil, Guatemala & Central America, South America, Africa",
            "https://www.sbasite.com",
            "A",
            "Pure-Play Commercial TowerCo. Active Mexico subsidiary confirmed in SEC Form 10-K, but SBA aggregates Mexico within International operations (>24,000 non-US sites) without disclosing a standalone Mexico count. Left blank per ground rules."
        ),
        (
            "Phoenix Tower International (PTI Mexico)",
            "Backed by Blackstone (Blackstone Infrastructure Partners / Tactical Opportunities) & institutional investors",
            None,
            None,
            "USA, Europe (France, Italy, Spain, Germany, etc.), Colombia, Peru, Chile, Brazil, Dominican Republic, Central America (>12,000 LatAm/Caribbean sites)",
            "https://www.phoenixintnl.com",
            "A",
            "Pure-Play Commercial TowerCo. Active Mexico City (Polanco) office and BTS/acquired portfolio (incl. Uniti LatAm assets), but country-level Mexico tower counts are proprietary/undisclosed. Left blank per ground rules."
        ),
        (
            "QMC Telecom International (QMC Mexico)",
            "Backed by Accel Partners, Housatonic Partners, Quadrant Capital Advisors & TTCER Partners (with IDB Invest / Proparco debt facilities)",
            None,
            None,
            "Brazil, Colombia, Peru, Chile, Puerto Rico (USA)",
            "https://www.qmctelecom.com",
            "B",
            "Diversified Tower + DAS/SLS operator. Owns/operates macro towers, rooftops, indoor DAS & Street-Level Solutions (SLS) in Mexico (QMC Mexico / Conex). Standalone Mexico site count not publicly disclosed; left blank."
        ),
        (
            "Torrecom",
            "Independent private regional tower company (multi-market LatAm operator; IDB Invest debt-financed expansion)",
            None,
            None,
            "Colombia, Chile, Central America & broader Latin America (>2,550 regional towers)",
            "https://www.torrecom.com",
            "B",
            "Pure-Play Commercial TowerCo. Active independent BTS & acquisition towerco across LatAm including Mexico (IDB Invest facility funds 2026–2028 buildouts in Mexico & region). Exact Mexico-only count not broken out publicly; left blank."
        ),
        (
            "Tower One Wireless (Mexico Operations)",
            "Publicly listed small-cap BTS tower operator (CSE: TO / OTC Markets)",
            None,
            None,
            "Colombia, Ecuador (historically Argentina)",
            "https://www.toweronewireless.com",
            "B",
            "Pure-Play Commercial TowerCo (small cap). Builds & owns BTS macro towers serving Altán Redes and national MNOs in Mexico (~500–650 regional sites; historical ~20% Mexico share). Current audited Mexico-only tower count not separately stated; left blank."
        ),
        (
            "Neutral Networks (Neutral Towers)",
            "Privately held Mexican wholesale infrastructure operator controlled by Even Group",
            None,
            None,
            "None (Mexico metro/long-haul fiber incl. Laredo, TX cross-border corridor)",
            "https://www.neutralnetworks.mx/",
            "B",
            "Diversified Fiber-First + Tower division. Primarily a dark/metro fiber provider (NEXT network), operating a secondary 'Neutral Towers' BTS division (BNamericas cites ~300 cellular sites). Left blank pending audited company disclosure."
        ),
        (
            "Intelli Site Solutions S.A.P.I. de C.V. (ISS)",
            "100% Mexican privately owned neutral-host infrastructure developer",
            None,
            None,
            "None (Mexico only)",
            "https://www.intellisite.com.mx",
            "B",
            "Tower Developer / CFE Partner. Operates rooftops, greenfield towers & indoor DAS AND holds CFE/CFE TEIT contracts (e.g., CFETEIT-AD-0031-2021) to commercialize CFE sites for Telcel, AT&T, Movistar & Altán. Owned count undisclosed; potential CFE overlap."
        ),
        (
            "IIMT (Inversiones e Infraestructura Mexicana en Telecomunicaciones)",
            "Private Mexican telecom infrastructure developer (strategic alliance with CFE)",
            None,
            None,
            "None (Mexico only)",
            "https://www.iimtmexico.com",
            "B",
            "Tower Developer / CFE Partner. Builds, administers & commercializes wireless sites using a strategic alliance with CFE physical infrastructure. Exact count of owned towers vs CFE-hosted structures is not publicly disclosed; left blank."
        ),
    ]

    for idx, r in enumerate(rows, start=5):
        vals = list(r)
        for c_i, val in enumerate(vals, start=1):
            cell = ws.cell(row=idx, column=c_i, value=val)
            if c_i == 1:
                style_cell(cell, font=FONT_BOLD)
            elif c_i == 3:
                style_cell(cell, font=FONT_BOLD if val is not None else FONT_BODY, align_h="right", num_fmt="#,##0")
            elif c_i == 4:
                style_cell(cell, align_h="center")
            elif c_i == 6 and val:
                style_cell(cell, font=FONT_LINK)
                cell.hyperlink = val
            elif c_i == 7:
                fnt = FONT_CONF_A if val == "A" else FONT_CONF_B
                style_cell(cell, font=fnt, align_h="center")
            else:
                style_cell(cell)

        ws.row_dimensions[idx].height = calc_row_height([
            (vals[0], widths["A"]),
            (vals[1], widths["B"]),
            (vals[4], widths["E"]),
            (vals[7], widths["H"]),
        ], min_h=30)

    # Clear leftover placeholder fill rows 18..24 cleanly or leave neat empty borders; add explicit comparability note at row 28
    ws.cell(
        row=28,
        column=1,
        value=(
            "Comparability Note: Do NOT sum Column C as one homogeneous market total. Telesites (24,660 'sites') and ATC (8,949 'communications sites') "
            "include towers + rooftops/DAS (33,609 broad sites); MTP (>3,750) & MXT (~1,440) reflect commercial tower floors (5,190+); "
            "CFE TEIT (5,229) is a state utility network excluded from commercial sums due to non-commercial mandate and ISS/IIMT partner overlap."
        ),
    )
    ws.cell(row=28, column=1).font = FONT_NOTE_FOOTER


def populate_task2(ws):
    widths = {"A": 22, "B": 42, "C": 42, "D": 18, "E": 14, "F": 34, "G": 30, "H": 60}
    for col, w in widths.items():
        ws.column_dimensions[col].width = w

    # 6 focused rows fitting exactly in pre-formatted rows 5..10 above Row 13 reminder
    rows = [
        (
            "8507.60.01 00\n[SELECTED PRIMARY]",
            "Acumuladores eléctricos, incluidos sus separadores, aunque sean cuadrados o rectangulares — De iones de litio.",
            "Electric accumulators, including separators therefor, whether or not rectangular — Lithium-ion (finished 48V telecom backup battery packs).",
            0,
            0.16,
            "DTA 0.8% (8 al millar on Customs Value, Art. 49 Ley Federal de Derechos) + Prevalidación + Customs Broker + UN3480/UN38.3 Class 9 DG handling.",
            "https://www.snice.gob.mx",
            "CHOSEN CODE FOR TASK 2. LIGIE 2022 consolidated all Li-ion accumulators into 8507.60.01 NICO 00 (8507.60.99 does not exist in current TIGIE). Base IGI is Ex. (0%) for both India & China (neither has an FTA with Mexico; India-Mexico PTA ToR signed, not yet active). Verified unchanged in Dec 29, 2025 DOF decree (1,463 lines, eff. Jan 1, 2026); confirm exact 10-digit NICO & PROSEC Art. 5 vs Apr 23, 2026 DOF decree (185 lines) in SNICE. NOM FLAG: Anexo 2.4.1 links 8507.60.01 to NOM-024-SCFI-2013 ('Únicamente: De uso doméstico'). Informal exception letters were eliminated—telecom packs require formal DGN non-subjection criteria + engineering ficha técnica (+ IFT if wireless telemetry included). Note: Machine translation used for Spanish SNICE/DOF legal descriptions.",
            True,
        ),
        (
            "8507.60.01 00\n[Cells / Modules]",
            "Acumuladores eléctricos — De iones de litio (celdas individuales o módulos para ensamble).",
            "Lithium-ion accumulators — Standalone LFP/NMC cells and unboxed battery modules imported for local Mexico pack assembly.",
            0,
            0.16,
            "DTA 0.8% (Art. 49 LFD) + Prevalidación + UN3480 Class 9 DG clearance.",
            "https://www.dof.gob.mx",
            "Alternative supply-chain scenario (Model B): bare Chinese cells & finished Indian packs currently share 0% base IGI under 8507.60.01 00. Verify Apr 23, 2026 PROSEC Art. 5 electrical/electronic rules and industrial B2B documentation (NOM-024 domestic exclusion) before shipment.",
            False,
        ),
        (
            "8507.90.01 00\n[Battery Parts]",
            "Partes de acumuladores eléctricos (incluidos sus separadores).",
            "Parts of electric accumulators (separators, internal cell holders, accumulator sub-parts).",
            0,
            0.16,
            "DTA 0.8% (Art. 49 LFD) + Customs brokerage.",
            "https://www.snice.gob.mx",
            "Covers only identifiable accumulator sub-parts (e.g., separators/frames), NOT standalone electronic BMS boards or bare steel enclosures. Requires broker SKU ruling against Apr 23, 2026 DOF 185-line annex & PROSEC Art. 5.",
            False,
        ),
        (
            "8537.10.99\n[Candidate: BMS]",
            "Cuadros, paneles, consolas, armarios y demás soportes equipados con aparatos eléctricos para control o distribución de electricidad (≤ 1,000 V) — Los demás.",
            "Control boards, panels & electronic distribution/protection assemblies (≤ 1,000 V) — Candidate code for standalone BMS.",
            "0% base (UNVERIFIED: 0%–25% NICO risk)",
            0.16,
            "DTA 0.8% + Review NOM-001-SCFI-2018 / NOM-003-SCFI-2014 electrical safety exclusion.",
            "https://www.snice.gob.mx",
            "Candidate if importing standalone BMS boards for local assembly (Model B). Dec 29, 2025 & Apr 23, 2026 DOF decrees raised MFN duties (5%–35%) across several Chapter 85 subheadings for non-FTA countries (China/India). Unverified 10-digit NICO—requires agente aduanal ruling.",
            False,
        ),
        (
            "7326.90.99\n[Risk: Steel Rack]",
            "Las demás manufacturas de hierro o acero — Los demás.",
            "Other articles of iron or steel — Bare sheet-metal battery enclosures/racks if classified by material.",
            0.35,
            0.16,
            "DTA 0.8% + Steel sector automatic import notice / mill certificate & antidumping scrutiny.",
            "https://www.dof.gob.mx",
            "CRITICAL MODEL B TARIFF TRAP: Bare sheet-metal battery cabinets from China/India without documented Chapter 85.37 switchgear dedication (8538.10.01) face 35% MFN steel tariff (extended under Apr 23, 2026 DOF decree unless PROSEC Art. 5 applies). Contrasts with 0% finished pack entry under 8507.60.01.",
            False,
        ),
        (
            "8538.10.01 / 8504.40\n[Cabinets & Rectifiers]",
            "8538.10.01: Armarios y soportes de la partida 85.37, sin aparatos.  |  8504.40.06 / .99: Convertidores estáticos (rectificadores DC/CC telecom).",
            "8538.10.01: Unfitted cabinets solely for 85.37 switchgear.  |  8504.40: Static converters (Exicom telecom DC rectifiers & chargers).",
            "0% base (8538.10 Ex. w/ CAD dossier; 8504.40: 0%–25% verify NICO)",
            0.16,
            "DTA 0.8% + Technical CAD dossier (8538.10) + NOM-001/019 electrical safety review (8504.40).",
            "https://www.snice.gob.mx",
            "8538.10.01 avoids the 35% 7326.90.99 steel duty ONLY if broker validates CAD drawings proving sole 85.37 dedication. Included 8504.40 because Exicom also sells telecom rectifiers; 8504.40.06 vs .99 subheadings carry 0%–25% 2026 NICO exposure and NOM-001/019 checks.",
            False,
        ),
    ]

    for idx, r in enumerate(rows, start=5):
        code, es, en, igi, iva, fees, url, notes, is_primary = r
        row_fill = FILL_PRIMARY_ROW if is_primary else FILL_INPUT
        vals = [code, es, en, igi, iva, fees, url, notes]
        for c_i, val in enumerate(vals, start=1):
            cell = ws.cell(row=idx, column=c_i, value=val)
            if c_i == 1:
                style_cell(cell, font=FONT_BOLD, fill=row_fill)
            elif c_i == 4:
                if isinstance(val, (int, float)):
                    style_cell(cell, font=FONT_BOLD, align_h="right", fill=row_fill, num_fmt="0%")
                else:
                    style_cell(cell, font=FONT_BODY, align_h="center", fill=row_fill)
            elif c_i == 5:
                style_cell(cell, font=FONT_BOLD, align_h="right", fill=row_fill, num_fmt="0%")
            elif c_i == 7:
                style_cell(cell, font=FONT_LINK, fill=row_fill)
                cell.hyperlink = val
            else:
                style_cell(cell, fill=row_fill)

        ws.row_dimensions[idx].height = calc_row_height([
            (code, widths["A"]),
            (es, widths["B"]),
            (en, widths["C"]),
            (fees, widths["F"]),
            (notes, widths["H"]),
        ], min_h=44)


def populate_task3(ws):
    widths = {"A": 40, "B": 28, "C": 22, "D": 22, "E": 22, "F": 22}
    for col, w in widths.items():
        ws.column_dimensions[col].width = w

    # Merge the 3 existing cream answer boxes (A5:F11, A14:F20, A23:F29)
    for rng in ["A5:F11", "A14:F20", "A23:F29"]:
        ws.merge_cells(rng)
        # Re-apply border cleanly across merged box
        min_col, min_row, max_col, max_row = openpyxl.utils.range_boundaries(rng)
        for rr in range(min_row, max_row + 1):
            for cc in range(min_col, max_col + 1):
                c = ws.cell(row=rr, column=cc)
                c.fill = FILL_INPUT
                c.border = THIN_BORDER

    ans_which = (
        "Mexico Telecom Partners / Mexico Tower Partners (MTP)\n\n"
        "• Ownership: Joint venture backed by DigitalBridge and Macquarie Asset Management (Macquarie Mexican Infrastructure Fund).\n"
        "• Disclosed Mexican Scale: More than 3,750 towers in Mexico (Confidence A; plus rooftops, DAS, small cells, and edge data centers).\n"
        "• Why first: Largest pure-play independent neutral-host TowerCo in Mexico without legacy MNO parent lock-in."
    )

    ans_why = (
        "We weighed five criteria: (1) commercial tower scale in Mexico, (2) ownership & procurement accessibility (absence of captive MNO parent or state-tender barriers), "
        "(3) geographic/grid relevance for lithium backup & rectifiers, (4) multi-tenant retrofit urgency, and (5) evidence certainty. Note: High tower count alone is never proof a company will switch vendors.\n\n"
        "1. Why MTP wins over larger fleets: Telesites / Opsimex (24,660 revenue-generating sites) is #1 in scale, but was spun out of América Móvil/Telcel with entrenched ecosystem vendors—making it the hardest cold entry wedge. "
        "American Tower (8,949 communications sites) is a global NYSE-REIT with centralized multi-year OEM contracts. CFE TEIT (5,229 rural LTE towers) has strong off-grid battery demand, but is a non-commercial state utility constrained by public licitaciones and 2026 budget adjustments.\n"
        "2. Why MTP wins over smaller/diversified peers: MTP (>3,750 towers) offers immediate multi-thousand-unit batch scale, PE-backed commercial agility, multi-carrier tenancy (Telcel, AT&T, Movistar, Altán), and expanding edge data center power needs. "
        "Neutral Networks is primarily a metro/cross-border fiber wholesaler (~300 secondary BTS towers), while ISS/IIMT rely heavily on CFE right-of-way contracts. Runner-up target: MXT Holdings (~1,440 towers, Ardian/MIP-backed), whose post-Centennial & Telefónica fleet integration creates urgent power-standardization opportunities.\n"
        "3. Supply-chain alignment (Task 2): With HS 8507.60.01 00 entering Mexico at 0% base IGI (plus 0.8% DTA and 16% IVA), Exicom can supply MTP via an export-first pilot from India—avoiding premature local-assembly CapEx and 35% steel enclosure tariff risks (7326.90.99) until anchor volume justifies localization."
    )

    ans_change = (
        "1. Incumbent Exclusivity at MTP: Discovery confirming MTP is locked into multi-year exclusive global/regional Li-ion and rectifier frame agreements (e.g., Huawei, ZTE, Vertiv, or Delta) with no near-term RFP window—in which case Exicom should pivot immediately to runner-up MXT Holdings (~1,440 towers post-Centennial M&A).\n"
        "2. Immediate Tender Opening Elsewhere: If MXT Holdings launches a unified DC-power retrofit tender across its acquired Centennial (~800) and Telefónica (~200) sites, or if Telesites opens an unbundled LatAm battery replacement RFP.\n"
        "3. Undisclosed Pure TowerCo Intelligence: Confidential NDA data showing Phoenix Tower International (PTI) or SBA Communications operating large weak-grid/off-grid Mexican tower clusters with high diesel-hybrid replacement budgets.\n"
        "4. Customs / Regulatory Friction: An adverse 10-digit NICO classification or DGN NOM-024 customs hold on 48V telecom battery packs, or any future DOF decree removing 0% Ex. treatment for non-FTA India imports prior to an India–Mexico PTA."
    )

    ws["A5"] = ans_which
    ws["A5"].font = FONT_BOLD
    ws["A5"].alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)

    ws["A14"] = ans_why
    ws["A14"].font = FONT_BODY
    ws["A14"].alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)

    ws["A23"] = ans_change
    ws["A23"].font = FONT_BODY
    ws["A23"].alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)

    # Set clean heights on the rows inside each box so full text renders comfortably without scrolling
    for r in range(5, 12):
        ws.row_dimensions[r].height = 20
    for r in range(14, 21):
        ws.row_dimensions[r].height = 38
    for r in range(23, 30):
        ws.row_dimensions[r].height = 28


def populate_gaps(ws):
    widths = {"A": 44, "B": 50, "C": 48, "D": 48}
    for col, w in widths.items():
        ws.column_dimensions[col].width = w

    gaps = [
        (
            "Standalone Mexico tower counts for SBA Communications, Phoenix Tower International (PTI), QMC Telecom, Torrecom, Tower One Wireless, Neutral Networks ('Neutral Towers'), ISS, and IIMT.",
            "SEC Form 10-K (SBA), corporate websites (phoenixintnl.com, qmctelecom.com, torrecom.com, toweronewireless.com, neutralnetworks.mx, intellisite.com.mx, iimtmexico.com), IDB Invest / Proparco project disclosures, and BNamericas / TowerXchange Mexico summaries.",
            "Public filings aggregate Mexico inside 'International' or 'LatAm/Caribbean' totals (SBA, PTI, Torrecom, Tower One) or cite unaudited trade press (~300 Neutral Towers sites alongside Neutral Networks' core fiber business); private developers keep site splits proprietary.",
            "Direct commercial NDA outreach / RFP data rooms, IFT (Instituto Federal de Telecomunicaciones) passive infrastructure concession filings, or paid TowerXchange / infraXchange database access."
        ),
        (
            "Consistent 'towers-only' definition (excluding rooftops/DAS) across Telesites and American Tower, plus exact cutoff date for MTP (>3,750) and CFE partner overlap with ISS/IIMT.",
            "Telesites/Opsimex FY2025 & Q3 2026 operating reports (telesites.com.mx), American Tower 2025 Form 10-K, mtpsites.com, CFE institutional reports (cfe.mx), and CFE TEIT master lease references.",
            "Telesites reports 'revenue-generating sites' and ATC reports 'communications sites' (blending towers, DAS & rooftops), MTP states an undated '>3,750 towers' floor, and ISS/IIMT commercialize CFE utility infrastructure without disclosing owned vs CFE-hosted splits.",
            "Direct BD technical discovery calls with each operator and Macquarie Mexican Infrastructure Fund / DigitalBridge investor updates."
        ),
        (
            "Full 10-digit NICO & PROSEC Art. 5 annex verification for 8507.60.01, 8507.90.01, 8537.10.99 (BMS), 8538.10.01, 7326.90.99 (steel racks), and 8504.40 (rectifiers) under the April 23, 2026 DOF 185-line decree.",
            "SNICE ('Modificaciones a la TIGIE 2026': Dec 29, 2025, Apr 23, 2026, Oct 13, 2026 DOF decrees) and DOF trade law summaries (Grant Thornton, Chevez, Basham, CCN).",
            "SNICE publishes full 185-line and 1,463-line tariff tables inside downloadable annexes and dynamic 10-digit NICO lookup queries requiring exact electrical/mechanical SKU specifications (voltage, amperage, bare vs populated cabinets).",
            "Running SKU-level queries in SNICE's live tariff finder and commissioning a formal classification opinion (consulta de clasificación) from a licensed Mexican agente aduanal with Exicom's engineering datasheets."
        ),
        (
            "Customs clearance procedure for NOM-024-SCFI-2013 ('Únicamente: De uso doméstico') & NOM-001/019 compliance on industrial 48V telecom Li-ion battery racks and rectifiers.",
            "SNICE Anexo 2.4.1 (Anexo de NOMs), Secretaría de Economía DGN criteria, and Mexican customs compliance advisories.",
            "Mexico eliminated informal 'cartas de no comercialización' (generic exception letters) at customs; acceptance of DGN non-subjection criteria + technical datasheets varies by customs port criteria and exact product labeling.",
            "Pre-clearance consultation with a licensed customs broker at Manzanillo/Veracruz plus formal DGN criterion / accredited UVA compliance check before first shipment."
        ),
        (
            "Exicom internal manufacturing BOM (India vs China), UN3480 Class 9 hazmat ocean/air freight quotes, and towerco incumbent battery chemistry / OEM lock-in.",
            "Assignment workbook (BD_Assignment_Critical_Power_LATAM.xlsx), TowerCo sustainability disclosures, and trade commentary.",
            "Internal Exicom unit costing, DG forwarder quotes, and TowerCo supplier-by-supplier battery/rectifier contract renewal dates are proprietary and non-public.",
            "Exicom India costing team, DG ocean/air freight RFQs (Nhava Sheva/Shenzhen → Manzanillo), and direct TowerCo technical qualification meetings."
        ),
    ]

    for idx, r in enumerate(gaps, start=5):
        for c_i, val in enumerate(r, start=1):
            cell = ws.cell(row=idx, column=c_i, value=val)
            style_cell(cell, font=FONT_BOLD if c_i == 1 else FONT_BODY)
        ws.row_dimensions[idx].height = calc_row_height([
            (r[0], widths["A"]),
            (r[1], widths["B"]),
            (r[2], widths["C"]),
            (r[3], widths["D"]),
        ], min_h=34)

    # Sensible assignment questions placed below Row 20 ("If anything in the assignment was unclear, note it here too.")
    questions = [
        (
            "Question 1 (Task 1 Scope & Metric): Should 'Number of towers in Mexico' include broad 'communications/revenue sites' (rooftops, DAS & small cells reported by Telesites and ATC) and state utility networks (CFE TEIT), or focus strictly on private commercial macro towers?",
            "To avoid false comparability or double-counting CFE infrastructure, this workbook separates broad site portfolios, commercial tower floors, and CFE TEIT in Notes while leaving undisclosed operator counts blank."
        ),
        (
            "Question 2 (Task 2 Product Scope): Exicom manufactures both Li-ion battery banks (HS 8507.60) and DC rectifiers (HS 8504.40) / steel cabinets (7326.90 vs 8538.10). Should import duty budgeting cover standalone 48V Li-ion packs only or integrated outdoor rectifier+battery cabinets?",
            "Bare steel enclosures (7326.90.99 at 35% IGI) and rectifier subheadings (8504.40 at 0%–25% NICO-dependent) carry materially higher tariff & NOM-001/019 exposure than finished Li-ion packs (8507.60.01 00 at 0% base IGI)."
        ),
        (
            "Question 3 (Commercial Incoterm & IVA): Does Exicom intend to sell FOB/CIF to Mexican TowerCos (who act as Importer of Record) or import through a Mexican subsidiary/distributor?",
            "This determines whether 16% compounded import IVA is a recoverable input credit (via Mexican tax residency) or an unrecoverable cash/economic cost, and who holds DGN NOM-024 industrial exclusion responsibility."
        ),
    ]

    for q_idx, (q_txt, imp_txt) in enumerate(questions, start=21):
        c1 = ws.cell(row=q_idx, column=1, value=q_txt)
        c2 = ws.cell(row=q_idx, column=2, value=imp_txt)
        style_cell(c1, font=FONT_BOLD, fill=FILL_INPUT)
        style_cell(c2, font=FONT_BODY, fill=FILL_INPUT)
        ws.merge_cells(start_row=q_idx, start_column=2, end_row=q_idx, end_column=4)
        for cc in range(2, 5):
            ws.cell(row=q_idx, column=cc).border = THIN_BORDER
            ws.cell(row=q_idx, column=cc).fill = FILL_INPUT
        ws.row_dimensions[q_idx].height = calc_row_height([(q_txt, widths["A"]), (imp_txt, widths["B"] + widths["C"] + widths["D"])], min_h=34)


def verify_output(path):
    wb = openpyxl.load_workbook(path)
    expected_sheets = ["Start here", "Task 1 - Tower companies", "Task 2 - Import duty", "Task 3 - Recommendation", "Gaps and questions"]
    assert wb.sheetnames == expected_sheets, f"Unexpected sheets: {wb.sheetnames}"

    # Verify Task 1 integrity: 13 companies, 5 numeric counts, 8 strictly None blanks, zero PII/emails
    t1 = wb["Task 1 - Tower companies"]
    companies = [t1.cell(r, 1).value for r in range(5, 18)]
    counts = [t1.cell(r, 3).value for r in range(5, 18)]
    assert all(companies), "Missing company name in Task 1"
    assert sum(1 for c in counts if isinstance(c, (int, float))) == 5, f"Expected 5 numeric counts, got {counts}"
    assert sum(1 for c in counts if c is None) == 8, f"Expected 8 strictly blank counts, got {counts}"
    for r in range(5, 18):
        for c in range(1, 9):
            val = str(t1.cell(r, c).value or "")
            assert not re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}", val), f"PII email found at {r},{c}"
            assert "vertexaisearch.cloud.google.com" not in val, f"Redirect URL found at {r},{c}"

    # Verify Task 2: rows 5..10 populated, Row 13 reminder preserved untouched
    t2 = wb["Task 2 - Import duty"]
    assert "8507.60.01 00" in str(t2["A5"].value)
    assert "Reminder: the source must be Mexico's official published tariff schedule" in str(t2["A13"].value)

    # Verify Task 3: all 3 boxes populated
    t3 = wb["Task 3 - Recommendation"]
    assert "Mexico Telecom Partners" in str(t3["A5"].value)
    assert len(str(t3["A14"].value)) > 200
    assert len(str(t3["A23"].value)) > 150

    # Verify Gaps: rows 5..9 populated, A20 preserved, A21..A23 questions filled
    gaps_ws = wb["Gaps and questions"]
    for r in range(5, 10):
        assert all(gaps_ws.cell(r, c).value for c in range(1, 5)), f"Empty cell in Gaps row {r}"
    assert "If anything in the assignment was unclear" in str(gaps_ws["A20"].value)
    assert gaps_ws["A21"].value and gaps_ws["B21"].value

    print(f"[PASS] Completed workbook verified at {path}: 5 sheets preserved, 13 TowerCos (5 disclosed, 8 strict blanks), 6 Task 2 tariff rows, Task 3 half-page brief, 5 Task 4 gaps + 3 assignment questions.")


def main():
    wb = openpyxl.load_workbook(TEMPLATE_PATH)
    populate_task1(wb["Task 1 - Tower companies"])
    populate_task2(wb["Task 2 - Import duty"])
    populate_task3(wb["Task 3 - Recommendation"])
    populate_gaps(wb["Gaps and questions"])
    wb.save(OUTPUT_PATH)
    verify_output(OUTPUT_PATH)


if __name__ == "__main__":
    main()
