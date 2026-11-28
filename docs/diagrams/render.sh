#!/bin/sh
# Renders every diagram in docs/diagrams/src to docs/diagrams/png
cd "$(dirname "$0")/src" || exit 1
python3 -I ../make_pm.py >/dev/null
python3 -I ../make_fishbone.py >/dev/null
plantuml -tpng -o ../png ./*.puml
for f in 05-01-wbs 06-04-dfd-context 06-05-dfd-level0 06-06-dfd-level1-claims 05-03-pert 08-01-architecture; do dot -Tpng -Gdpi=150 "$f.dot" -o "../png/$f.png"; done
neato -n2 -Tpng -Gdpi=150 06-00-fishbone.dot -o ../png/06-00-fishbone.png
echo "Rendered: $(ls ../png | wc -l) diagrams"
