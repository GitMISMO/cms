/* Click through the whole CMS with empty records, as a stranger's browser would, and fail on any
   script error (review, 7 Nov 2026). The page is served from this repository; the shared sign-in
   and MISMO's relay are stood in for, answering every read with an empty record set, so nothing
   here touches the real records or saves anything. The full click-through with the real records
   runs in cms-data, which is private.

   It also scans every view, record panel and panel tab, in light and dark, and the pages beside the CMS, for
   accessibility problems with axe-core (CN-311, cms-a11y, Dec 6, 2026: WCAG 2.1 A and AA rules, among them labels,
   names, contrast and keyboard use) and fails on any it finds.

   Run: node tests/click-through.js   (needs playwright and its Chromium, and axe-core) */
"use strict";
const { chromium } = require("playwright");
const CLOCK = require("./clock.js");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const A11Y_RULES = { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, preload: false };  /* preload off: it fetches stylesheets, which the page safety list rightly refuses */
/* Accessibility scan of what is on screen now: one line per rule broken, with up to three places it is broken. */
async function a11y(page) {
  if (!(await page.evaluate(() => !!window.axe))) await page.evaluate(AXE);
  const r = await page.evaluate(o => window.axe.run(document, o), A11Y_RULES);
  return r.violations.map(v => "accessibility: " + v.id + " (" + v.impact + ", " + v.nodes.length + "): " + v.help + " at " +
    v.nodes.slice(0, +(process.env.A11Y_SHOW || 3)).map(n => n.target.join(" ") + ((n.any[0] && n.any[0].data && n.any[0].data.contrastRatio) ? " " + n.any[0].data.contrastRatio + ":1 " + n.any[0].data.fgColor + " on " + n.any[0].data.bgColor : "")).join(" | "));
}
const TYPES = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json" };

/* The shared Back-button helper (resources.mismo.org/assets/back.js, owned by Forms and shared pages) is tested as it
   is live, never copied here: MISMO_BACK can point at a local copy instead (for trying a change before it is published). */
let BACK = null;
async function backJs() {
  if (BACK !== null) return BACK;
  try {
    if (process.env.MISMO_BACK) BACK = fs.readFileSync(process.env.MISMO_BACK, "utf8");
    else { const r = await fetch("https://resources.mismo.org/assets/back.js"); BACK = r.ok ? await r.text() : ""; }
  } catch (e) { BACK = ""; }
  return BACK;
}
/* The page from this repository; the shared sign-in, the shared Back helper and the relay stood in for. */
async function serve(page, records, opts) {
  opts = opts || {};
  await page.route("**/*", async route => {
    const u = new URL(route.request().url());
    if (u.hostname === "resources.mismo.org") {
      if (u.pathname === "/assets/session.js") return route.fulfill({ contentType: "application/javascript", body:
        "window.ResourcesSession={token:()=>'t',canEdit:()=>" + (opts.canEdit ? "true" : "false") + ",current:()=>({name:'Test Person',email:'" + (opts.email || "test@mismo.org") + "'}),requireAccess:()=>Promise.resolve(),mount:()=>{}};" });
      if (u.pathname === "/assets/back.js") return route.fulfill({ contentType: "application/javascript", body: await backJs() });
      if (u.pathname.startsWith("/cms/")) {
        let f = path.join(ROOT, u.pathname.slice(5) || "index.html");
        if (f.endsWith(path.sep)) f = path.join(f, "index.html");
        if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
      }
      return route.fulfill({ status: 404, body: "" });
    }
    if (/lambda-url\.[\w-]+\.on\.aws$/.test(u.hostname)) {
      if (opts.fail && opts.fail.test(u.pathname)) return route.fulfill({ status: 500, contentType: "application/json", body: '{"error":"TEST_FAIL"}' });
      if (opts.files) for (const k of Object.keys(opts.files)) if (u.pathname.endsWith("/data/" + k)) return route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: opts.files[k], sha: null }) });
      if (opts.onWrite && route.request().method() === "PUT") { opts.onWrite(u.pathname, route.request().postDataJSON()); return route.fulfill({ contentType: "application/json", body: '{"sha":"s2"}' }); }
      if (route.request().method() !== "GET") return route.fulfill({ status: 403, contentType: "application/json", body: '{"error":"VIEW_ONLY"}' });
      if (/\/file\/portal-data\.json$/.test(u.pathname)) return route.fulfill({ contentType: "application/json", body: JSON.stringify({ content: Buffer.from(records).toString("base64") }) });
      if (/\/data\/db-/.test(u.pathname)) return route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: { docs: {} }, sha: null }) });
      if (/\/data\//.test(u.pathname)) return route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: {}, sha: null }) });
      return route.fulfill({ contentType: "application/json", body: "{}" });
    }
    return route.abort();
  });
}

