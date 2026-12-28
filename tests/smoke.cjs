// Smoke tests for Study Squad. Run: npm test   (or: node tests/smoke.cjs)
// Opens the real index.html in headless Chromium. Firebase is never contacted:
//  - "demo" pages block the Firebase SDK, so the app falls back to its demo data;
//  - "db" pages get tests/fake-firebase/, which enforces the live database rules.
// Exits 1 on any failed check, page error, or database write the rules would refuse.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");

const ROOT = path.join(__dirname, "..");
const FAKE = path.join(__dirname, "fake-firebase");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".pdf": "application/pdf" };
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? "  ✓" : "  ✗"} ${msg}`); if (!cond) failed++; };

// ---- static checks (no browser) ----
function staticChecks() {
  console.log("versions");
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const appV = (html.match(/const APP_VERSION = "([^"]+)"/) || [])[1];
  const fileV = JSON.parse(fs.readFileSync(path.join(ROOT, "version.json"), "utf8")).version;
  const assetsV = (html.match(/<script src="assets\.js\?v=([^"]+)"/) || [])[1];
  ok(appV && appV === fileV, `APP_VERSION (${appV}) = version.json (${fileV})`);
  ok(appV && appV === assetsV, `assets.js?v= (${assetsV}) = APP_VERSION (${appV})`);
  console.log("app icon + opening animation");
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
  ok(man.icons.every(i => fs.existsSync(path.join(ROOT, i.src))) && fs.existsSync(path.join(ROOT, "apple-touch-icon.png")), "every icon in manifest.json exists");
  ok(/id="splashV" src="splash.mp4"/.test(html) && fs.existsSync(path.join(ROOT, "splash.mp4")) && fs.existsSync(path.join(ROOT, "splash-end.png")), "opening animation: splash.mp4 + splash-end.png are there");
  console.log("design system");
  // every icon is pixel art (pi() / pixIcon()); emoji are only allowed inside sample messages written by people
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2B50}\u{2B06}\u{2B07}]/u, allowed = /[✓✕✎★]|text: "/;
  const bad = html.split("\n").map((l, i) => [i + 1, l]).filter(([, l]) => emoji.test(l.replace(/[✓✕]/g, "")) && !/text: "/.test(l));
  ok(bad.length === 0, `no emoji icons in index.html${bad.length ? " → lines " + bad.map(b => b[0]).join(", ") : ""}`);
  console.log("speaking weeks");
  // the app finds the weeks through content/weeks/index.json: every week file must be listed and have its book
  const WD = path.join(ROOT, "content", "weeks");
  const files = fs.readdirSync(WD).filter(f => /^week-.*\.json$/.test(f)).sort();
  const index = JSON.parse(fs.readFileSync(path.join(WD, "index.json"), "utf8"));
  ok(JSON.stringify([...index].sort()) === JSON.stringify(files), `content/weeks/index.json lists every week file (${files.join(", ")})`);
  const weeks = files.map(f => JSON.parse(fs.readFileSync(path.join(WD, f), "utf8")));
  for (const w of weeks) {
    ok(/^week-\d+$/.test(w.id) && /^\d{4}-\d{2}-\d{2}$/.test(w.start) && /^\d{4}-\d{2}-\d{2}$/.test(w.end) && w.start <= w.end, `${w.id}: id, start and end are valid`);
    ok(fs.existsSync(path.join(ROOT, "books", w.id + ".html")) && fs.existsSync(path.join(ROOT, "books", w.id + ".pdf")), `${w.id}: books/${w.id}.html and .pdf are built`);
  }
  const ws = [...weeks].sort((a, b) => a.start.localeCompare(b.start));
  ok(ws.every((w, i) => !i || ws[i - 1].end < w.start), "weeks don't overlap (only one active week a day)");
}

// ---- helpers ----
function serve() {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split("?")[0]);
    const f = path.join(ROOT, u === "/" ? "index.html" : u);
    if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => {
      if (e) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(d);
    });
  });
  return new Promise(res => srv.listen(0, () => res(srv)));
}

async function openPage(browser, base, { mode, when, me, db, authFail, authCode, mic, micBlocked }) {
  const ctx = await browser.newContext({ viewport: { width: 400, height: 860 }, permissions: mic ? ["microphone"] : [] });
  if (micBlocked) await ctx.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error("Permission denied"), { name: "NotAllowedError" })); });
  if (mode === "db") {
    await ctx.route(/firebase-app\.js/, r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(FAKE, "firebase-app.js"), "utf8") }));
    await ctx.route(/firebase-database\.js/, r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(FAKE, "firebase-database.js"), "utf8") }));
    await ctx.route(/firebase-auth\.js/, r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(FAKE, "firebase-auth.js"), "utf8") }));
    await ctx.addInitScript(s => { window.__FAKE_DB__ = JSON.parse(s); }, JSON.stringify(db || {}));
    if (authFail) await ctx.addInitScript(n => { window.__FAKE_AUTH_FAIL__ = n; }, authFail);
    if (authCode) await ctx.addInitScript(c => { window.__FAKE_AUTH_CODE__ = c; }, authCode);
  } else {
    await ctx.route(/gstatic\.com|firebaseio|firebasedatabase|googleapis/, r => r.abort());
  }
  if (me) await ctx.addInitScript(id => { if (!localStorage.getItem("squad-me")) { localStorage.setItem("squad-me", id); localStorage.setItem("squad-trusted", JSON.stringify([id])); } }, me);
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", e => page.errors.push(e.message));
  await page.clock.install({ time: new Date(when) });
  await page.goto(base + "/");
  await page.clock.runFor(2500);
  return page;
}
const nav = async (page, screen) => { await page.evaluate(s => document.querySelector(`[data-nav="${s}"]`)?.click(), screen); await page.clock.runFor(400); };
const pickMe = async (page, id) => { await page.evaluate(i => document.querySelector(`#tiles [data-id="${i}"]`)?.click(), id); await page.clock.runFor(600); };
const denied = page => page.evaluate(() => window.__DENIED__ || []);
const finish = async (page, label) => {
  ok(page.errors.length === 0, `${label}: no page errors${page.errors.length ? " → " + page.errors.join(" | ") : ""}`);
  await page.context().close();
};

