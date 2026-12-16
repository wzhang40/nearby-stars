// Checks index.html's safety rules, that its star data is exactly the source catalogue, and that
// the README and TUTORIAL still match the code. No browser needed.
// Run from the project folder: npm test  (or: node --test tests/page.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";
import { checkPage } from "./page-check.mjs";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const html = read("index.html");
const readme = read("README.md");
const tutorial = read("TUTORIAL.md");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const SYSTEMS = vm.runInNewContext("(" + script.match(/const SYSTEMS = (\[[\s\S]*?\]);\n\/\/ DATA END/)[1] + ")");
const objects = SYSTEMS.flatMap(([, , list]) => list);
const SOURCE = readFileSync(new URL("../sources/10pc-sample.csv", import.meta.url));

test("the page passes every page-check rule, with nothing allowed as an exception", () => {
  const failed = checkPage(html, []).filter((r) => !r.ok);
  assert.deepEqual(failed, []);
});

test("the security policy has only the required directives: nothing can be loaded or sent", () => {
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];
  const directives = policy.split(";").map((d) => d.trim().split(" ")[0]).sort();
  assert.deepEqual(directives, ["base-uri", "default-src", "form-action", "require-trusted-types-for", "script-src", "style-src"]);
});

test("the script asks the browser for nothing beyond drawing: no WebGL, storage, network or sensors", () => {
  const found = script.match(/webgl|WebGL|AudioContext|localStorage|sessionStorage|indexedDB|document\.cookie|clipboard|fetch\(|XMLHttpRequest|WebSocket|geolocation|DeviceOrientation|getUserMedia|innerHTML|insertAdjacentHTML|eval\(|new Function/g);
  assert.equal(found, null);
  assert.match(script, /getContext\("2d"\)/);
});

test("the source file is the one recorded in sources/README.md and tools/build.py", () => {
  const digest = createHash("sha256").update(SOURCE).digest("hex");
  assert.match(read("sources/README.md"), new RegExp(digest));
  assert.match(read("tools/build.py"), new RegExp(digest));
});

// A small CSV reader (the catalogue has quoted fields with commas in its comments).
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (c === '"') quoted = false; else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

test("every star, white dwarf and brown dwarf in the source is in the page, with the same numbers", () => {
  const rows = parseCsv(SOURCE.toString("utf8"));
  assert.equal(rows.length, 562);
  const bodies = rows.filter((r) => r.OBJ_CAT !== "Planet");
  const planets = rows.length - bodies.length;
  assert.equal(objects.length, bodies.length);
  assert.equal(SYSTEMS.length, new Set(bodies.map((r) => r.NB_SYS)).size);
  assert.equal(SYSTEMS.reduce((n, s) => n + s[1], 0), planets);
  const close = (a, b, digits) => (b.trim() === "" ? a === null : Math.abs(a - Number(b)) <= 0.51 * 10 ** -digits);
  bodies.forEach((r, i) => {
    const [, type, spectral, ra, dec, epoch, parallax, pmra, pmdec, rv, vmag] = objects[i];
    const where = r.OBJ_NAME;
    assert.equal(type, r.OBJ_CAT.replace("?", ""), where);
    assert.equal(spectral, r.SP_TYPE.trim(), where);
    for (const [mine, theirs, digits] of [[ra, r.RA, 7], [dec, r.DEC, 7], [epoch, r.EPOCH, 1], [parallax, r.PARALLAX, 4],
      [pmra, r.PMRA, 3], [pmdec, r.PMDEC, 3], [rv, r.RV, 3], [vmag, r.V, 2]]) {
      assert.ok(close(mine, theirs, digits), `${where}: ${mine} vs ${theirs}`);
    }
  });
});

test("the README states the counts and limits that the page and the code use", () => {
  const facts = [
    `${objects.length} stars, white dwarfs and brown dwarfs`,
    `${SYSTEMS.length} systems`,
    `${SYSTEMS.reduce((n, s) => n + s[1], 0)} known planets`,
    `${Number(script.match(/const TIME_LIMIT = (\d+);/)[1]).toLocaleString("en-US")} years`,
  ];
  for (const fact of facts) assert.ok(readme.includes(fact), fact);
  const slider = html.match(/<input id="time" type="range" min="(-?\d+)" max="(\d+)"/);
  assert.equal(Number(slider[2]), Number(script.match(/const TIME_LIMIT = (\d+);/)[1]));
  assert.equal(Number(slider[1]), -Number(slider[2]));
});

test("the tutorial's excerpts are still in index.html at the line numbers it gives", () => {
  const lines = html.split("\n");
  const excerpts = [...tutorial.matchAll(/^`index\.html` line (\d+):\n\n```js\n([\s\S]*?)```/gm)];
  assert.ok(excerpts.length >= 5, "expected at least 5 excerpts");
  for (const [, at, code] of excerpts) {
    const want = code.replace(/\n$/, "").split("\n");
    const start = Number(at) - 1;
    assert.deepEqual(lines.slice(start, start + want.length), want, `excerpt at line ${at}`);
  }
});
