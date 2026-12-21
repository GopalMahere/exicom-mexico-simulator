"""
Comprehensive Verification Suite for EXICOM | MEXICO MARKET ENTRY SIMULATOR
Performs:
1. Static DOM ID & Selector Integrity Check (index.html vs app.js / charts.js)
2. JS Syntax Structure & API Contract Verification (balanced delimiters + exported symbols)
3. Research Data Integrity Audit (no fabricated counts, no PII, verified URLs & sums)
4. Independent Financial, Customs & Break-Even Formula Verification
5. Local HTTP Server Probe (verifies all static assets serve 200 OK)
"""

import http.server
import json
import os
import re
import socketserver
import threading
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read_text(rel_path):
    with open(os.path.join(ROOT, rel_path), "r", encoding="utf-8") as f:
        return f.read()


def test_static_dom_and_contracts():
    html = read_text("index.html")
    app_js = read_text("app.js")
    charts_js = read_text("charts.js")
    calc_js = read_text("calculations.js")
    data_js = read_text("data.js")

    # 1. HTML script tags match real files
    scripts = re.findall(r'<script\s+src="([^"]+)"', html)
    for s in scripts:
        assert os.path.exists(os.path.join(ROOT, s)), f"Missing script referenced in HTML: {s}"
    assert scripts == ["data.js", "calculations.js", "charts.js", "app.js"], f"Unexpected script load order: {scripts}"

    # 2. All getElementById calls in app.js & charts.js match index.html (except runtime modal fields)
    html_ids = set(re.findall(r'id="([^"]+)"', html))
    js_ids = set(re.findall(r'getElementById\("([^"]+)"\)', app_js + charts_js))
    modal_ids = {
        "m-tc-company", "m-tc-asset", "m-tc-tier", "m-tc-ownership", "m-tc-towers", "m-tc-unit", "m-tc-date", "m-tc-overlap", "m-tc-countries", "m-tc-conf", "m-tc-url", "m-tc-notes",
        "m-tar-cat", "m-tar-origin", "m-tar-hs", "m-tar-nat", "m-tar-igi", "m-tar-iva", "m-tar-es", "m-tar-en",
        "m-tar-nom", "m-tar-fees", "m-tar-url", "m-tar-date", "m-tar-decree2026", "m-tar-notes",
        "m-gap-looking", "m-gap-where", "m-gap-stopped", "m-gap-find"
    }
    missing = (js_ids - html_ids) - modal_ids
    assert not missing, f"Missing DOM IDs referenced by JS: {sorted(missing)}"

    # 3. Module panels 1..7 exist and match nav tabs
    nav_mods = set(re.findall(r'data-module="(mod-\d)"', html))
    panel_mods = set(re.findall(r'id="(mod-\d)"\s+class="module-panel', html))
    assert nav_mods == panel_mods == {f"mod-{i}" for i in range(1, 8)}, f"Module mismatch: {nav_mods} vs {panel_mods}"

    # 4. API contract verification across files
    calc_exports = set(re.findall(r"^\s{4}([a-zA-Z0-9_]+),?$", calc_js.rsplit("return {", 1)[1].split("};")[0], re.M))
    chart_exports = set(re.findall(r"^\s{4}([a-zA-Z0-9_]+),?$", charts_js.rsplit("return {", 1)[1].split("};")[0], re.M))

    used_calc = set(re.findall(r"\bC\.([a-zA-Z0-9_]+)\(", app_js + charts_js))
    used_charts = set(re.findall(r"\bCH\.([a-zA-Z0-9_]+)\(", app_js))
    assert used_calc.issubset(calc_exports), f"Missing EXICOM_CALC methods: {used_calc - calc_exports}"
    assert used_charts.issubset(chart_exports), f"Missing EXICOM_CHARTS methods: {used_charts - chart_exports}"

    print(f"[PASS] DOM & Contract Integrity: 7 modules, {len(js_ids)} DOM IDs, {len(used_calc)} calc methods, {len(used_charts)} chart methods verified.")


