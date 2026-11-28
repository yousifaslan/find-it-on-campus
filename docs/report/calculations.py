# All numeric calculations for the report (FPA, COCOMO, NPV/ROI/payback, weighted decision matrix).
# Run: python3 docs/report/calculations.py  -> prints every step (copied into the report).

print("=== 1. FUNCTION POINT ANALYSIS (IFPUG) ===")
W = {"EI": (3, 4, 6), "EO": (4, 5, 7), "EQ": (3, 4, 6), "ILF": (7, 10, 15), "EIF": (5, 7, 10)}
L, A, H = 0, 1, 2
funcs = {
    "EI": [("Register user", A), ("Log in", L), ("Log out", L), ("Report lost/found item", H), ("Cancel report", L),
           ("Dismiss match", L), ("Submit claim", A), ("Decide claim (decision table)", H), ("Hand over item (code)", A),
           ("Mark notifications read", L), ("Run 30-day expiry", L)],
    "EO": [("Match notification", A), ("Claim decision + handover code", A), ("Office statistics dashboard", H), ("Match list with scores", A)],
    "EQ": [("Browse / search items", A), ("View item details", A), ("View my claims", L), ("View notifications", L),
           ("View pending claims queue", A), ("Get categories & locations", L)],
    "ILF": [("Users", L), ("Sessions", L), ("Items", A), ("Matches", L), ("Claims", A), ("Notifications", L)],
    "EIF": [],
}
names = ["Low", "Average", "High"]
UFP = 0
summary = []
for t, items in funcs.items():
    cnt = [0, 0, 0]
    for _, c in items:
        cnt[c] += 1
    sub = sum(cnt[i] * W[t][i] for i in range(3))
    UFP += sub
    summary.append((t, cnt, sub))
    for n, c in items:
        print(f"  {t:4} {n:34} {names[c]:8} {W[t][c]}")
print("\n  Type | Low x w | Avg x w | High x w | Total")
for t, cnt, sub in summary:
    print(f"  {t:4} | {cnt[0]} x {W[t][0]:2} | {cnt[1]} x {W[t][1]:2} | {cnt[2]} x {W[t][2]:2} | {sub}")
print(f"  UFP = {UFP}")
GSC = [("Data communications", 3), ("Distributed data processing", 1), ("Performance", 2), ("Heavily used configuration", 1),
       ("Transaction rate", 2), ("Online data entry", 5), ("End-user efficiency", 4), ("Online update", 4),
       ("Complex processing", 3), ("Reusability", 2), ("Installation ease", 3), ("Operational ease", 3),
       ("Multiple sites", 1), ("Facilitate change", 3)]
TDI = sum(v for _, v in GSC)
VAF = 0.65 + 0.01 * TDI
AFP = UFP * VAF
for n, v in GSC:
    print(f"  GSC {n:30} {v}")
print(f"  TDI = {TDI}   VAF = 0.65 + 0.01 x {TDI} = {VAF:.2f}   FP = {UFP} x {VAF:.2f} = {AFP:.2f}")

print("\n=== 2. COCOMO (Basic, organic mode) ===")
LOC = 1271  # measured non-blank lines of application code (without tests)
KLOC = LOC / 1000
a, b, c, d = 2.4, 1.05, 2.5, 0.38
E = a * KLOC ** b
D = c * E ** d
P = E / D
print(f"  KLOC = {LOC}/1000 = {KLOC:.3f}")
print(f"  KLOC^1.05 = {KLOC ** b:.4f}   E = 2.4 x {KLOC ** b:.4f} = {E:.2f} person-months")
print(f"  E^0.38 = {E ** d:.4f}   D = 2.5 x {E ** d:.4f} = {D:.2f} months")
print(f"  Staff = E / D = {E:.2f} / {D:.2f} = {P:.2f} persons")
print(f"  LOC per FP = {LOC} / {AFP:.2f} = {LOC / AFP:.2f}")
team_pm = 8 * 60 / 152
print(f"  Actual: 8 students x 60 h = 480 h = 480/152 = {team_pm:.2f} person-months")

print("\n=== 3. COST-BENEFIT, NPV, ROI, PAYBACK (TL) ===")
rate = 0.30
dev = 8 * 60 * 250      # 8 students x 60 h x 250 TL/h
setup = 1000 + 5000     # domain/SSL + staff training
hosting = 12 * 600
maint = 10 * 12 * 250
op = hosting + maint
items_year = 600
extra_return = items_year * (0.60 - 0.25)
b_items = extra_return * 800
b_staff = 1 * 250 * 250  # 1 h/day saved x 250 working days x 250 TL/h
b_student = items_year * 1 * 50
full_benefit = b_items + b_staff + b_student
adoption = [0.7, 0.9, 1.0]
print(f"  Development cost = 8 x 60 h x 250 TL = {dev:,}")
print(f"  Setup (domain/SSL 1,000 + training 5,000) = {setup:,}")
print(f"  Operating/year = hosting 12 x 600 = {hosting:,} + maintenance 10 h x 12 x 250 = {maint:,} -> {op:,}")
print(f"  Extra items returned/year = {items_year} x (0.60 - 0.25) = {extra_return:.0f}")
print(f"  Benefit items = {extra_return:.0f} x 800 = {b_items:,.0f}; staff = 1 x 250 x 250 = {b_staff:,}; students = {items_year} x 1 h x 50 = {b_student:,}")
print(f"  Full annual benefit = {full_benefit:,.0f}")
cf = [-(dev + setup)]
rows = [(0, 0, dev + setup, -(dev + setup))]
for y, ad in enumerate(adoption, 1):
    ben = full_benefit * ad
    rows.append((y, ben, op, ben - op))
    cf.append(ben - op)
npv = 0
cum = 0
print("  Year | Benefit | Cost | Net | DF | PV | Cumulative net")
payback = None
for y, ben, cost, net in rows:
    df = 1 / (1 + rate) ** y
    pv = net * df
    npv += pv
    prev = cum
    cum += net
    if payback is None and cum >= 0 and y > 0:
        payback = (y - 1) + (-prev) / net
    print(f"  {y} | {ben:,.0f} | {cost:,.0f} | {net:,.0f} | {df:.4f} | {pv:,.0f} | {cum:,.0f}")
tot_b = sum(r[1] for r in rows)
tot_c = sum(r[2] for r in rows)
roi = (tot_b - tot_c) / tot_c
print(f"  NPV @30% = {npv:,.0f}")
print(f"  ROI = ({tot_b:,.0f} - {tot_c:,.0f}) / {tot_c:,.0f} = {roi * 100:.1f}%")
print(f"  Payback = {payback:.2f} years = {payback * 12:.1f} months")

print("\n=== 4. WEIGHTED DECISION MATRIX ===")
crit = [("Development cost", 20), ("Delivery time", 20), ("Matching & verification", 20), ("Privacy / KVKK control", 15), ("Ease of access", 15), ("Maintainability", 10)]
alts = {"A1 Custom web app (Node.js + SQLite)": [4, 4, 5, 5, 5, 4], "A2 Native mobile app (Flutter + Firebase)": [2, 2, 5, 3, 3, 3],
        "A3 Commercial SaaS (e.g. Crowdfind, iLost)": [2, 5, 4, 2, 4, 2], "A4 Google Form + spreadsheet + WhatsApp": [5, 5, 1, 2, 3, 2]}
for n, s in alts.items():
    parts = " + ".join(f"{w}x{v}" for (_, w), v in zip(crit, s))
    tot = sum(w * v for (_, w), v in zip(crit, s))
    print(f"  {n}: {parts} = {tot} -> {tot / 100:.2f} / 5")
