// Checks the page's star positions and motions against a second, independent calculation and
// against published values (tests/spot-checks.json). No browser needed: the physics part of the
// page's script is run in Node.
// Run from the project folder: npm test  (or: node --test tests/physics.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const script = read("index.html").match(/<script>([\s\S]*?)<\/script>/)[1];
const physics = script.slice(0, script.indexOf("// ---- Drawing"));
const SPOT = JSON.parse(read("tests/spot-checks.json"));

// Run the physics part of the page with a fixed date (default: 1 July 2026).
function runPage(isoDate = "2026-07-01T00:00:00Z") {
  const fixed = new Date(isoDate).getTime();
  class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : [fixed])); } }
  FixedDate.UTC = Date.UTC;
  const context = { Date: FixedDate, Math };
  vm.createContext(context);
  vm.runInContext(physics + "\nthis.out = { SYSTEMS, systems, motion, closest, length, positionAt, NOW, TIME_LIMIT };", context);
  return context.out;
}
const page = runPage();
const find = (name) => page.systems.find((s) => s.name === name);

// A second way to get the velocity: move the star on the sky by its proper motion and along the
// line of sight by its radial velocity over a short time, then take the difference.
function independentVelocity(ra, dec, parallax, pmra, pmdec, rv) {
  const rad = Math.PI / 180, masToDeg = 1 / 3600000;
  const lyPerPc = 3.261563777, kmsToLyPerYear = 1 / 299792.458;
  const where = (years) => {
    const d = dec + pmdec * masToDeg * years;
    const a = ra + (pmra * masToDeg * years) / Math.cos(dec * rad);
    const dist = (lyPerPc * 1000) / parallax + (rv || 0) * kmsToLyPerYear * years;
    return [dist * Math.cos(d * rad) * Math.cos(a * rad), dist * Math.cos(d * rad) * Math.sin(a * rad), dist * Math.sin(d * rad)];
  };
  const h = 0.01; // years: short, so the curvature of the sky path doesn't matter
  const a = where(-h), b = where(h);
  return a.map((x, i) => (b[i] - x) / (2 * h));
}

test("velocities agree with an independent calculation to 1 part in 10,000", () => {
  let checked = 0;
  for (const [, , objects] of page.SYSTEMS) {
    for (const [, , , ra, dec, , parallax, pmra, pmdec, rv] of objects) {
      const mine = page.motion(ra, dec, parallax, pmra, pmdec, rv).velocity;
      const theirs = independentVelocity(ra, dec, parallax, pmra, pmdec, rv);
      const scale = Math.max(page.length(theirs), 1e-9);
      for (let i = 0; i < 3; i++) assert.ok(Math.abs(mine[i] - theirs[i]) / scale < 1e-4, `${ra} ${dec}`);
      checked++;
    }
  }
  assert.equal(checked, 477);
});

test("distances at the catalogue epoch match published parallaxes, and today's differ by under 0.01 ly", () => {
  for (const s of SPOT.distances_at_catalogue_epoch) {
    const row = page.SYSTEMS.find(([name]) => name === s.system)[2].find(([name]) => name === s.object);
    const [, , , ra, dec, , parallax, pmra, pmdec, rv] = row;
    const d = page.motion(ra, dec, parallax, pmra, pmdec, rv).distance;
    assert.ok(Math.abs(d - s.ly) <= s.tolerance, `${s.object}: ${d} vs ${s.ly}`);
    const now = page.length(find(s.system).objects.find((o) => o.name === s.object).now);
    assert.ok(Math.abs(now - d) < 0.01, `${s.object}: now ${now}`);
  }
});

test("closest approaches match published values", () => {
  for (const s of SPOT.closest_approaches) {
    const c = page.closest(find(s.system));
    const yearsFrom2000 = c.years + (page.NOW - 2000);
    assert.ok(Math.abs(c.distance - s.ly) <= s.ly_tolerance, `${s.system}: ${c.distance} ly vs ${s.ly}`);
    assert.ok(Math.abs(yearsFrom2000 - s.years_from_2000) <= s.years_tolerance, `${s.system}: ${yearsFrom2000} years vs ${s.years_from_2000}`);
  }
});

test("Proxima Centauri is the nearest object now, and Alpha Centauri the nearest system", () => {
  const all = page.systems.flatMap((s) => s.objects.map((o) => ({ s, o, d: page.length(o.now) })));
  all.sort((a, b) => a.d - b.d);
  assert.equal(all[0].o.name, "Proxima Cen");
  assert.equal(all[0].s.name, "Alpha Centauri");
});

test("light travel time moves no object by more than 0.035 light-years (the page says about 0.03)", () => {
  let largest = 0;
  for (const [, , objects] of page.SYSTEMS) {
    for (const [, , , ra, dec, , parallax, pmra, pmdec, rv] of objects) {
      const m = page.motion(ra, dec, parallax, pmra, pmdec, rv);
      largest = Math.max(largest, page.length(m.velocity) * m.distance);
    }
  }
  assert.ok(largest > 0.025 && largest < 0.035, `largest shift ${largest} ly`);
  assert.match(read("index.html"), /at most about 0\.03 light-years/);
});

test("'now' follows the clock: a year later, Barnard's Star is about 110 km/s x 1 year closer", () => {
  const later = runPage("2027-07-01T00:00:00Z");
  const a = page.length(find("Barnard's Star").lead.now);
  const b = later.length(later.systems.find((s) => s.name === "Barnard's Star").lead.now);
  const expected = 110.35 / 299792.458; // light-years per year at 110.35 km/s
  assert.ok(Math.abs(a - b - expected) < 0.05 * expected, `${a - b}`);
});

test("each system moves as one: its objects keep their separation at the time limits", () => {
  for (const s of page.systems) {
    if (s.objects.length < 2) continue;
    for (const years of [-page.TIME_LIMIT, page.TIME_LIMIT]) {
      const now = s.objects.map((o) => page.positionAt(s, o, 0));
      const then = s.objects.map((o) => page.positionAt(s, o, years));
      const gap = (p) => page.length(p[1].map((x, i) => x - p[0][i]));
      assert.ok(Math.abs(gap(now) - gap(then)) < 1e-9, s.name);
    }
  }
});

test("'now' includes the light travel time: Groombridge 1830 is moved on by about 30 years of its motion", () => {
  const system = page.SYSTEMS.find(([, , list]) => list.some(([name]) => name === "HD 103095 (CF UMa)"));
  const [name, , , ra, dec, epoch, parallax, pmra, pmdec, rv] = system[2][0];
  const m = page.motion(ra, dec, parallax, pmra, pmdec, rv);
  const now = find(system[0]).objects.find((o) => o.name === name).now;
  const withoutLight = m.position.map((x, i) => x + m.velocity[i] * (page.NOW - epoch));
  const shift = page.length(now.map((x, i) => x - withoutLight[i]));
  assert.ok(Math.abs(shift - page.length(m.velocity) * m.distance) < 1e-9);
  assert.ok(shift > 0.03, `${shift}`);
});