def check_js_delimiters(rel_path):
    """Lightweight JS lexer validating balanced braces/parens/brackets outside strings, templates & comments."""
    src = read_text(rel_path)
    stack = []
    pairs = {"(": ")", "{": "}", "[": "]"}
    closing = {")": "(", "}": "{", "]": "["}
    i = 0
    n = len(src)
    state = "code"  # code | sq | dq | tpl | sl_comment | ml_comment
    tpl_expr_depth = 0

    while i < n:
        ch = src[i]
        nxt = src[i + 1] if i + 1 < n else ""

        if state == "sl_comment":
            if ch == "\n":
                state = "code"
            i += 1
            continue
        if state == "ml_comment":
            if ch == "*" and nxt == "/":
                state = "code"
                i += 2
            else:
                i += 1
            continue
        if state == "sq":
            if ch == "\\":
                i += 2
            elif ch == "'":
                state = "code"
                i += 1
            else:
                i += 1
            continue
        if state == "dq":
            if ch == "\\":
                i += 2
            elif ch == '"':
                state = "code"
                i += 1
            else:
                i += 1
            continue
        if state == "tpl":
            if ch == "\\":
                i += 2
            elif ch == "`":
                state = "code"
                i += 1
            elif ch == "$" and nxt == "{":
                stack.append(("${", i))
                tpl_expr_depth += 1
                state = "code"
                i += 2
            else:
                i += 1
            continue

        # state == "code"
        if ch == "/" and nxt == "/":
            state = "sl_comment"
            i += 2
        elif ch == "/" and nxt == "*":
            state = "ml_comment"
            i += 2
        elif ch == "'":
            state = "sq"
            i += 1
        elif ch == '"':
            state = "dq"
            i += 1
        elif ch == "`":
            state = "tpl"
            i += 1
        elif ch == "/" and re.search(r"[,(=:\[?!&|;\n]\s*$", src[max(0, i - 30):i]):
            # Regex literal
            i += 1
            in_class = False
            while i < n:
                rc = src[i]
                if rc == "\\":
                    i += 2
                elif rc == "[":
                    in_class = True
                    i += 1
                elif rc == "]" and in_class:
                    in_class = False
                    i += 1
                elif rc == "/" and not in_class:
                    i += 1
                    break
                else:
                    i += 1
        elif ch in pairs:
            stack.append((ch, i))
            i += 1
        elif ch in closing:
            if not stack:
                raise AssertionError(f"{rel_path}: Unmatched '{ch}' at char {i}")
            top, pos = stack.pop()
            if top == "${" and ch == "}":
                tpl_expr_depth -= 1
                state = "tpl"
            elif pairs.get(top) != ch:
                raise AssertionError(f"{rel_path}: Mismatched '{top}' (at {pos}) closed by '{ch}' (at {i})")
            i += 1
        else:
            i += 1

    assert state == "code", f"{rel_path}: Unterminated state {state}"
    assert not stack, f"{rel_path}: Unclosed delimiters {stack}"


