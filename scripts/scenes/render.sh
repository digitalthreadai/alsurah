#!/usr/bin/env bash
# Renders the three places in both shapes and packs them into public/worlds. Takes about an hour on four cores.
# Needs Python 3.13 with: pip install bpy numpy pillow
set -euo pipefail
cd "$(dirname "$0")"; PY="${PYTHON:-python3}"
$PY library.py plan=1; node spines.cjs
for shape in ${SHAPES:-tall wide}; do
  [ "$shape" = tall ] && size="w=1200 h=2000" || size="w=1840 h=1380"
  for scene in ${SCENES:-library lamps dome}; do
    $PY $scene.py mode=id $size q=.5 tag=$scene-$shape
    for lit in 1 0; do $PY $scene.py lit=$lit $size spp=48 q=.9 tag=$scene-$shape; done
    $PY pack.py $scene $shape
  done
done
