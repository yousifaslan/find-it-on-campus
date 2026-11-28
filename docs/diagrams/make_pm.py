# PERT / CPM calculation + PERT chart (Graphviz) + Gantt chart (PlantUML) from ONE task list.
# te = (o + 4m + p) / 6     variance = ((p - o) / 6)^2
import datetime as dt
START = dt.date(2026, 11, 2)
tasks = [  # id, name, predecessors, optimistic, most likely, pessimistic (days)
    ("A", "Project planning & team setup", [], 1, 2, 3),
    ("B", "Fact-finding (survey, interview)", ["A"], 3, 4, 7),
    ("C", "Literature & market review", ["A"], 3, 5, 7),
    ("D", "Requirements analysis", ["B"], 2, 3, 4),
    ("E", "Analysis models", ["D"], 3, 4, 6),
    ("F", "Architecture & alternatives", ["C", "D"], 2, 3, 5),
    ("G", "Software design (UML)", ["E", "F"], 3, 4, 5),
    ("H", "Database & backend", ["G"], 4, 6, 9),
    ("I", "Frontend screens", ["G"], 4, 5, 8),
    ("J", "Feasibility & value analysis", ["F"], 2, 3, 4),
    ("K", "Testing", ["H", "I"], 2, 3, 5),
    ("L", "Report, slides, video", ["J", "K"], 3, 4, 6),
    ("M", "Presentation", ["L"], 1, 1, 1),
]
T = {t[0]: dict(name=t[1], pred=t[2], o=t[3], m=t[4], p=t[5]) for t in tasks}
for k, t in T.items():
    t["te"] = (t["o"] + 4 * t["m"] + t["p"]) / 6
    t["var"] = round(((t["p"] - t["o"]) / 6) ** 2, 3)
order = [t[0] for t in tasks]
for k in order:  # forward pass
    t = T[k]
    t["ES"] = max([T[p]["EF"] for p in t["pred"]], default=0)
    t["EF"] = t["ES"] + t["te"]
end = max(t["EF"] for t in T.values())
for k in reversed(order):  # backward pass
    t = T[k]
    succ = [s for s in order if k in T[s]["pred"]]
    t["LF"] = min([T[s]["LS"] for s in succ], default=end)
    t["LS"] = t["LF"] - t["te"]
    t["slack"] = abs(round(t["LS"] - t["ES"], 6)) if abs(t["LS"] - t["ES"]) > 1e-6 else 0.0
for t in T.values():
    for key in ("ES", "EF", "LS", "LF"):
        t[key] = round(t[key], 9) + 0.0
crit = [k for k in order if abs(T[k]["slack"]) < 1e-6]
var_cp = sum(T[k]["var"] for k in crit)

# ---- table for the report ----
lines = ["| Task | Activity | Pred. | o | m | p | te | Var | ES | EF | LS | LF | Slack | Critical |", "|" + "---|" * 14]
for k in order:
    t = T[k]
    lines.append(f"| {k} | {t['name']} | {','.join(t['pred']) or '—'} | {t['o']} | {t['m']} | {t['p']} | {t['te']:.2f} | {t['var']:.3f} | {t['ES']:.2f} | {t['EF']:.2f} | {t['LS']:.2f} | {t['LF']:.2f} | {t['slack']:.2f} | {'YES' if k in crit else ''} |")
lines.append(f"\nCritical path: {' → '.join(crit)}  |  Expected duration: {end:.2f} days  |  Variance: {var_cp:.3f}  |  Std dev: {var_cp ** 0.5:.2f} days")
open("../pert_table.md", "w").write("\n".join(lines) + "\n")

# ---- PERT chart (activity-on-node) ----
g = ['digraph PERT {', 'label="PERT Chart (Activity-on-Node) — critical path in red"; labelloc=t; fontsize=18; fontname="Helvetica-Bold";',
     'rankdir=LR; nodesep=0.4; ranksep=0.6; node [shape=plaintext, fontname="Helvetica", fontsize=10]; edge [color="#3b4a6b"];']
g.append('Start [shape=circle, style=filled, fillcolor="#e3e9ff", label="Start"]; End [shape=doublecircle, style=filled, fillcolor="#e3e9ff", label="End"];')
for k in order:
    t = T[k]
    c = "#e0563b" if k in crit else "#3b4a6b"
    bg = "#fdecea" if k in crit else "#ffffff"
    g.append(f'''{k} [label=<<table border="2" cellborder="1" cellspacing="0" color="{c}" bgcolor="{bg}">
<tr><td>ES {t['ES']:.1f}</td><td><b>{k}</b></td><td>EF {t['EF']:.1f}</td></tr>
<tr><td colspan="3">{t['name'].replace('&', '&amp;')}</td></tr>
<tr><td>LS {t['LS']:.1f}</td><td>te {t['te']:.2f}</td><td>LF {t['LF']:.1f}</td></tr>
<tr><td colspan="3">slack {t['slack']:.1f}</td></tr></table>>];''')
for k in order:
    preds = T[k]["pred"] or ["Start"]
    for p in preds:
        red = p in crit + ["Start"] and k in crit
        g.append(f'{p} -> {k} [color="{"#e0563b" if red else "#3b4a6b"}", penwidth={3 if red else 1}];')
for k in order:
    if not any(k in T[s]["pred"] for s in order):
        g.append(f'{k} -> End [color="#e0563b", penwidth=3];')
g.append("}")
open("05-03-pert.dot", "w").write("\n".join(g))

# ---- Gantt (PlantUML) ----
import math
gl = ["@startgantt", "!include _style.iuml", "title Gantt Chart — Find It On Campus (Nov 2 – Dec 6, 2026)",
      f"Project starts {START.isoformat()}", "printscale daily zoom 2", "saturday are open", "sunday are open"]
for k in order:
    t = T[k]
    s = START + dt.timedelta(days=math.ceil(t["ES"] - 1e-9))
    d = max(1, math.ceil(t["EF"] - 1e-9) - math.ceil(t["ES"] - 1e-9))
    gl.append(f"[{k}. {t['name']}] as [{k}] starts {s.isoformat()} and lasts {d} days")
    gl.append(f"[{k}] is colored in {'#e0563b' if k in crit else '#7b95f0'}")
gl.append(f"[Final submission] happens 2026-12-06")
gl.append("legend\n red = critical path task  ·  blue = task with slack\nendlegend")
gl.append("@endgantt")
open("05-02-gantt.puml", "w").write("\n".join(gl) + "\n")
print(open("../pert_table.md").read())