// ---- browser checks ----
// Tehran times. Week of 7 Nov 2026: Sat 7 … Thu 12, Fri 13 (party day).
const DAYS = { "Saturday": "2026-11-07T10:00:00+03:30", "Wednesday": "2026-11-11T21:00:00+03:30",
               "Friday": "2026-11-13T20:00:00+03:30", "next Saturday": "2026-11-14T10:00:00+03:30" };

async function screensEveryDay(browser, base) {
  console.log("all screens on different days (demo data)");
  for (const [name, when] of Object.entries(DAYS)) {
    const page = await openPage(browser, base, { mode: "demo", when, me: "niloufar" });
    await pickMe(page, "niloufar");
    for (const s of ["home", "race", "hall", "me"]) await nav(page, s);
    await nav(page, "hall");
    await page.evaluate(() => document.querySelector(".cupbtn")?.click()); await page.clock.runFor(300);
    const cups = await page.$$eval("#cupList .cup-row", r => r.length);
    ok(cups >= 1, `${name}: the first cup is on the shelf (${cups} in the list)`);
    await finish(page, name);
  }
}

async function lanternGift(browser, base) {
  console.log("lantern: give one to a friend (demo data, Wednesday)");
  const page = await openPage(browser, base, { mode: "demo", when: DAYS.Wednesday, me: "niloufar" });
  await pickMe(page, "niloufar"); await nav(page, "race");
  const before = await page.$$eval(".cl-spot", x => x.length);
  ok(before > 0, `a friend's missed day can be lit (${before} spot${before === 1 ? "" : "s"})`);
  if (before) {
    await page.click(".cl-spot"); await page.clock.runFor(300);
    await page.click("[data-lgive]"); await page.clock.runFor(600);
    ok(await page.$$eval(".cl-spot", x => x.length) === 0, "after giving, no lantern is left to give");
  }
  await finish(page, "lantern");
}

async function writesUnderRules(browser, base) {
  console.log("writes against the live database rules (fake Firebase)");
  const prof = { goal: 150 };
  const db = { squad: { profiles: { zinat: prof, milad: prof, niloufar: prof, arian: prof, farzad: prof, shaghayegh: prof } } };
  // a new ghost guest
  let page = await openPage(browser, base, { mode: "db", when: DAYS.Wednesday, db });
  await page.click("#ghDoor"); await page.fill("#ghName", "Mahsa"); await page.fill("#ghPw", "abcd");
  await page.click("#ghCols [data-hue]:not([disabled])"); await page.click("#ghGo"); await page.clock.runFor(1500);
  const ghosts = await page.evaluate(() => Object.values((window.__FAKE_DB__.squad || {}).ghosts || {}).map(g => g.name));
  ok(ghosts.includes("Mahsa"), "a new ghost is saved");
  // a ghost may write on the room board (its own line, signed with its name)
  await page.evaluate(() => document.querySelector('[data-act="board"]')?.click()); await page.clock.runFor(300);
  await page.fill("#shoutIn", "hello from a ghost"); await page.click("#shoutGo"); await page.clock.runFor(600);
  const shout = await page.evaluate(() => Object.values((window.__FAKE_DB__.squad || {}).board || {}).find(b => b.kind === "shout"));
  const gids = await page.evaluate(() => Object.keys((window.__FAKE_DB__.squad || {}).ghosts || {}));
  ok(shout && shout.text === "hello from a ghost" && gids.includes(shout.who), "a ghost can write on the board, as itself");
  ok(/Mahsa: hello from a ghost/.test(await page.$eval("#bHist", x => x.textContent)), "the board shows the ghost's name");
  await page.evaluate(() => document.querySelector('#boardModal [data-close]')?.click()); await page.clock.runFor(300);
  await nav(page, "me"); await page.click("#meGear"); await page.clock.runFor(400);
  ok(await page.$eval("#meData", b => b.hidden), "a ghost can't edit or reset study data");
  ok((await denied(page)).length === 0, `no refused writes (ghost)${(await denied(page)).length ? " → " + (await denied(page)).join(", ") : ""}`);
  await finish(page, "ghost");
  // the Friday plan
  page = await openPage(browser, base, { mode: "db", when: DAYS.Wednesday, me: "zinat", db });
  await pickMe(page, "zinat"); await nav(page, "race");
  await page.click("#clPlanEd"); await page.fill("#clPlanIn", "kebab + games"); await page.press("#clPlanIn", "Enter"); await page.clock.runFor(600);
  const plan = await page.evaluate(() => Object.values((window.__FAKE_DB__.squad || {}).party || {}).map(p => p.text));
  ok(plan.includes("kebab + games"), "the Friday plan is saved");
  ok((await denied(page)).length === 0, `no refused writes (plan)${(await denied(page)).length ? " → " + (await denied(page)).join(", ") : ""}`);
  await finish(page, "plan");
}

