# Generates the fishbone (Ishikawa) diagram as a Graphviz file with fixed positions (render with: neato -n2).
problem = "Lost items are rarely\nreturned to their\nowners on campus"
bones = {
    "PEOPLE": ["Students don't know where to report", "Finders keep items or leave them", "Staff cannot verify the real owner"],
    "PROCESS": ["Paper logbook at security desk", "No matching of lost vs found", "No ownership check procedure"],
    "TECHNOLOGY": ["No central lost & found system", "Posts scattered in WhatsApp/Instagram", "No automatic notifications"],
    "COMMUNICATION": ["Posts get buried in group chats", "Finder never hears the result", "Security points don't share info"],
    "POLICY": ["No rule for unclaimed items", "No extra check for high-value items", "KVKK worries about sharing personal data"],
    "ENVIRONMENT": ["Large campus, many buildings", "High daily student traffic", "Items found in many different places"],
}
out = ['digraph Fishbone {', 'graph [splines=line, bgcolor=white, label="Fishbone (Cause-and-Effect) Diagram", labelloc=t, fontname="Helvetica-Bold", fontsize=20];',
       'node [fontname="Helvetica", fontsize=11];', 'edge [arrowhead=none, color="#3b4a6b", penwidth=2];']
def pt(name, x, y):
    out.append(f'{name} [shape=point, width=0.01, pos="{x},{y}!"];')
# spine
pt("s0", 0, 0); pt("s1", 1230, 0)
out.append('s0 -> s1 [penwidth=4];')
out.append(f'head [shape=box, style="rounded,filled", fillcolor="#fdecea", color="#e0563b", penwidth=2, fontsize=13, label="{problem.replace(chr(10), "\\n")}", pos="1340,0!", width=2.0, height=1.1];')
out.append('s1 -> head [penwidth=4, arrowhead=normal];')
names = list(bones)
xs = [330, 720, 1110]
for i, cat in enumerate(names):
    top = i < 3
    x = xs[i % 3]
    sign = 1 if top else -1
    bx, by = x - 230, sign * 330
    a, b = f"b{i}a", f"b{i}b"
    pt(a, x, 0); pt(b, bx, by)
    out.append(f'{a} -> {b};')
    out.append(f'c{i} [shape=box, style="filled", fillcolor="#e3e9ff", color="#2f5bea", fontname="Helvetica-Bold", fontsize=12, label="{cat}", pos="{bx},{by + sign*28}!"];')
    for j, cause in enumerate(bones[cat]):
        t = (j + 1) / 4
        cx, cy = x - 230 * t, sign * 330 * t
        p, q = f"r{i}{j}a", f"r{i}{j}b"
        pt(p, cx, cy); pt(q, cx - 40, cy)
        out.append(f'{p} -> {q} [penwidth=1, color="#8a94a8"];')
        out.append(f'l{i}{j} [shape=plaintext, fontsize=10.5, label="{cause}", pos="{cx - 45 - len(cause)*2.6},{cy}!"];')
out.append('}')
open('06-00-fishbone.dot', 'w').write("\n".join(out))
print("written")
