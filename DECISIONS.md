# Decisions

Major decisions in this project, newest last. Small, obvious choices don't need an entry. Principles: https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md

## D1. Catalogue: the 10 parsec sample (Reylé et al. 2021), all 477 objects (16 December 2026)

- **Context:** The request: a 3D map of the nearest stars, with a number of stars that runs smoothly and won't crash a weak phone, from an authoritative source.
- **Options:** (a) RECONS's 100 nearest systems (about 6.5 parsecs; a web table with no stated licence); (b) the 10 parsec sample (Reylé et al. 2021, updated 2023), the published census within 10 parsecs, mostly from Gaia, CC BY 4.0; (c) the Gaia Catalogue of Nearby Stars (331,000 objects to 100 parsecs; far too many dots and not complete for faint ones); (d) the HYG database (CC BY-SA, a share-alike licence that doesn't fit MIT cleanly).
- **Decision:** (b), every star, white dwarf and brown dwarf in it: 477 objects in 354 systems. 477 dots are light for a 2D canvas, and the sample is complete enough to show what our neighbourhood is really like (mostly red dwarfs). The official hosts weren't reachable from the build computer; the GitHub copy used was checked value by value against the VizieR table (sources/README.md).
- **Trade-offs:** 10 parsecs is a small region; bright landmarks such as Arcturus (37 ly) are outside it.

## D2. 2D canvas with a simple perspective, not WebGL (16 December 2026)

- **Context:** The principles rule out WebGL (off in iPhone Lockdown Mode). The map must turn smoothly on weak phones.
- **Options:** WebGL; SVG with one element per star; 2D canvas.
- **Decision:** 2D canvas, the same choice as celestial-globe. Points are turned and drawn with perspective, sorted far to near; a frame takes about 1 ms (5 ms with the processor slowed 6 times).
- **Trade-offs:** No lighting or depth buffer, which dots don't need.

## D3. Show positions "now", including the light travel time (16 December 2026)

- **Context:** The request asked for positions "as of now", and whether that makes sense in relativity.
- **Options:** (a) the catalogue positions at their epochs (mostly 2016); (b) moved to today's date; (c) moved to today and by the light travel time, i.e. where the stars are now, not where their light shows them.
- **Decision:** (c), using the device's clock. It costs one term in one line. The effect is at most 0.03 light-years, so the README and page explain it rather than offering a switch. Relativity of simultaneity changes it by far less (speeds under 0.1% of light speed).
- **Trade-offs:** None visible; it makes the page's claim of "now" true.

## D4. Time slider: straight-line motion, ±50,000 years, systems move as one (16 December 2026)

- **Context:** The request: add time if positions at other times can be got easily and reliably, else keep a snapshot.
- **Options:** (a) snapshot only; (b) straight-line motion from proper motion, parallax and radial velocity, over a limited range; (c) integrate orbits in the Galaxy's gravity (much more code, and not more accurate at this range given the missing radial velocities).
- **Decision:** (b), over ±50,000 years. The tests show it reproduces published closest approaches (Alpha Centauri, Barnard's Star, Ross 248). Each system moves with the velocity of its brightest object that has a measured radial velocity, so pairs don't fly apart from their orbital motion. Systems without a radial velocity (88 of 354) are moved with zero radial speed and drawn hollow away from "now".
- **Trade-offs:** The edge of the map empties away from "now" (stars from beyond 10 parsecs are missing), and hollow systems can be several light-years off at the ends. The README and page say so.

## D5. Tests in three browser engines, physics checked independently (16 December 2026)

- **Context:** Positions and motions must be checked by something other than the page's own code.
- **Decision:** `tests/physics.test.mjs` runs the page's physics in Node and compares it with a second calculation written differently, and with published values typed into `tests/spot-checks.json`. `tests/page.test.mjs` checks every number against the source file. Playwright 1.63.0 drives Chromium, Firefox and WebKit, as in the other projects.
- **Trade-offs:** Firefox and WebKit couldn't be downloaded on this project's test computer; they run on GitHub.