async function backButton(browser, base) {
  console.log("Back button: sheet first, then HOME, then out of the app (demo data)");
  const page = await openPage(browser, base, { mode: "demo", when: DAYS.Wednesday, me: "niloufar" });
  await pickMe(page, "niloufar");
  const back = async () => { await page.evaluate(() => history.back()); await page.clock.runFor(400); };
  const where = () => page.evaluate(() => ({ s: document.querySelector(".screen.on")?.id, ovl: [...document.querySelectorAll(".ovl.on")].map(o => o.id) }));
  ok((await where()).s === "home", "signed in → HOME");
  await nav(page, "race"); await back();
  ok((await where()).s === "home", "CLIMB → Back → HOME");
  await nav(page, "me"); await nav(page, "race"); await nav(page, "speak"); await back();
  ok((await where()).s === "home", "ME → CLIMB → SPEAK → Back → HOME (one step, not a trail)");
  await nav(page, "hall");
  await page.evaluate(() => document.querySelector(".cupbtn")?.click()); await page.clock.runFor(300);
  ok((await where()).ovl.includes("cupsModal"), "cups open in the hall");
  await back();
  let w = await where();
  ok(w.s === "hall" && w.ovl.length === 0, `Back closes the cups first and stays in the hall (${w.s}, [${w.ovl}])`);
  await back();
  ok((await where()).s === "home", "Back again → HOME");
  // a sheet closed with its own ✕ must not leave an extra Back behind
  await nav(page, "hall");
  await page.evaluate(() => document.querySelector(".cupbtn")?.click()); await page.clock.runFor(300);
  await page.evaluate(() => document.querySelector("#cupsModal [data-close]")?.click()); await page.clock.runFor(300);
  await back();
  ok((await where()).s === "home", "cups closed with ✕, then Back → HOME");
  // the in-app ‹ back to HOME steps the history back too
  await nav(page, "race"); await page.click("#raceBack"); await page.clock.runFor(400);
  ok(await page.evaluate(() => (history.state && history.state.ssd) || 0) === 0, "‹ back to HOME leaves no extra history entry");
  await finish(page, "back");
}

async function backLeavesApp(browser, base) {
  const page = await openPage(browser, base, { mode: "demo", when: DAYS.Wednesday, me: "niloufar" });
  await pickMe(page, "niloufar");
  await nav(page, "me"); await page.evaluate(() => history.back()); await page.clock.runFor(400);
  await page.evaluate(() => history.back()).catch(() => {}); // the page goes away: that is the point
  await page.waitForURL("about:blank", { timeout: 3000 }).catch(() => {});
  ok(page.url() === "about:blank", `on HOME, Back leaves the app (${page.url()})`);
  await page.context().close();
}

