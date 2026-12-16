# How Nearby Stars in 3D works

This walks through `index.html` step by step: where the numbers come from, how a star's position "now" and at other times is worked out, how the 3D picture is drawn, and how to check and change it. You need only high-school geometry: vectors, sine and cosine. Line numbers are for the current `index.html`; `npm test` checks that every excerpt below is still at the line given.

## 1. The data

`sources/10pc-sample.csv` is the 10 parsec sample of Reylé et al. (2021): every star, white dwarf and brown dwarf known within 10 parsecs (32.6 light-years) of the Sun, and their known planets. For each object it gives:

- **Right ascension and declination** (RA, DEC): the direction on the sky, in degrees, like longitude and latitude on a globe.
- **Parallax**: how much the star seems to shift as Earth goes round the Sun, in milliarcseconds (thousandths of a second of arc). Distance in parsecs = 1000 / parallax. One parsec is 3.2616 light-years.
- **Proper motion** (PMRA, PMDEC): how fast the star moves across the sky, in milliarcseconds per year, east and north. PMRA already includes the factor cos(declination), as in the Gaia catalogue.
- **Radial velocity** (RV): how fast it moves toward us (negative) or away (positive), in km/s, measured from the Doppler shift of its light. Missing for 170 of the 477 objects (88 of 354 systems).
- **Epoch**: the year the position refers to (2016.0 for Gaia, 2000.0 for some bright stars from Hipparcos).

`tools/build.py` copies these numbers, slightly rounded, into the `SYSTEMS` list near the top of the script, one line per system: `[name, number of planets, [objects]]`, each object being `[name, type, spectral type, RA, Dec, epoch, parallax, pmRA, pmDec, RV, V magnitude]`. `npm test` checks every number against the source file.

## 2. From the sky to space

Three directions describe space around the Sun: x toward right ascension 0h on the celestial equator, y toward 6h, and z toward the north celestial pole (near Polaris). A direction on the sky becomes a unit vector (length 1) like a point on a globe:

`index.html` line 449:

```js
function unit(ra, dec) {
  return [Math.cos(dec * DEG) * Math.cos(ra * DEG), Math.cos(dec * DEG) * Math.sin(ra * DEG), Math.sin(dec * DEG)];
}
```

The velocity needs two more unit vectors at the star's position: `p`, pointing east on the sky, and `q`, pointing north. A proper motion of μ milliarcseconds per year at a parallax of ϖ milliarcseconds is a speed of 4.74047 × μ / ϖ km/s across the sky (1 astronomical unit per year is 4.74047 km/s). Adding the radial velocity along the line of sight gives the full velocity in space. Dividing km/s by the speed of light (299,792.458 km/s) gives light-years per year, which keeps all the arithmetic in light-years:

`index.html` line 455:

```js
function motion(ra, dec, parallax, pmra, pmdec, rv) {
  const r = unit(ra, dec);
  const p = [-Math.sin(ra * DEG), Math.cos(ra * DEG), 0];                                   // east
  const q = [-Math.sin(dec * DEG) * Math.cos(ra * DEG), -Math.sin(dec * DEG) * Math.sin(ra * DEG), Math.cos(dec * DEG)]; // north
  const distance = LY_PER_PC * 1000 / parallax;
  const east = KMS_PER_AU_YR * pmra / parallax;    // km/s across the sky
  const north = KMS_PER_AU_YR * pmdec / parallax;
  const velocity = [0, 1, 2].map((i) => (east * p[i] + north * q[i] + (rv || 0) * r[i]) / C_KMS);
  return { position: r.map((x) => x * distance), velocity, distance };
}
```

## 3. Where the stars are "now"

The light we receive left each star years ago: as many years as the star is light-years away. The catalogue position is therefore where the star was at (epoch − distance). To get where it is today, the page moves each object along its velocity for the years since the epoch plus the light travel time:

`index.html` line 482:

```js
    const years = NOW - epoch + m.distance;   // light travel time in years = distance in light-years
```

This is the answer to "as of now": it shows the stars at the present moment in the Sun's frame, not where their old light shows them. For these stars it changes positions by at most 0.03 light-years (Groombridge 1830, which is fast and 30 light-years away). Relativity adds nothing visible: at these speeds (under 0.1% of light speed), "now" in another frame differs by days of motion.

## 4. Moving through time

Over thousands of years the stars move in nearly straight lines. Each system moves as one body, with the velocity of its brightest object that has a measured radial velocity (the brightest usually has most of the mass), so the members of a double star don't drift apart:

`index.html` line 486:

