# Nearby Stars in 3D

A 3D map of every known star, white dwarf and brown dwarf within 10 parsecs (32.6 light-years) of the Sun, shown where they are now, with a time slider to watch them move over 50,000 years either way. One HTML file that works offline.

Live: https://wzhang40.github.io/nearby-stars/ (or download `index.html` and open it in a browser).

- **One file, no dependencies.** Plain HTML, CSS and JavaScript, drawn on a 2D canvas (no WebGL), with the device's own fonts. Works in iPhone Lockdown Mode.
- **Private and safe by design.** A Content Security Policy lets only the page's own script and styles run, matched by SHA-256 fingerprint. The page loads nothing, sends nothing, saves nothing, and has no text input.
- **An authoritative catalogue.** The 10 parsec sample of Reylé et al. (2021), table A.1 as updated on VizieR in February 2023, built mostly on the European Space Agency's Gaia mission: 477 stars, white dwarfs and brown dwarfs in 354 systems, with 85 known planets.
- **Light on weak devices.** 477 dots take about 1 ms to draw on a desktop and about 5 ms with the processor slowed 6 times; the page draws only when something changes.

## How to use it

- **Turn** the map by dragging (or with the arrow keys after clicking it). **Zoom** with a pinch, the mouse wheel, the + and − buttons or keys. **Reset view** goes back to the start.
- **Tap a star**, or choose a system from the **Star system** list (sorted by distance), to see what it is, how far away it is, how fast it moves, and when it comes closest to the Sun.
- **Time:** move the slider, or press **Play** to run from the chosen time to 50,000 years from now. **Now** returns to the present.
- **Names** turns the labels on or off. By default the 10 nearest systems and those with a star of magnitude 3.5 or brighter are named, leaving out names that would overlap; a chosen system is always named.

The yellow dot is the Sun. The circles are 10, 20 and 30 light-years away in the plane of Earth's equator, the hour labels give the direction in right ascension, and N points to the north celestial pole. Colours show the kind of object: blue-white A and F stars, cream G stars like the Sun, orange K stars, red-orange M (red) dwarfs, pale blue white dwarfs and brown brown dwarfs. Sizes show the kind, not the true size.

## "Now" and relativity

We see every star by light that left it years ago: 4.2 years for Proxima Centauri, up to 38 years for the farthest objects here. The map moves each star along its measured motion for that light travel time plus the years since it was measured (2016 for most), so it shows where the stars are at this moment in the Sun's frame of reference, using the device's clock. For these stars the light-time correction moves no star by more than 0.03 light-years (Groombridge 1830, a fast star 30 light-years away); the dots would look the same without it. Relativity makes "now" at a distance depend on the observer's speed, but for frames moving at these stars' speeds (under 0.1% of the speed of light) the difference is a few days of motion, so "where the nearby stars are now" is a meaningful question with a clear answer at this scale.

## Limits

- **Which objects.** Only those in the catalogue: everything known within 10 parsecs as of 2023 (a few objects are listed out to 11.7 parsecs, inside the catalogue's uncertainty). More faint brown dwarfs are probably still to be found. Planets are counted, not drawn.
- **Time range.** 50,000 years either way, in steps of 100 years. Systems move in straight lines at their measured velocities; this leaves out the Galaxy's pull, close encounters, and orbits inside multiple systems (each system moves as one, with the velocity of its brightest object that has a measured radial velocity). Over this range those effects are small compared with the next two limits.
- **Unmeasured radial velocities.** 88 of the 354 systems (mostly faint red and brown dwarfs) have no measured speed toward or away from us. They are moved as if it were zero and drawn hollow when the time is not now; after 50,000 years they could be several light-years from where they are shown.
- **Stars from farther away.** Stars now beyond 10 parsecs are not included, so in the distant past and future the edge of the map empties instead of filling with newcomers. For example, Gliese 710, which will pass within about 0.2 light-years of the Sun in about 1.3 million years, is outside both the data and the time range.
- **Accuracy of distances.** Most distances come from Gaia and are good to better than 0.1%; some brown dwarfs measured from the ground are uncertain by up to a quarter.
- **Names.** Systems are named by their best-known names where the catalogue has them; 20 well-known names (such as Sirius and Lalande 21185) were added by hand in `tools/build.py`, and Greek letters are spelled out.

## What has been checked

| What | How | Result |
| --- | --- | --- |
| The data file is the official catalogue | All 5,058 compared values (position, epoch, parallax, proper motion, radial velocity, G and V magnitudes) of the 562 rows of the GitHub copy compared with the VizieR table J/A+A/650/A201, read from the VizieR mirror at vizier.idia.ac.za, on 16 December 2026 | All equal |
| The page's numbers are the data file's | `npm test`, every number of every object | Passes |
| Velocities | `npm test`: compared with a second, independently written calculation | Agree to 1 part in 10,000 |
| Distances and closest approaches | `npm test`: Proxima Centauri, Barnard's Star and Sirius distances; closest approaches of Alpha Centauri, Barnard's Star and Ross 248 against published studies (`tests/spot-checks.json`) | Within the stated tolerances |
| The tests catch mistakes | Five faults put in on purpose (sign of the northward motion, no light-time correction, wrong leading star, wrong parsec length, plus the README's numbers) | All five caught |
| Safety rules | `npm test`: page-check, the policy, no network, storage, WebGL or HTML from text | Passes |
| Behaviour in browsers | `npm run test:browser`: no errors or requests, Sun drawn, list, tapping, slider, Play, drag, zoom, drawing time | Passes in Chromium (Chrome for Testing) on this project's test computer, and in Chromium, Firefox and WebKit on GitHub (16 December 2026) |
| The live page | GitHub workflow: the page at wzhang40.github.io is byte-for-byte the committed `index.html` | Matches (16 December 2026) |
| On real phones | Not yet tested by hand | Expected to work: 2D canvas only, and the tests' 6-times slowed drawing takes about 5 ms a frame |

## Files

- `index.html`: the whole page. Its data block is written by `tools/build.py`.
- `sources/10pc-sample.csv`: the catalogue, with its fingerprint and origin in `sources/README.md`.
- `tools/build.py`: writes the data into the page (Python standard library only). See `tools/README.md`.
- `tests/`: `page.test.mjs` and `physics.test.mjs` (Node only), `browser.test.mjs` (Playwright), `spot-checks.json` (published values), and `page-check.mjs` (copied from [workbench](https://github.com/wzhang40/workbench) tools/page-check at commit 062ded3).
- `TUTORIAL.md`: how it works, step by step. `SECURITY.md`: the threat model. `DECISIONS.md` and `LESSONS.md`.

To run the tests: `npm test`, and `npm ci && npx playwright install && npm run test:browser` for the browsers.

## Credits and licence

Star data: C. Reylé, K. Jardine, P. Fouqué, J. A. Caballero, R. L. Smart and A. Sozzetti, "The 10 parsec sample in the Gaia era", *Astronomy & Astrophysics* 650, A201 (2021), [doi:10.1051/0004-6361/202140985](https://doi.org/10.1051/0004-6361/202140985); catalogue J/A+A/650/A201 at CDS, Strasbourg. The article is open access under the Creative Commons Attribution 4.0 licence. Most astrometry is from the European Space Agency mission Gaia (ESA/Gaia/DPAC). Published values used in the tests are cited in `tests/spot-checks.json`.

The code is under the MIT licence (see `LICENSE`). This describes the sources' terms as understood; it is not legal advice.
