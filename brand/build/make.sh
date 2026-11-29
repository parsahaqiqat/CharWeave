#!/usr/bin/env bash
# Rebuilds the whole CharWeave kit from its sources. Run from Git Bash:
#   bash brand/build/make.sh
# Needs Python (shapely, fontTools, uharfbuzz, segno, Pillow), Node with Playwright and Chrome, and ffmpeg.
# Then: node brand/build/load.mjs (Specimen), python brand/build/dropin.py (the repo, on a branch).
set -euo pipefail
cd "$(dirname "$0")"
python logo.py             # logo/, icons/app/: outlined logo files, the symbol, app and web icons
node render.mjs jobs/logo.json
python logo.py ico         # icons/app/favicon.ico from the rendered PNGs
python tokens.py           # tokens/: DTCG files, the drop-in chartaab.css and manifest.json, contrast.txt
python icons.py            # icons/: 74 icons, the sprite, icons.tsx, the lucide map, the preview
node render.mjs jobs/icons.json
python art.py              # art/, github/: the sign-in panel, the social preview, README headers
node render.mjs jobs/art.json
python screens.py          # screens/html/: the redesigned screens
node capture.mjs build/jobs/screens.json
python motion.py           # motion/: the weave, the loader, motion-spec.json
node frames.mjs build/jobs/motion.json
python kit.py              # manifests for screens, the UI stylesheet, fonts
python guide.py            # guidelines/: the Specimen pages
echo "done"