async function fixMyData(browser, base) {
  console.log("fix my data: edit a day, 12h cap, start fresh, Zinat's clean-up (fake Firebase)");
  const M = 60e3, prof = { goal: 150 };
  const seed = () => ({ squad: {
    profiles: { zinat: { ...prof }, milad: { ...prof }, niloufar: { ...prof }, arian: { ...prof }, farzad: { ...prof }, shaghayegh: { ...prof } },
    days: { "2026-10-20": { zinat: 50 * M, farzad: 30 * M }, "2026-11-05": { farzad: 70 * M, arian: 20 * M },
            "2026-11-08": { arian: 90 * M, milad: 60 * M }, "2026-11-09": { farzad: 80 * M } },
    skills: { "2026-10-20": { zinat: { reading: 50 * M } }, "2026-11-09": { farzad: { reading: 60 * M, listening: 20 * M } } },
    log: { farzad: { a: { day: "2026-10-20", at: 1, skill: "reading", ms: 30 * M }, b: { day: "2026-11-09", at: 2, skill: "reading", ms: 60 * M } },
           arian: { c: { day: "2026-11-08", at: 3, skill: "vocab", ms: 90 * M } } },
  } });
  const DB = page => page.evaluate(() => window.__FAKE_DB__.squad);
  const toastTxt = page => page.$eval("#toast", t => t.textContent);
  const boardLines = async page => Object.values((await DB(page)).board || {}).filter(b => b.kind === "fix").map(b => b.text);
  const noDenied = async (page, label) => { const d = await denied(page); ok(d.length === 0, `no refused writes (${label})${d.length ? " → " + d.join(", ") : ""}`); };
  const setHM = async (page, h, m) => { await page.fill("#dxH", String(h)); await page.fill("#dxM", String(m)); };
  const click = async (page, sel) => { await page.click(sel); await page.clock.runFor(500); };

  // Farzad edits Monday of this week
  let page = await openPage(browser, base, { mode: "db", when: DAYS.Wednesday, me: "farzad", db: seed() });
  await pickMe(page, "farzad"); await nav(page, "me"); await click(page, "#meGear");
  const days = await page.$$eval("#meData [data-dxedit]", b => b.map(x => x.dataset.dxedit));
  ok(days.join() === "2026-11-07,2026-11-08,2026-11-09,2026-11-10,2026-11-11", `only Sat → today can be edited (${days.join(", ")})`);
  await click(page, '[data-dxedit="2026-11-09"]'); await setHM(page, 2, 5); await click(page, '[data-dxsave="2026-11-09"]');
  let db = await DB(page);
  ok(db.days["2026-11-09"].farzad === 125 * M, "Monday saved as 2h 05m");
  ok(db.skills["2026-11-09"].farzad.reading === 60 * M && db.skills["2026-11-09"].farzad.listening === 20 * M, "more time: skills kept (the extra is untagged)");
  ok((await boardLines(page)).includes("Farzad edited Monday: 1h 20m → 2h 05m"), "board: \"Farzad edited Monday: 1h 20m → 2h 05m\"");
  await click(page, '[data-dxedit="2026-11-09"]'); await setHM(page, 0, 40); await click(page, '[data-dxsave="2026-11-09"]');
  db = await DB(page); const sk = db.skills["2026-11-09"].farzad;
  ok(db.days["2026-11-09"].farzad === 40 * M && sk.reading + sk.listening <= 40 * M && sk.reading === 30 * M, `less time: skills shrink by the same share (${sk.reading / M}m + ${sk.listening / M}m)`);
  // 12h cap
  await click(page, '[data-dxedit="2026-11-10"]'); await setHM(page, 12, 30); await click(page, '[data-dxsave="2026-11-10"]');
  ok(!((await DB(page)).days["2026-11-10"] || {}).farzad && /at most 12 hours/.test(await toastTxt(page)), "12h 30m is refused (12h cap)");
  await setHM(page, 12, 0); await click(page, '[data-dxsave="2026-11-10"]');
  ok((await DB(page)).days["2026-11-10"].farzad === 720 * M, "12h 00m is accepted");
  // a day outside this week (last Thursday) is refused even if asked for directly
  await page.evaluate(() => { const b = document.createElement("button"); b.dataset.dxsave = "2026-11-05"; b.id = "fakeSave"; document.getElementById("meData").appendChild(b); });
  await page.click("#fakeSave"); await page.clock.runFor(500);
  ok((await DB(page)).days["2026-11-05"].farzad === 70 * M && /Only days of this week/.test(await toastTxt(page)), "last week's Thursday can't be edited");
  ok(await page.$$eval("[data-dxclean]", x => x.length) === 0, "Farzad doesn't see Zinat's clean-up");
  await noDenied(page, "edit"); await finish(page, "edit");

  // Arian starts fresh from today
  page = await openPage(browser, base, { mode: "db", when: DAYS.Wednesday, me: "arian", db: seed() });
  await pickMe(page, "arian"); await nav(page, "me"); await click(page, "#meGear");
  await click(page, "[data-dxfresh]");
  ok((await DB(page)).days["2026-11-08"].arian === 90 * M, "nothing is deleted before confirming");
  await click(page, "[data-dxfreshgo]");
  db = await DB(page);
  ok(!db.days["2026-11-08"].arian && !(db.days["2026-11-05"] || {}).arian && !Object.keys((db.log || {}).arian || {}).length, "start fresh: Arian's days and log before today are gone");
  ok(db.days["2026-11-08"].milad === 60 * M && db.days["2026-11-05"].farzad === 70 * M, "start fresh: everyone else's data stays");
  ok(db.profiles.arian.freshFrom === "2026-11-11", "start fresh: Arian's road starts today");
  ok((await boardLines(page)).includes("Arian started fresh from today"), "board: \"Arian started fresh from today\"");
  await nav(page, "race");
  ok(await page.$$eval('.cl-slot[title^="Arian"]', x => x.length) === 0, "days before Arian's fresh start are not empty spots");
  await noDenied(page, "fresh"); await finish(page, "fresh");

  // Zinat's one-time clean-up before 7 Nov
  page = await openPage(browser, base, { mode: "db", when: DAYS.Wednesday, me: "zinat", db: seed() });
  await pickMe(page, "zinat"); await nav(page, "me"); await click(page, "#meGear");
  const sum = await page.$eval("#meData", b => b.textContent);
  ok(/2 days · 4 study entries · 1 log line/.test(sum), "Zinat sees what will be deleted (2 days · 4 study entries · 1 log line)");
  await click(page, "[data-dxclean]");
  ok(await page.$eval("[data-dxcleango]", b => b.disabled), "Delete stays off until 'I have a backup' is ticked");
  ok(/Export JSON/.test(await page.$eval("#meData", b => b.textContent)), "the confirm step says to export a backup first");
  await page.check("#dxBacked"); await page.clock.runFor(300);
  await click(page, "[data-dxcleango]");
  db = await DB(page);
  ok(Object.keys(db.days).sort().join() === "2026-11-08,2026-11-09", `only days from 7 Nov stay (${Object.keys(db.days).sort().join(", ")})`);
  ok(!db.skills["2026-10-20"] && db.skills["2026-11-09"], "skills before 7 Nov gone, after kept");
  ok(!db.log.farzad.a && db.log.farzad.b && db.log.arian.c, "log lines before 7 Nov gone, after kept");
  ok((await boardLines(page)).some(t => /cleared all study history before 7 Nov/.test(t)), "board line for the clean-up");
  ok(/Nothing left before/.test(await page.$eval("#meData", b => b.textContent)), "afterwards: nothing left to clear");
  await noDenied(page, "clean-up"); await finish(page, "clean-up");
}