(async () => {
  const browser = await chromium.launch();
  let failures = 0, steps = 0;
  for (const [width, scheme] of [[1400, "light"], [390, "dark"]]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme });
    await CLOCK.set(ctx);
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", e => errs.push("script error: " + e.message));
    page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_|net::/i.test(m.text())) errs.push("console: " + m.text()); });
    await serve(page, "{}");
    await page.goto("https://resources.mismo.org/cms/");
    await page.waitForSelector("#cms-cover", { state: "detached", timeout: 30000 }).catch(() => errs.push("the page never finished loading"));
    const mark = async name => { steps++; (await a11y(page)).forEach(e => errs.push(e)); if (errs.length) { failures += errs.length; errs.splice(0).forEach(e => console.log("PROBLEM  " + width + "px " + scheme + " @ " + name + ": " + e)); } };
    await mark("load");
    const views = await page.$$eval("[data-view]", b => [...new Set(b.map(x => x.getAttribute("data-view")))]);
    for (const v of views) {
      await page.evaluate(v => { const b = document.querySelector('[data-view="' + v + '"]'); if (b) b.click(); }, v);
      await page.waitForTimeout(500);
      await mark("view " + v);
      /* open the first thing in each view that opens a record panel, then close it */
      const opened = await page.evaluate(() => { const el = [...document.querySelectorAll("[data-pkrow],[data-tdcert],[data-pkcert],[data-tdorg],[data-pkorg]")].find(x => x.offsetParent); if (!el) return false; el.click(); return true; });
      if (opened) {
        await page.waitForTimeout(400); await mark("record panel from " + v);
        const tabs = await page.$$eval("#d-body [data-dtab]", b => b.map(x => x.getAttribute("data-dtab"))).catch(() => []);
        for (const t of tabs) { await page.evaluate(t => { const b = document.querySelector('#d-body [data-dtab="' + t + '"]'); if (b) b.click(); }, t); await page.waitForTimeout(150); await mark("panel tab " + t); }
        await page.evaluate(() => { const c = document.querySelector("#d-close, .dclose"); if (c) c.click(); });
      }
      const text = await page.evaluate(() => document.body.innerText);
      if (/\bNaN\b/.test(text)) { failures++; console.log("PROBLEM  " + width + "px " + scheme + " @ view " + v + ": the page shows NaN"); }
    }
    await ctx.close();
  }
  /* The browser's Back button (CN-033, Jonna, 25 Nov 2026): two menu pages and Back returns to the first, Forward goes
     again; a record's panel and Back closes it and stays on the page; a panel closed with its X leaves no step behind.
     One made-up company, so there is a record to open. Clicks are real clicks: only what a person does makes a step. */
  {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    await CLOCK.set(ctx);
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", e => errs.push("script error: " + e.message));
    page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_|net::/i.test(m.text())) errs.push("console: " + m.text()); });
    await serve(page, JSON.stringify({ organizations: [{ name: "Example Test Company", status: "active", certifications: [], spellings: [] }] }));
    await page.goto("https://resources.mismo.org/cms/");
    await page.waitForSelector("#cms-cover", { state: "detached", timeout: 30000 }).catch(() => errs.push("the page never finished loading"));
    const problem = msg => { failures++; console.log("PROBLEM  Back button: " + msg); };
    const state = () => page.evaluate(() => ({
      view: (document.querySelector('#mismonav button.navlink[aria-current="page"]') || {}).dataset?.view || "",
      panel: document.body.classList.contains("panel-open"), helper: !!window.MismoBack }));
    const go = async v => { await page.click('#mismonav button.navlink[data-view="' + v + '"]'); await page.waitForTimeout(700); };
    const back = async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(900); };
    const openRecord = async () => { await go("records"); await page.click('.view.on .rowbtn[data-org]'); await page.waitForTimeout(700); };
    await page.waitForTimeout(1200);              /* back.js settles on the opening page */
    let st = await state();
    const start = st.view;
    if (!st.helper) problem("the shared Back helper (/assets/back.js) did not load");
    else if (!start) problem("no menu button carries aria-current on the opening page");
    else {
      await go("records"); await go("programs");
      st = await state(); if (st.view !== "programs") problem("Programs did not open: " + JSON.stringify(st));
      await back(); st = await state(); if (st.view !== "records") problem("Back from Programs should land on Companies: " + JSON.stringify(st));
      await page.evaluate(() => history.forward()); await page.waitForTimeout(900);
      st = await state(); if (st.view !== "programs") problem("Forward should go to Programs again: " + JSON.stringify(st));
      await back(); await back(); st = await state(); if (st.view !== start) problem("Back to where the page opened (" + start + "): " + JSON.stringify(st));
      /* a panel: Back closes it first and stays on the page, then goes to the page before */
      await openRecord(); st = await state();
      if (!st.panel) problem("the company did not open in the record panel");
      else {                                       /* a company's panel and each of its tabs, scanned (CN-311) */
        (await a11y(page)).forEach(e => problem("company panel: " + e));
        for (const t of await page.$$eval("#d-body [data-dtab]", b => b.map(x => x.getAttribute("data-dtab"))).catch(() => [])) {
          await page.evaluate(t => { const b = document.querySelector('#d-body [data-dtab="' + t + '"]'); if (b) b.click(); }, t); await page.waitForTimeout(700);   /* let the tab's fade-in finish */
          (await a11y(page)).forEach(e => problem("company panel tab " + t + ": " + e));
        }
      }
      await back(); st = await state(); if (st.panel || st.view !== "records") problem("Back should close the panel and stay on Companies: " + JSON.stringify(st));
      await back(); st = await state(); if (st.view !== start) problem("Back after the panel should go to the page before Companies: " + JSON.stringify(st));
      /* closing the panel with its X leaves no step behind */
      await openRecord();
      await page.click("#d-close"); await page.waitForTimeout(700);
      if ((await state()).panel) problem("the X did not close the panel");
      await back(); st = await state(); if (st.view !== start) problem("after closing the panel with its X, Back should go straight to the page before: " + JSON.stringify(st));
    }
    steps++;
    if (errs.length) { failures += errs.length; errs.forEach(e => console.log("PROBLEM  Back button: " + e)); }
    await ctx.close();
  }
  /* Background problems are never pop-ups (CN-120, Jonna, Nov 30, 2026): with the price list failing to load and
     MISMO Money's payments ten days old, staff see no alert, no System Health and no amber dot, only one quiet line
     in the page; Jonna sees System Health under Setup with a count, a Problem line for each. */
  for (const who of ["staff", "jonna"]) {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    await CLOCK.set(ctx);
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", e => errs.push("script error: " + e.message));
    const old = new Date(CLOCK.now() - 10 * 864e5).toISOString();
    await serve(page, "{}", { email: who === "jonna" ? "jcritchley@mismo.org" : "staff.person@mismo.org", fail: /\/data\/pricing$/, files: { "mismo-money-paid": { writtenAt: old } } });
    await page.goto("https://resources.mismo.org/cms/");
    await page.waitForSelector("#cms-cover", { state: "detached", timeout: 40000 }).catch(() => errs.push("the page never finished loading"));
    await page.waitForTimeout(1500);
    const problem = msg => { failures++; console.log("PROBLEM  System Health (" + who + "): " + msg); };
    const st = await page.evaluate(() => {
      const box = document.getElementById("rc-problems");
      return { alerts: [...document.querySelectorAll('[role="alert"]')].filter(x => x.offsetParent && x.textContent.trim()).map(x => x.textContent.slice(0, 80)),
        fixed: [...document.querySelectorAll("body *")].filter(x => getComputedStyle(x).position === "fixed" && x.offsetParent !== undefined && /load|read|fail|flow|job|feed|overdue|older/i.test(x.textContent || "") && x.getBoundingClientRect().height > 0 && !x.closest("nav,header,.sidenav,.side-foot,#drawer,.mast")).map(x => (x.id || x.className) + ": " + x.textContent.slice(0, 60)),
        line: box ? box.textContent : "", inMain: !!(box && box.closest("main")),
        nav: !!document.querySelector('#mismonav .navlink[data-view="health"]'), amber: !!document.querySelector("#money-sync .ms-dot.old"),
        pip: (document.getElementById("pip-health") || {}).textContent || "" };
    });
    if (st.alerts.length) problem("an alert is showing: " + st.alerts.join(" | "));
    if (st.fixed.length) problem("a pop-up about a background problem is showing: " + st.fixed.join(" | "));
    if (!/price list/.test(st.line) || !st.inMain) problem("the quiet line about the missing price list should be in the page: " + JSON.stringify(st.line));
    if (/GitHub|flow|job|feed/i.test(st.line)) problem("the line names something in the background: " + st.line);
    if (who === "staff") {
      if (st.nav) problem("System Health is in the nav for someone who is not Jonna");
      if (st.amber) problem("the MISMO Money dot is amber for staff");
    } else {
      if (!st.nav) problem("System Health is not in the nav for Jonna");
      if (!(Number(st.pip) >= 2)) problem("the System Health count should be at least 2, is " + JSON.stringify(st.pip));
      await page.click('#mismonav .navlink[data-view="health"]'); await page.waitForTimeout(400);
      const body = await page.evaluate(() => { const v = document.getElementById("view-health"); return v && v.classList.contains("on") ? v.innerText : ""; });
      if (!/Problem[\s\S]*price list/.test(body)) problem("no Problem line for the price list: " + body.slice(0, 300));
      if (!/MISMO Money/.test(body) || !/Since /.test(body)) problem("no Problem line, with since when, for MISMO Money's payments: " + body.slice(0, 300));
    }
    steps++;
    if (errs.length) { failures += errs.length; errs.forEach(e => console.log("PROBLEM  System Health (" + who + "): " + e)); }
    await ctx.close();
  }
  /* Page errors reach the health report (CN-311, cms-errs): an error on an editor's screen is saved once, to
     data/db-page-errors.json, with no email address in it; the same error again the same day saves nothing more. */
  {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
    await CLOCK.set(ctx);
    const page = await ctx.newPage();
    const saved = [];
    await serve(page, "{}", { canEdit: true, onWrite: (p, body) => { if (/db-page-errors$/.test(p)) saved.push(body); } });
    await page.goto("https://resources.mismo.org/cms/");
    await page.waitForSelector("#cms-cover", { state: "detached", timeout: 30000 }).catch(() => {});
    const problem = msg => { failures++; console.log("PROBLEM  page errors: " + msg); };
    await page.evaluate(() => { for (let i = 0; i < 2; i++) window.dispatchEvent(new ErrorEvent("error", { message: "Test failure for someone@example.com", filename: location.href, lineno: 1 })); });
    await page.waitForTimeout(3500);
    steps++;
    const docs = saved.length ? Object.values((saved[saved.length - 1].content || {}).docs || {}) : [];
    if (saved.length !== 1) problem("expected one save of the error, got " + saved.length);
    else if (!docs.length || !/Test failure for \(address\)/.test(docs[0].message) || docs[0].count !== 1 || !docs[0].first || !docs[0].last) problem("the saved error is not as expected: " + JSON.stringify(docs));
    if (JSON.stringify(saved).includes("@")) problem("an email address was saved with the error");
    await ctx.close();
  }
  /* The pages beside the CMS (CN-311): each opened with empty records, light and dark, and scanned. */
  for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith(".html") && f !== "index.html").sort()) {
    for (const scheme of ["light", "dark"]) {
      const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, colorScheme: scheme });
      await CLOCK.set(ctx);
      const page = await ctx.newPage();
      await serve(page, "{}");
      await page.goto("https://resources.mismo.org/cms/" + f).catch(() => {});
      await page.waitForTimeout(1500);
      steps++;
      const found = await a11y(page).catch(e => ["could not be scanned: " + e.message]);
      if (found.length) { failures += found.length; found.forEach(e => console.log("PROBLEM  " + f + " " + scheme + ": " + e)); }
      await ctx.close();
    }
  }
  await browser.close();
  console.log(steps + " steps, " + failures + " problem(s).");
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
