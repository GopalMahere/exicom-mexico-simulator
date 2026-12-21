# EXICOM | MEXICO MARKET ENTRY SIMULATOR
**Critical Power Solutions – Latin America Market Expansion**

> *"Developed an interactive Mexico Market Entry & Supply Chain Decision Simulator to evaluate TowerCo opportunities, import economics, alternative sourcing strategies and break-even feasibility for Exicom's Latin American expansion."*

---

## Live Interactive Demo (GitHub Pages)
* **[EXICOM | Mexico Market Entry Simulator](https://gopalmahere.github.io/exicom-mexico-simulator/)** *(once GitHub Pages is enabled on branch `main` / root)*
* **Repository:** [github.com/GopalMahere/exicom-mexico-simulator](https://github.com/GopalMahere/exicom-mexico-simulator)

---

## Application Modules (Mapped to `BD_Assignment_Critical_Power_LATAM.xlsx`)
1. **Executive Dashboard:** Live KPIs, definition-separated TowerCo visuals, India vs. Mexico unit cost comparison, landed cost composition, and break-even analysis.
2. **Mexico TowerCo Research Database (Task 1):** 13 verified Mexican infrastructure operators classified by business model (`Pure-Play Commercial TowerCo`, `Diversified Tower + Fiber / DAS`, `Tower Developer / CFE Partner`, `State Utility Telecom Network`) and metric definition (`sites` vs `towers` vs `state utility LTE towers`) so incompatible counts are never blindly combined (`5,190` commercial tower floors separated from `33,609` broad sites and `5,229` state CFE LTE towers; 8 undisclosed counts left blank). Full CRUD, search/filter/sort, multi-company comparison, and CSV import/export.
3. **Mexican Import Duty & Tariff Calculator (Task 2):** Official TIGIE/SNICE/DOF classifications under HS `8507.60` (`8507.60.01 00` at 0% base IGI), cross-checked against Mexico's **Dec 29, 2025**, **Apr 23, 2026** (185 tariff lines + PROSEC Art. 5), and **Oct 13, 2026** DOF decrees, plus explicit **Anexo 2.4.1 NOM regulatory flags** (*NOM-024-SCFI-2013 "Únicamente: De uso doméstico"* industrial non-subjection requirements, UN3480/UN38.3, and IFT/NOM-001/019 flags) and contrasting component codes (`8507.90.01`, `8537.10.99`, `8538.10.01`, `7326.90.99` 35% steel enclosure risk, `8504.40.06/.99`).
4. **Landed Cost Calculator:** Configurable valuation basis (Statutory CIF vs. FOB), Ocean vs. Air DG freight, IGI, DTA (`0.8%` Art. 49 LFD), compounded 16% IVA, VAT recoverability toggle, customs cash-flow requirement, and step-by-step auditable formulas.
5. **Supply Chain Strategy Simulator:** Model A (Manufacture in India & export finished packs) vs. Model B (Import Chinese cells/BMS/enclosures & assemble locally in Mexico) with component-level HS duties and USMCA rules-of-origin compliance flags.
6. **Break-Even & Financial Feasibility Simulator:** Low/Medium/High demand presets, CapEx payback, mathematically guarded break-even volume, and 5-driver sensitivity tornado analysis.
7. **Prioritisation, Task 3 Recommendation & Task 4 Gap Log:** Editable 5-criterion weighted scoring matrix, live Task 3 half-page executive brief, 4-column Task 4 research gap log, and printable executive report (`Ctrl+P` / Print Report button).

## How to Run Locally
- **Option 1 (Direct Browser Open):** Double-click `index.html` in Windows Explorer (`file:///.../index.html`). All charts, calculations, CSV exports, and `localStorage` persistence work offline with zero external CDN dependencies.
- **Option 2 (Local HTTP Server):**
  ```powershell
  cd C:\Users\adity\.gemini\antigravity\scratch\exicom-mexico-simulator
  python -m http.server 8080
  ```
  Then open `http://localhost:8080` in your browser.

## Verification
```powershell
python tests/verify_simulator.py
```