async function mePlanning(browser, base) {
  console.log("ME: PLAN (main goal | weekly plan) · PROGRESS (week, time, road, tests + band chart) (fake Firebase)");
  const prof = { goal: 150 }, M = 60e3;
  const P4 = { L: [1, 1, 1, 1], R: [1, 1, 1], W: [1, 1], S: [1, 1, 1] };
  const db = { squad: { profiles: { zinat: prof, milad: prof, niloufar: prof, arian: prof, farzad: prof, shaghayegh: prof },
    main: { niloufar: { avgMin: 150, testsTarget: 25, targetBand: 7, examDate: "2027-03-06" } },
    days: { "2026-11-09": { niloufar: 90 * M } }, skills: { "2026-11-09": { niloufar: { listening: 60 * M, vocab: 30 * M } } },
    tests: { niloufar: { c17t1: { book: 17, test: 1, tries: { t1: { date: "2026-11-02", parts: P4, score: { L: 30, R: 33, W: 6, S: 6.5 } },
                                                               t2: { date: "2026-11-09", parts: P4, score: { L: 35, R: 35 } } } } } },
    mocks: { niloufar: { m1: { institute: "Safir", date: "2026-11-05", result: { L: 7, R: 7.5, W: 6, S: 6.5, overall: 7 } } } } } };
  const page = await openPage(browser, base, { mode: "db", when: DAYS.Wednesday, me: "niloufar", db });
  const click = async sel => { await page.click(sel); await page.clock.runFor(400); };
  const screen = () => page.evaluate(() => document.querySelector(".screen.on").id);
  const visible = sel => page.$eval(sel, el => !!el.offsetParent).catch(() => false);
  await pickMe(page, "niloufar"); await nav(page, "me");
  ok(await page.$eval('[data-mtab="plan"]', b => b.classList.contains("on")), "ME opens on PLAN");
  ok(await visible('#mePlan [data-gtab="main"]') && await visible('#mePlan [data-gtab="week"]'), "PLAN shows MAIN GOAL | WEEKLY PLAN right at the top");
  ok(await visible("#glWeek") && !(await visible("#meBody")), "PLAN opens on the weekly plan; no progress cards on PLAN");
  await click('#mePlan [data-gtab="main"]');
  ok(await screen() === "me" && await visible("#glMain") && /Mock exams/.test(await page.$eval("#glMain", x => x.textContent)), "MAIN GOAL (with mock exams) opens inside ME, no other page");
  await click('#mePlan [data-gtab="week"]');
  await click('#glWeek [data-gact="wk+"]');
  ok(/14 Nov/.test(await page.$eval("#glWeek", x => x.textContent)) && /filled in from your main goal/.test(await page.$eval("#glWeek", x => x.textContent)), "PLAN NEXT WEEK opens next week in the same place");
  await click('[data-gact="saveweek"]');
  const saved = await page.evaluate(() => { const p = window.__FAKE_DB__.squad.plans; return p && p["2026-11-14"] && p["2026-11-14"].niloufar; });
  ok(saved && saved.daily === 150, "next week's daily goal = main goal (2h 30), saved");
  ok(await page.$$eval('#glWeek .gl-pick[data-gact="plantest"]', x => x.length) === 1, "step 3: a clear '+ choose this week's test' button");
  // to-do: add two, tick one, delete one — saved at once, no SAVE
  await page.fill("#tdIn", "learn 30 words"); await page.press("#tdIn", "Enter"); await page.clock.runFor(400);
  await page.fill("#tdIn", "shadowing 15 min"); await click("#glWeek [data-tadd]");
  await click("#glWeek [data-tdo]");
  let todo = await page.evaluate(() => Object.values(window.__FAKE_DB__.squad.plans["2026-11-14"].niloufar.todo || {}));
  ok(todo.length === 2 && todo.filter(t => t.done).length === 1, `to-do: 2 added, 1 ticked (${JSON.stringify(todo.map(t => [t.text, t.done]))})`);
  await click("#glWeek [data-tdel]");
  todo = await page.evaluate(() => Object.values(window.__FAKE_DB__.squad.plans["2026-11-14"].niloufar.todo || {}));
  ok(todo.length === 1, "to-do: one deleted");
  await click('[data-mtab="prog"]');
  ok(await visible("#meBody .mx-wrow") && await page.$$eval("#meBody .mx-dots", x => x.length) === 0, "PROGRESS has this week (hours only, no skill dots)");
  ok(await visible('#meBody [data-mact="addtest"]') && await visible("#meBody .mx-sbar") && await visible('#meBody [data-mact="road"]'), "PROGRESS: time split, road, practice tests");
  ok(!/Mock exams &/.test(await page.$eval("#meBody", x => x.textContent)), "no mock row in PROGRESS (mocks are planned in MAIN GOAL)");
  ok(await page.$$eval("#meBody .sc-svg", x => x.length) === 0, "MY BANDS starts closed");
  await click("#meBody [data-scopen]");
  const lines = await page.$$eval("#meBody .sc-svg polyline", x => x.length);
  ok(lines === 5, `band chart: a line for L, R, W, S and overall (${lines})`);
  const det = await page.$eval("#meBody .sc-det", x => x.textContent);
  ok(/C17·T1/.test(det) && /L 8 · R 8/.test(det), `the last point is shown: 35/40 → band 8 (${det.trim()})`);
  await click('#meBody [data-sci="1"]');
  ok(/Mock · Safir/.test(await page.$eval("#meBody .sc-det", x => x.textContent)) && /Overall 7/.test(await page.$eval("#meBody .sc-det", x => x.textContent)), "tap a point: the mock's bands + overall");
  await click('#meBody [data-scr="month"]');
  ok(/November 2026 · 3 results/.test(await page.$eval("#meBody .sc-det", x => x.textContent)), "MONTH: one point, the average of November's 3 results");
  await click('#meBody [data-scr="week"]');
  ok(await page.$$eval('#meBody .sc-svg [data-sci]', x => x.length) === 2, "WEEK: one point per week (2 weeks: 31 Oct, 7 Nov)");
  await click('#meBody [data-mact="alltests"]');
  ok(await page.$$eval("#txBody .sc-svg", x => x.length) === 1, "the band chart is on top of PRACTICE TESTS too");
  const d = await denied(page); ok(d.length === 0, `no refused writes (planning)${d.length ? " → " + d.join(", ") : ""}`);
  await finish(page, "planning");
}

async function ghostBehindShelf(browser, base) {
  console.log("a ghost dropped on the bottom shelf hides behind the thing there (fake Firebase)");
  const prof = { goal: 150 }, at = Date.parse(DAYS.Wednesday);
  const db = { squad: { profiles: { zinat: prof, milad: prof, niloufar: prof, arian: prof, farzad: prof, shaghayegh: prof },
    ghosts: { g1: { name: "Mahsa", key: "mahsa", color: "#5E9EFF", at }, g2: { name: "Sara", key: "sara", color: "#FF6F91", at } },
    ghostpos: { g1: { x: 121, y: 122, at }, g2: { x: 120, y: 280, at } } } };   // g1 on the first cup, g2 on the floor
  const page = await openPage(browser, base, { mode: "db", when: DAYS.Wednesday, me: "zinat", db });
  await pickMe(page, "zinat"); await nav(page, "hall");
  const r = await page.evaluate(() => {
    const g1 = document.querySelector('.hall-gh[data-gh="g1"]'), g2 = document.querySelector('.hall-gh[data-gh="g2"]');
    return { behind: g1 && g1.classList.contains("behind"), front: g1 && g1.nextElementSibling && g1.nextElementSibling.classList.contains("cup"), g2: g2 && !g2.classList.contains("behind") };
  });
  ok(r.behind && r.front, "Mahsa on the first cup: behind it, the cup is drawn in front");
  ok(r.g2, "Sara on the floor: not behind anything");
  await finish(page, "shelf");
}

