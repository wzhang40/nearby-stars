// Checks the page in real browser engines, driven by Playwright.
// Run: npm install && npx playwright install && npm run test:browser
// Choose engines with ENGINES=chromium,firefox,webkit (default: all three).
// CHROMIUM_PATH=/path/to/chrome uses an installed Chrome instead of Playwright's own.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as playwright from "playwright";

const PAGE_PATH = fileURLToPath(new URL("../index.html", import.meta.url));
const ENGINES = (process.env.ENGINES || "chromium,firefox,webkit").split(",");
const FILE_URL = pathToFileURL(PAGE_PATH).href;
const FIXED_TIME = new Date("2026-12-16T12:00:00Z");

// A small local web server that serves only the page, and remembers every request.
const serverRequests = [];
const server = http.createServer((request, response) => {
  serverRequests.push(request.url);
  if (request.url === "/") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(readFileSync(PAGE_PATH));
  } else {
    response.writeHead(404);
    response.end();
  }
});
let HTTP_URL;
before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  HTTP_URL = `http://127.0.0.1:${server.address().port}/`;
});
after(() => server.close());

function initScript() {
  window.__problems = [];
  document.addEventListener("securitypolicyviolation", (e) => {
    if (!e.blockedURI.endsWith("/favicon.ico")) window.__problems.push(`policy: ${e.violatedDirective} ${e.blockedURI}`);
  });
}