```js
  const measured = objects.filter((o) => o.rv !== null);
  const brightness = (o) => (o.vmag === null ? 99 : o.vmag);
  const lead = measured.sort((a, b) => brightness(a) - brightness(b))[0] || objects[0];
  return { index, name, planets, objects, lead, velocity: lead.own, rvKnown: measured.length > 0, labelled: false };
```

Then the position at any time is just "now + velocity × years":

`index.html` line 494:

```js
const positionAt = (system, object, years) => object.now.map((x, i) => x + system.velocity[i] * years);
```

The closest approach to the Sun on that straight line comes where the position is at right angles to the velocity, at t = −(p · v) / (v · v):

`index.html` line 497:

```js
function closest(system) {
  const p = system.lead.now, v = system.velocity;
  const vv = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  const t = vv > 0 ? -(p[0] * v[0] + p[1] * v[1] + p[2] * v[2]) / vv : 0;
```

For Ross 248 this gives 3.03 light-years in about 36,300 years, and for Barnard's Star 3.77 light-years in about 9,700 years, matching published studies (`tests/spot-checks.json`).

**Why the slider stops at 50,000 years.** The straight-line model leaves out the Galaxy's pull (stars follow slightly curved orbits around the Galaxy over hundreds of millions of years, so over tens of thousands the curve is tiny), encounters between stars, and orbits within multiple systems. The bigger limits are the data: systems with no measured radial velocity are moved as if it were zero (drawn hollow away from "now"), and stars now beyond 10 parsecs are not in the data at all, so the edge of the map empties as time passes.

## 5. Drawing in 3D on a flat screen

Each frame turns every point around the north axis (yaw), tilts it (pitch), and then shrinks it with distance (perspective): a point farther away by `depth` light-years is drawn smaller by `CAMERA / (CAMERA + depth)`, with the eye 150 light-years from the centre.

`index.html` line 531:

```js
function project(p) {
  const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
  const x1 = p[0] * cy - p[1] * sy, y1 = p[0] * sy + p[1] * cy, z1 = p[2];
  const up = z1 * cp + y1 * sp, depth = y1 * cp - z1 * sp;
  const s = CAMERA / (CAMERA + depth);
  const scale = view.zoom * Math.min(width / 2 / FIT_WIDE, height / 2 / FIT_HIGH);
  return { x: width / 2 + x1 * s * scale, y: height / 2 - up * s * scale, s, depth, visible: CAMERA + depth > 1 };
```

The objects are sorted from far to near and drawn in that order, so nearer stars cover farther ones. A thin line from each star to the plane of the equator shows how far above or below the plane it is. With 477 dots this takes about 1 ms per frame on a desktop computer, and about 5 ms with the processor slowed 6 times (as in the browser tests), well within the 16 ms of a 60-frames-a-second screen. The page only draws when something changed, and limits the canvas to twice the screen's pixel size:

`index.html` line 648:

```js
  const ratio = Math.min(window.devicePixelRatio || 1, 2);   // at most 2x, to spare weak phones
```

It uses the plain 2D canvas, not WebGL, so it also works in iPhone Lockdown Mode.

## 6. Choosing a star

A tap selects the system whose object is drawn nearest the tap, within 20 pixels. The same details can be chosen from the list below the map, which also works with a keyboard or a screen reader.

`index.html` line 811:

```js
function tap(e) {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  let best = -1, bestGap = 20;
```

## 7. Checking it

- `npm test` checks the page's safety rules, compares every number in the page with the source file, checks the velocities against a second calculation done a different way (moving the star a little on the sky and along the line of sight, and taking the difference), and compares distances and closest approaches with published values.
- `npm run test:browser` opens the page in Chromium, Firefox and WebKit: no errors, no requests, the Sun drawn in the middle, choosing and tapping stars, the slider and Play, dragging and zoom, and the drawing time.
- To check a number by hand: Proxima Centauri's parallax is 768.07 mas, so it is 1000 / 768.07 = 1.302 parsecs = 4.25 light-years away.

## 8. Changing it

- **Time range:** change `TIME_LIMIT` and the slider's `min` and `max` in `index.html`, and the README (the test ties them together). Going much beyond 100,000 years makes the straight-line model, and the missing distant stars, matter more.
- **Which names are shown:** the line that sets `labelled` (the 10 nearest systems, and those with a star of magnitude 3.5 or brighter).
- **Colours and sizes:** `colour()` and `size()`.
- **A newer catalogue:** replace `sources/10pc-sample.csv`, update its fingerprint in `tools/build.py` and `sources/README.md`, run `python3 tools/build.py`, then `node tests/page-check.mjs index.html --fix-fingerprints`, and update the counts in the README and the line numbers here.