async function anonAuth(browser, base) {
  console.log("anonymous sign-in before any database access (fake Firebase)");
  const fs_ = fs.readFileSync(path.join(FAKE, "firebase-database.js"), "utf8");
  ok(/auth != null/.test(fs_), "the fake database enforces the auth rules");
  const prof = { goal: 150 };
  const db = { squad: { profiles: { zinat: prof, milad: prof, niloufar: prof, arian: prof, farzad: prof, shaghayegh: prof } } };
  // sign-in fails twice (no VPN), then works: the app retries every 5 s and then loads the squad
  const page = await openPage(browser, base, { mode: "db", when: DAYS.Wednesday, me: "zinat", db, authFail: 2 });
  ok(/Can't sign in/.test(await page.$eval("#toast", x => x.textContent)), "a failed sign-in shows the VPN hint");
  ok(await page.evaluate(() => !window.__FAKE_AUTH__.currentUser), "not signed in yet: nothing loaded");
  await page.clock.runFor(11000);
  ok(await page.evaluate(() => window.__FAKE_AUTH__.tries) === 3 && await page.evaluate(() => !!window.__FAKE_AUTH__.currentUser), "retried every 5 s, signed in on the 3rd try");
  await pickMe(page, "zinat"); await nav(page, "home");
  ok(await page.evaluate(() => document.querySelector("#home.on") !== null), "after sign-in the squad loads and Zinat gets in");
  const d = await denied(page); ok(d.length === 0, `no refused reads or writes (auth)${d.length ? " → " + d.join(", ") : ""}`);
  await finish(page, "auth");
  // Authentication not set up in the Firebase console: say so, don't blame the VPN
  const p2 = await openPage(browser, base, { mode: "db", when: DAYS.Wednesday, me: "zinat", db, authFail: 1, authCode: "auth/configuration-not-found" });
  const msg = await p2.$eval("#toast", x => x.textContent);
  ok(/Anonymous sign-in is off in Firebase/.test(msg) && /configuration-not-found/.test(msg) && !/VPN/.test(msg), `a console problem names itself, not the VPN (${msg})`);
  await finish(p2, "auth setting");
}

async function speakingCorner(browser, base) {
  console.log("speaking corner: hub, bookcase book → book reader + PDF (demo data)");
  const IN_WEEK = "2026-11-16T10:00:00+03:30";
  let page = await openPage(browser, base, { mode: "demo", when: IN_WEEK, me: "farzad" });   // no speaking data in the demo
  await pickMe(page, "farzad"); await nav(page, "speak"); await page.clock.runFor(600);
  const hub = await page.$eval("#spBody", x => x.textContent);
  ok(/CASE FILE #01/.test(hub) && /CRIME/.test(hub) && /0\/6/.test(hub), "hub: case file #01 · CRIME · 0/6");
  ok(await page.$eval("#spWeek", x => !x.hidden && x.textContent === "Topic 1"), "hub: Topic 1 pill");
  ok(await page.$$eval("#spBody .sp-row", x => x.length) === 4 && await page.$$eval("#spBody .sp-row.cur", x => x.length) === 1, "hub: Part 1/2/3 + Listen back, Part 1 is current");
  ok(await page.$$eval("#spBody [data-book]", x => x.length) === 0, "hub: no book button (books live only on the study hall shelf)");
  ok(await page.$$eval("#spBody .sp-test", x => x.length) === 3, "hub: 3 word-test tiles");
  ok(await page.$$eval("#spBody .sp-avs img.off", x => x.length) === 6, "hub: 6 greyed avatars (nobody closed the case yet)");
  // the shelf in the study hall is the only way into a book
  await nav(page, "hall");
  ok(await page.$$eval("#sceneArt .case-book", x => x.length) === 1 && await page.$$eval("#sceneArt .case-new", x => x.length) === 1, "hall: the Crime book is real in the bookcase (2nd row, first from the left), tagged NEW");
  ok(await page.$$eval("#shelfCard", x => x.length) === 0, "hall: no separate shelf card under the scene");
  await page.click("#sceneArt .case-book"); await page.clock.runFor(300);
  const sh = await page.$eval("#shBody", x => x.textContent);
  ok(/CRIME/.test(sh) && /Week 1 · open since 15 Nov/.test(sh) && /47 words · 3 levels · Part 1–3 models · 30-question word tests/.test(sh), "shelf sheet: title, week, dates and contents");
  ok(await page.$eval('#shBody a[download]', a => a.getAttribute("href")) === "books/week-01.pdf", "shelf sheet: DOWNLOAD PDF");
  await page.click("#shBody [data-book]"); await page.clock.runFor(800);
  const bk = await page.evaluate(() => ({ on: document.getElementById("bookView").classList.contains("on"), sheet: document.getElementById("shelfSheet").classList.contains("on"), src: document.getElementById("bkFrame").src, pdf: document.getElementById("bkPdf").getAttribute("href"), dl: document.getElementById("bkPdf").hasAttribute("download") }));
  ok(bk.on && !bk.sheet && bk.src.endsWith("/books/week-01.html"), `shelf sheet: Read opens the book in the reader (${bk.src.replace(base, "")})`);
  ok(bk.pdf === "books/week-01.pdf" && bk.dl, "the reader has a PDF download link");
  const pages = await page.frameLocator("#bkFrame").locator(".page").count();
  ok(pages > 10, `the book's pages are inside the reader (${pages})`);
  const pdf = await page.request.get(base + "/books/week-01.pdf");
  ok(pdf.ok() && (await pdf.body()).slice(0, 4).toString() === "%PDF", "books/week-01.pdf downloads as a PDF");
  await page.evaluate(() => history.back()); await page.clock.runFor(400);
  ok(await page.evaluate(() => document.querySelector(".screen.on").id) === "hall", "Back from the book → the study hall");
  await finish(page, "speaking");
  // before the first week: no case, and no book on the shelf yet
  page = await openPage(browser, base, { mode: "demo", when: DAYS.Wednesday, me: "niloufar" });
  await pickMe(page, "niloufar"); await nav(page, "speak"); await page.clock.runFor(600);
  ok(/NO CASE YET/.test(await page.$eval("#spBody", x => x.textContent)), "11 Nov (before the first topic): NO CASE YET");
  await nav(page, "hall");
  ok(await page.$$eval("#sceneArt .case-book", x => x.length) === 0, "11 Nov: no real book in the bookcase yet");
  await finish(page, "no week");
  // long after the topic's own week: it is still open, Part 1 can be recorded, and its book is no longer NEW
  page = await openPage(browser, base, { mode: "demo", when: "2026-12-28T15:00:00+03:30", me: "farzad" });
  await pickMe(page, "farzad"); await nav(page, "speak"); await page.clock.runFor(600);
  ok(/CRIME/.test(await page.$eval("#spBody", x => x.textContent)), "28 Dec: the Crime topic is still open");
  ok(await page.$$eval("#spBody [data-topic]", x => x.length) === 0, "one topic: no topic tabs");
  await page.click('#spBody [data-sp="p1"]'); await page.clock.runFor(300); await page.waitForTimeout(300); await page.clock.runFor(300);
  ok(/QUESTION 1 OF 6/.test(await page.$eval("#sp1Body", x => x.textContent)), "28 Dec: Part 1 opens");
  await nav(page, "hall");
  ok(await page.$eval("#sceneArt .case-new", x => x.textContent) === "CRIME", "28 Dec: the book is in the bookcase, tagged CRIME without NEW");
  await finish(page, "always open");
  // two topics: the newest opens first, the older one can be picked
  const w1 = JSON.parse(fs.readFileSync(path.join(ROOT, "content/weeks/week-01-crime.json"), "utf8"));
  page = await openPage(browser, base, { mode: "demo", when: "2026-12-28T15:00:00+03:30", me: "farzad" });
  await page.route(/content\/weeks\/index\.json/, r => r.fulfill({ json: ["week-01-crime.json", "week-02-test.json"] }));
  await page.route(/week-02-test\.json/, r => r.fulfill({ json: { ...w1, id: "week-02", topic: "Travel", caseNo: "02", start: "2026-12-20", end: "2026-12-26" } }));
  await page.reload(); await page.clock.runFor(2500);
  await pickMe(page, "farzad"); await nav(page, "speak"); await page.clock.runFor(600);
  const title = () => page.$eval("#spBody .sp-case h2", x => x.textContent);
  ok(await title() === "TRAVEL" && await page.$$eval("#spBody [data-topic]", x => x.length) === 2, "two topics: tabs show, the newest is open");
  await page.click('#spBody [data-topic="week-01"]'); await page.clock.runFor(400);
  ok(await title() === "CRIME", "two topics: the older one can be picked");
  await finish(page, "two topics");
}

async function speakingRecorder(browser, base) {
  console.log("speaking recorder: Part 1, send, listen back (fake Firebase with the voices rule, fake microphone)");
  const prof = { goal: 150 }, WHEN = "2026-11-16T10:00:00+03:30";
  const db = { squad: { profiles: { zinat: prof, milad: prof, niloufar: prof, arian: prof, farzad: prof, shaghayegh: prof } } };
  let page = await openPage(browser, base, { mode: "db", when: WHEN, me: "arian", db, mic: true });
  const until = async (fn, label) => { for (let i = 0; i < 60; i++) { if (await page.evaluate(fn)) return true; await page.clock.runFor(50); await page.waitForTimeout(50); } ok(false, "timed out: " + label); return false; };
  const screen = () => page.evaluate(() => document.querySelector(".screen.on").id);
  await pickMe(page, "arian"); await nav(page, "speak"); await page.clock.runFor(600);
  ok(await page.$$eval("#spBody .stage img", x => x.length) >= 3, "hub: the stage with Arian at the mic");
  await page.click('#spBody [data-sp="p1"]'); await until(() => document.querySelector("#sp1.on"), "Part 1 opens");
  ok(await page.$$eval("#sp1 .sp-segs i", x => x.length) === 6 && /QUESTION 1 OF 6/.test(await page.$eval("#sp1Body", x => x.textContent)), "Part 1: 6 progress segments, QUESTION 1 OF 6");
  ok(await page.$$eval("#sp1Stage .onair", x => x.length) === 0, "the ON AIR sign is off before recording");
  // question 1: 24 seconds, stopped by hand
  await page.click('[data-p1="rec"]'); await until(() => document.querySelector('[data-p1="stop"]'), "recording starts");
  ok(await page.$$eval("#sp1Stage .onair", x => x.length) === 1 && /recording/.test(await page.$eval("#sp1Body .lab", x => x.textContent)), "recording: ON AIR lights up, the card says recording");
  await page.clock.runFor(24000);
  ok(await page.$eval("#spTime", x => x.textContent) === "0:24", "the timer counts (0:24)");
  await page.click('[data-p1="stop"]'); await until(() => document.querySelector('[data-p1="next"]'), "the take is saved");
  ok(/0:24/.test(await page.$eval("#sp1Body .sp-ans", x => x.textContent)), "Your answer · 0:24, with play");
  await page.click('[data-p1="next"]'); await page.clock.runFor(200);
  // question 2: left running, stops by itself at 0:40
  await page.click('[data-p1="rec"]'); await until(() => document.querySelector('[data-p1="stop"]'), "recording 2 starts");
  await page.clock.runFor(41000); await until(() => document.querySelector('[data-p1="next"]'), "auto-stop at 0:40");
  ok(/0:40/.test(await page.$eval("#sp1Body .sp-ans", x => x.textContent)), "recording stops by itself at 0:40");
  await page.click('[data-p1="next"]'); await page.clock.runFor(200);
  for (let i = 0; i < 4; i++) { await page.click('[data-p1="skip"]'); await page.clock.runFor(200); }
  const sum = await page.$eval("#sp1Body", x => x.textContent);
  ok(/2 \/ 6 ANSWERED/.test(sum) && /1m 04s of English · average 32 sec/.test(sum), "summary: 2 / 6 answered · 1m 04s · average 32 sec");
  ok((await page.evaluate(() => window.__READS__ || [])).length === 0, "nothing sent yet, no voice downloaded");
  await page.click('[data-p1="send"]'); await until(() => document.querySelector("#splb.on"), "sent → listen back");
  const D = await page.evaluate(() => window.__FAKE_DB__);
  const voices = Object.values(((D.voices || {})["week-01"] || {}).arian || {}), answers = Object.values((((D.squad.speaking || {})["week-01"] || {}).answers || {}).arian || {});
  ok(voices.length === 2 && voices.every(v => v.data && /^audio\//.test(v.mime) && v.dur > 0), `2 voices saved under voices/week-01/arian (${voices.map(v => v.mime + " " + v.dur + "s").join(", ")})`);
  ok(answers.length === 2 && answers.every(a => a.part === 1 && a.sent && !a.data), "2 answer cards under squad/speaking (no audio in them)");
  ok(D.squad.speaking["week-01"].progress.arian.p1, "Part 1 stamped");
  ok((await denied(page)).length === 0, `no refused writes (voices)${(await denied(page)).length ? " → " + (await denied(page)).join(", ") : ""}`);
  ok(/Part 1 sent · case file 1\/6 stamped/.test(await page.$eval("#splbBody", x => x.textContent)) && /CASE 1\/6/.test(await page.$eval("#splbCase", x => x.textContent)), "listen back: Part 1 sent · case file 1/6 stamped");
  ok(await page.$$eval("#splbBody [data-save]", x => x.length) === 2, "your 2 answers, each with save my voice");
  ok((await page.evaluate(() => window.__READS__ || [])).length === 0, "the lists load without downloading audio");
  await page.click('#splbBody [data-play^="v:"]'); await page.clock.runFor(300); await page.waitForTimeout(200);
  ok((await page.evaluate(() => window.__READS__ || [])).some(p => p.startsWith("voices/week-01/arian/")), "play fetches that one voice");
  await page.evaluate(() => history.back()); await page.clock.runFor(400);
  ok(await screen() === "speak" && /voice sent/.test(await page.$eval("#spBody", x => x.textContent)), "Back → speaking corner; Part 1 shows voice sent");
  await finish(page, "recorder");
  // a blocked microphone says so
  page = await openPage(browser, base, { mode: "demo", when: WHEN, me: "arian", micBlocked: true });
  await pickMe(page, "arian"); await nav(page, "speak"); await page.clock.runFor(600);
  await page.click('#spBody [data-sp="p1"]'); await page.clock.runFor(300); await page.waitForTimeout(200);
  await page.click('[data-p1="rec"]'); await page.clock.runFor(300); await page.waitForTimeout(200);
  ok(/microphone is blocked/.test(await page.$eval("#sp1Body", x => x.textContent)), "mic permission denied → a clear message");
  await finish(page, "mic blocked");
  // demo: Milad's and Niloufar's Part 1 are in the squad's answers
  page = await openPage(browser, base, { mode: "demo", when: WHEN, me: "farzad" });
  await pickMe(page, "farzad"); await nav(page, "speak"); await page.clock.runFor(600);
  await page.click('#spBody [data-sp="lb"]'); await page.clock.runFor(400);
  const rows = await page.$$eval("#splbBody .sp-ans b", x => x.map(b => b.textContent));
  ok(rows.length === 2 && /Milad · Part 1/.test(rows[0]) && /Niloufar · Part 1/.test(rows[1]), `squad's answers, newest first (${rows.join(" | ")})`);
  await finish(page, "listen back");
}

(async () => {
  staticChecks();
  const srv = await serve(), base = `http://localhost:${srv.address().port}`;
  // CI uses the Google Chrome that GitHub's Ubuntu runner already has (PW_CHANNEL=chrome): no browser download
  // a fake microphone (a beep) that needs no permission prompt, for the speaking recorder
  const args = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];
  const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL, args } : { args });
  try {
    await screensEveryDay(browser, base);
    await lanternGift(browser, base);
    await writesUnderRules(browser, base);
    await backButton(browser, base);
    await backLeavesApp(browser, base);
    await fixMyData(browser, base);
    await mePlanning(browser, base);
    await ghostBehindShelf(browser, base);
    await anonAuth(browser, base);
    await speakingCorner(browser, base);
    await speakingRecorder(browser, base);
  } catch (e) { ok(false, "test crashed: " + e.message); }
  await browser.close(); srv.close();
  console.log(failed ? `\n${failed} check(s) FAILED` : "\nall checks passed");
  process.exit(failed ? 1 : 0);
})();
