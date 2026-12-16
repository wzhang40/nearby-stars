# Notes for Claude

This project follows https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md (the `safe-dev-principles` skill). In order of priority: safety, the core function, simplicity, portability. MIT licence. Discuss proposed directions briefly before building, and record decisions in DECISIONS.md and lessons in LESSONS.md.

## This project

- **What it is:** a one-file web page with a 3D map of every known star, white dwarf and brown dwarf within 10 parsecs of the Sun (the 10 parsec sample, Reylé et al. 2021), shown where they are now, with a ±50,000-year time slider. Live at https://wzhang40.github.io/nearby-stars/
- **Files:**
  - `index.html`: the whole page; its data block is written by `tools/build.py`
  - `sources/10pc-sample.csv`: the catalogue (fingerprint and origin in `sources/README.md`)
  - `tests/page.test.mjs`: safety rules, data against the source, README facts, tutorial excerpts (Node only)
  - `tests/physics.test.mjs`: velocities against a second calculation, distances and closest approaches against `tests/spot-checks.json`
  - `tests/browser.test.mjs`: real browsers (Playwright)
  - `tests/page-check.mjs`: copied from workbench/tools/page-check at commit 062ded3 (14 December 2026)
- **Where to test:** on this project's own test computer and on GitHub's (read results through GitHub's REST API). Don't use the person's own computers or browsers. Locally, `CHROMIUM_PATH=$(which google-chrome) ENGINES=chromium npm run test:browser` if Playwright's browsers can't be downloaded.
- **Before every commit:** `python3 tools/build.py --check`, `npm test`, and `npm run test:browser` in every engine available. After editing the script or style block, run `node tests/page-check.mjs index.html --fix-fingerprints`. After any edit to `index.html`, update TUTORIAL.md's line numbers and excerpts.
- **Must stay true:**
  - The data is exactly the source file's (rounded as in `tools/build.py`); names added by hand are only those in `KNOWN_NAMES`.
  - 2D canvas only (no WebGL); nothing loaded, sent or saved; no HTML from text.
  - The README's counts (477 objects, 354 systems, 85 planets), time limit and "What has been checked" table match the code and what has actually been run.