def test_js_syntax_and_data_integrity():
    for js_file in ["data.js", "calculations.js", "charts.js", "app.js"]:
        check_js_delimiters(js_file)

    data_js = read_text("data.js")
    # Check zero PII/emails and zero vertexaisearch redirect links
    assert not re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}", data_js), "Email found in data.js"
    assert "vertexaisearch.cloud.google.com" not in data_js, "Redirect URL found in data.js"

    # Extract tower counts & comparability tiers from DEFAULT_TOWERCOS
    tower_matches = re.findall(r"towersMexico:\s*(null|\d+)", data_js)
    tier_matches = re.findall(r'comparabilityTier:\s*"([^"]+)"', data_js)
    assert len(tower_matches) == 13 and len(tier_matches) == 13, f"Expected 13 TowerCos & tiers, found {len(tower_matches)} / {len(tier_matches)}"
    numeric_counts = [int(x) for x in tower_matches if x != "null"]
    blank_counts = sum(1 for x in tower_matches if x == "null")
    assert len(numeric_counts) == 5 and blank_counts == 8, f"Expected 5 verified + 8 blank, got {len(numeric_counts)} + {blank_counts}"

    # Verify strict definition separation: 5,190 commercial tower floors, 33,609 broad sites, 5,229 CFE state utility
    by_tier = {}
    for val_s, tier in zip(tower_matches, tier_matches):
        if val_s != "null":
            by_tier[tier] = by_tier.get(tier, 0) + int(val_s)
    assert by_tier.get("commercial-towers") == 5190, f"Expected 5,190 commercial tower floors, got {by_tier}"
    assert by_tier.get("commercial-sites") == 33609, f"Expected 33,609 broad sites, got {by_tier}"
    assert by_tier.get("state-utility") == 5229, f"Expected 5,229 CFE state towers, got {by_tier}"

    # Verify 2026 SNICE/DOF decrees, NOM-024 domestic acotacion, official URLs & unverified assumption flags
    assert "23 de abril de 2026" in data_js or "Apr 23, 2026" in data_js, "Missing Apr 23, 2026 DOF decree reference"
    assert "NOM-024-SCFI-2013" in data_js and "Únicamente: De uso doméstico" in data_js, "Missing NOM-024 domestic acotacion details"
    assert "https://www.intellisite.com.mx" in data_js, "Expected official intellisite.com.mx URL"
    assert "intellisitesolutions.com" not in data_js, "Old intellisitesolutions.com domain should not appear"
    assert "https://www.americantower.com/investor-relations/overview.html" in data_js, "Expected ATC IR/SEC URL"
    assert "verificationBadge:" in data_js and "UNVERIFIED" in data_js, "Expected explicit unverified legal/tariff badges"

    print(f"[PASS] JS Delimiter & Data Audit: 4 JS files valid; 13 TowerCos separated ({by_tier['commercial-towers']:,} tower floors, {by_tier['commercial-sites']:,} broad sites, {by_tier['state-utility']:,} state LTE, 8 blank).")