for (const engine of ENGINES) {
  describe(engine, () => {
    let browser;
    before(async () => {
      const options = engine === "chromium" && process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};
      browser = await playwright[engine].launch(options);
    });
    after(async () => browser && browser.close());

    // Opens the page with a fixed clock, and collects errors and requests.
    async function open(url = HTTP_URL, viewport = { width: 900, height: 900 }) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      const problems = [], requests = [];
      // Firefox reports the policy blocking its own automatic request for /favicon.ico; that block is intended.
      page.on("console", (m) => {
        if ((m.type() === "error" || m.type() === "warning") && !m.text().includes("/favicon.ico")) problems.push(`console ${m.type()}: ${m.text()}`);
      });
      page.on("pageerror", (e) => problems.push(`error: ${e.message}`));
      page.on("request", (r) => requests.push(r.url()));
      await page.clock.install({ time: FIXED_TIME });
      await page.addInitScript(initScript);
      await page.goto(url);
      await page.clock.runFor(100);
      return { page, context, problems, requests };
    }
    async function finish({ page, context, problems }) {
      problems.push(...(await page.evaluate(() => window.__problems)));
      await context.close();
      assert.deepEqual(problems, []);
    }

    test("loads with no errors and makes no request but the page itself", async () => {
      const before = serverRequests.length;
      const run = await open();
      assert.match(await run.page.textContent("#summary"), /All 477 known stars, white dwarfs and brown dwarfs in 354 systems/);
      assert.equal(await run.page.textContent("#year"), "Year 2026 (now)");
      assert.deepEqual(run.requests, [HTTP_URL]);
      assert.deepEqual(serverRequests.slice(before).filter((u) => u !== "/favicon.ico"), ["/"]);
      await finish(run);
    });

    test("works from a downloaded file too", async () => {
      const run = await open(FILE_URL);
      assert.equal(await run.page.locator("#pick option").count(), 355);
      await finish(run);
    });

    test("draws the Sun in the middle of the map", async () => {
      const run = await open();
      const centre = await run.page.evaluate(() => {
        const c = document.getElementById("view");
        const d = c.getContext("2d").getImageData(c.width / 2 - 3, c.height / 2 - 3, 6, 6).data;
        let yellow = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 180 && d[i + 2] < 150) yellow++;
        return yellow;
      });
      assert.ok(centre >= 10, `yellow pixels at the centre: ${centre}`);
      await finish(run);
    });

    test("choosing a system from the list shows its details", async () => {
      const run = await open();
      const value = await run.page.$eval("#pick", (s) => [...s.options].find((o) => o.text.startsWith("Barnard's Star")).value);
      await run.page.selectOption("#pick", value);
      await run.page.clock.runFor(50);
      const info = await run.page.textContent("#info");
      assert.match(info, /Barnard's Star: red dwarf, type M3\.5/);
      assert.match(info, /Distance of Barnard's Star from the Sun now: 5\.9\d light-years/);
      assert.match(info, /coming closer at 110 km\/s/);
      assert.match(info, /Closest to the Sun \(straight-line estimate\): 3\.77 light-years, 9,\d{3} years from now/);
      await finish(run);
    });

    test("tapping a star chooses it", async () => {
      const run = await open();
      // Where the page draws Sirius right now (the page's own functions are global in its script).
      const at = await run.page.evaluate(() => {
        const s = systems.find((x) => x.name === "Sirius");
        const p = project(positionAt(s, s.lead, view.years));
        const r = document.getElementById("view").getBoundingClientRect();
        return { x: r.left + p.x, y: r.top + p.y };
      });
      await run.page.mouse.click(at.x, at.y);
      await run.page.clock.runFor(50);
      assert.match(await run.page.textContent("#info h2"), /^Sirius$/);
      await finish(run);
    });

    test("the time slider moves stars, and Play runs to the end and stops", async () => {
      const run = await open();
      await run.page.$eval("#time", (t) => { t.value = "36300"; t.dispatchEvent(new Event("input")); });
      assert.equal(await run.page.textContent("#year"), "Year 38,326 (36,300 years from now)");
      const value = await run.page.$eval("#pick", (s) => [...s.options].find((o) => o.text.startsWith("Ross 248")).value);
      await run.page.selectOption("#pick", value);
      assert.match(await run.page.textContent("#info"), /from the Sun then: 3\.0\d light-years/);
      // There is no year 0: 1 BC is followed by AD 1, so 2026 - 50,000 = -47,974 is 47,975 BC.
      await run.page.$eval("#time", (t) => { t.value = "-50000"; t.dispatchEvent(new Event("input")); });
      assert.equal(await run.page.textContent("#year"), "Year 47,975 BC (50,000 years ago)");
      await run.page.click("#play");
      assert.equal(await run.page.textContent("#play"), "Pause");
      await run.page.clock.runFor(20000);
      assert.equal(await run.page.textContent("#year"), "Year 52,026 (50,000 years from now)");
      assert.equal(await run.page.textContent("#play"), "Play");
      await run.page.click("#now");
      assert.equal(await run.page.textContent("#year"), "Year 2026 (now)");
      await finish(run);
    });

    test("dragging turns the map, and zoom stays within its limits", async () => {
      const run = await open();
      const yaw0 = await run.page.evaluate(() => view.yaw);
      const box = await run.page.locator("#view").boundingBox();
      await run.page.mouse.move(box.x + 100, box.y + 100);
      await run.page.mouse.down();
      await run.page.mouse.move(box.x + 300, box.y + 150, { steps: 5 });
      await run.page.mouse.up();
      assert.ok(Math.abs((await run.page.evaluate(() => view.yaw)) - yaw0 - 1.6) < 0.05);
      for (let i = 0; i < 20; i++) await run.page.click("#zoomIn");
      assert.equal(await run.page.evaluate(() => view.zoom), 12);
      for (let i = 0; i < 20; i++) await run.page.click("#zoomOut");
      assert.equal(await run.page.evaluate(() => view.zoom), 0.5);
      await run.page.click("#reset");
      assert.equal(await run.page.evaluate(() => view.zoom), 1);
      await finish(run);
    });

    test("a frame takes well under 16 ms to draw, even with the processor slowed 6 times (Chromium)", async () => {
      const run = await open(HTTP_URL, { width: 400, height: 800 });
      const frame = async () => {
        const t0 = Date.now();
        await run.page.evaluate(() => { for (let i = 0; i < 50; i++) { view.yaw += 0.01; draw(); } });
        return (Date.now() - t0) / 50;
      };
      const normal = await frame();
      let slowed = null;
      if (engine === "chromium") {
        const cdp = await run.context.newCDPSession(run.page);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
        slowed = await frame();
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      }
      console.log(`# ${engine}: ${normal.toFixed(2)} ms per frame` + (slowed === null ? "" : `, ${slowed.toFixed(2)} ms slowed 6x`));
      assert.ok(normal < 8, `${normal} ms per frame`);
      if (slowed !== null) assert.ok(slowed < 16, `${slowed} ms per frame slowed 6x`);
      await finish(run);
    });
  });
}