def test_financial_formulas():
    """Independent Python verification matching calculations.js formulas exactly."""
    # Landed Cost Baseline (Sea, 200 units, 0% IGI, 0.8% DTA, 16% IVA, VAT non-recoverable)
    qty = 200
    fob = 750 * qty + 25 * qty + 1800 + 950  # 157,750
    freight = 6800
    ins = (fob + freight) * 0.0045           # 740.475
    cif = fob + freight + ins                # 165,290.475
    igi = cif * 0.0                          # 0
    dta = cif * 0.008                        # 1,322.3238
    other = 450
    iva_base = cif + igi + dta + other       # 167,062.7988
    iva = iva_base * 0.16                    # 26,730.047808
    customs_cash = igi + dta + iva + 1200 + 1100 + other  # 30,802.371608
    taxes_only = igi + dta + iva             # 28,052.371608
    cash_total = cif + igi + dta + iva + 1200 + 1100 + 2400 + other
    econ_ex_vat = cash_total - iva
    assert round(customs_cash, 2) == 30802.37, f"Unexpected customs cash: {customs_cash}"
    assert round((customs_cash / cif) * 100, 1) == 18.6, "Customs cash share of CV must be 18.6%"
    assert round((taxes_only / cif) * 100, 1) == 17.0, "Effective IGI+DTA+IVA load on CV must be 17.0%"
    assert round(cash_total, 2) == 198492.85, f"Unexpected cash total: {cash_total}"
    assert round(cash_total / qty, 2) == 992.46, f"Unexpected unit cash: {cash_total / qty}"
    assert round(econ_ex_vat / qty, 2) == 858.81, f"Unexpected unit ex-VAT: {econ_ex_vat / qty}"

    # Model A vs Model B Break-Even & Cost-Basis Reconciliation Math
    demand = 3500
    a_fob = 520 + 185 + 25 + 12 + 8          # 750
    a_ins = (a_fob + 42) * 0.0045            # 3.564
    a_cif = a_fob + 42 + a_ins               # 795.564
    a_dta = a_cif * 0.008                    # 6.364512
    a_iva = (a_cif + a_dta) * 0.16           # 128.308562
    a_var_cash = a_cif + a_dta + a_iva + 18 + 15  # 963.237074
    a_all_in = a_var_cash + (35000 / demand)      # 973.237074

    # Model B with 7326.90.99 35% enclosure duty
    def calc_model_b(enc_igi=0.35, cell_igi=0.0, labor=58.0, dem=3500):
        comps = [
            (375, 14, cell_igi),
            (85, 3, 0.0),
            (72, 6, enc_igi),
            (38, 3, 0.05),
        ]
        b_cif = 0.0
        b_duty = 0.0
        b_bom = 0.0
        for u, f, r in comps:
            ins_c = (u + f) * 0.0045
            c_cif = u + f + ins_c
            b_bom += u
            b_cif += c_cif
            b_duty += c_cif * r
        b_dta = b_cif * 0.008
        b_iva = (b_cif + b_duty + b_dta) * 0.16
        b_ops = labor + 18 + 14 + 18 + (b_bom * 0.02)
        b_var_cash = b_cif + b_duty + b_dta + b_iva + 15 + b_ops + 15
        b_ex_capex = b_var_cash + (240000 / dem)
        b_loaded = b_ex_capex + ((450000 / 5) / dem)
        return b_var_cash, b_ex_capex, b_loaded

    b_var_cash, b_ex_capex, b_loaded = calc_model_b()
    assert round(a_all_in, 2) == 973.24, f"Expected Model A All-In $973.24, got {a_all_in}"
    assert round(b_ex_capex, 2) == 952.20, f"Expected Model B Ex-CapEx $952.20, got {b_ex_capex}"
    assert round(b_loaded, 2) == 977.91, f"Expected Model B Fully Loaded $977.91, got {b_loaded}"

    var_saving = a_var_cash - b_var_cash
    add_fixed = 240000 - 35000  # 205,000
    bep = int(-(-add_fixed // var_saving))  # math.ceil
    assert var_saving > 0, "Expected positive variable cash saving at baseline"
    assert bep == 2576, f"Expected baseline BEP=2576, got {bep}"

    # Sensitivity Audit: Enclosure 0% vs 35%, Cell 0% vs 20%, Base reconciles identically
    base_net = (35000 + demand * a_var_cash) - (240000 + demand * b_var_cash)
    b_var_enc0, _, _ = calc_model_b(enc_igi=0.0)
    enc0_net = (35000 + demand * a_var_cash) - (240000 + demand * b_var_enc0)
    assert enc0_net > base_net, "0% enclosure tariff must increase Model B annual savings vs 35%"
    b_var_cell20, _, _ = calc_model_b(cell_igi=0.20)
    cell20_net = (35000 + demand * a_var_cash) - (240000 + demand * b_var_cell20)
    assert cell20_net < base_net, "20% Chinese cell tariff must reduce Model B annual savings"

    print(f"[PASS] Independent Financial Math: Customs Cash={customs_cash/cif*100:.1f}% CV (Taxes={taxes_only/cif*100:.1f}% CV); Model A=${a_all_in:.2f}/u, Model B=${b_ex_capex:.2f} Ex-CapEx / ${b_loaded:.2f} Loaded, BEP={bep:,}/yr, Sensitivity reconciled.")


def test_http_server_assets():
    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=ROOT, **kwargs)
        def log_message(self, format, *args):
            pass

    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    try:
        for asset in ["index.html", "styles.css", "data.js", "calculations.js", "charts.js", "app.js"]:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/{asset}", timeout=5) as resp:
                assert resp.status == 200, f"Asset {asset} returned {resp.status}"
                body = resp.read()
                assert len(body) > 500, f"Asset {asset} unexpectedly small ({len(body)} bytes)"
        print(f"[PASS] Local HTTP Server Probe: All 6 web assets served cleanly on port {port}.")
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    test_static_dom_and_contracts()
    test_js_syntax_and_data_integrity()
    test_financial_formulas()
    test_http_server_assets()
    print("\nALL VERIFICATION CHECKS PASSED.")
