/* GitHub's hourly limit (CN-117, Nov 29, 2026): a forced 429 keeps the save and sends it afterwards.
   The CMS from this repository with empty records, signed in with Edit; the relay is stood in for, nothing is written.
   The first save is answered 429 RATE_LIMITED (reset in 3 seconds). It must not fail, the quiet line must show, a read
   during the pause must not reach the relay, and the same change must be sent and saved once the pause is over.
   Also checks the read timings: busy records every 2 minutes (3 when idle), the Activity log every 15. */
const { chromium } = require("playwright");
const CLOCK = require("./clock.js");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json" };

(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  await CLOCK.set(page);
  let failures = 0; const problem = m => { failures++; console.log("PROBLEM  " + m); };
  const calls = { get: 0, put: 0, saved: null };
  let limitedOnce = false;
  page.on("pageerror", e => problem("script error: " + e.message));
  await page.addInitScript(() => { try { localStorage.removeItem("mismo:relay-paused-until"); } catch (e) {} });
  await page.route("**/*", async route => {
    const u = new URL(route.request().url()), m = route.request().method();
    if (u.hostname === "resources.mismo.org") {
      if (u.pathname === "/assets/session.js") return route.fulfill({ contentType: "application/javascript", body:
        "window.ResourcesSession={token:()=>'t',canEdit:()=>true,current:()=>({name:'Test Person',email:'test@mismo.org'}),requireAccess:()=>Promise.resolve(),mount:()=>{}};" });
      if (u.pathname === "/assets/back.js") return route.fulfill({ contentType: "application/javascript", body: "" });
      if (u.pathname.startsWith("/cms/")) {
        const f = path.join(ROOT, u.pathname.slice(5) || "index.html");
        if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
      }
      return route.fulfill({ status: 404, body: "" });
    }
    if (/lambda-url\.[\w-]+\.on\.aws$/.test(u.hostname)) {
      if (m === "PUT" && /\/data\/db-rate-test$/.test(u.pathname)) {
        calls.put++;
        if (!limitedOnce) { limitedOnce = true; return route.fulfill({ status: 429, contentType: "application/json", body: '{"error":"RATE_LIMITED","message":"API rate limit exceeded","retryAfter":3}' }); }
        calls.saved = route.request().postData();
        return route.fulfill({ contentType: "application/json", body: '{"sha":"s2"}' });
      }
      if (m !== "GET") return route.fulfill({ status: 403, contentType: "application/json", body: '{"error":"VIEW_ONLY"}' });
      calls.get++;
      if (/\/file\/portal-data\.json$/.test(u.pathname)) return route.fulfill({ contentType: "application/json", body: JSON.stringify({ content: Buffer.from("{}").toString("base64") }) });
      if (/\/data\/db-/.test(u.pathname)) return route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: { docs: {} }, sha: "s1" }) });
      if (/\/data\//.test(u.pathname)) return route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: {}, sha: null }) });
      return route.fulfill({ contentType: "application/json", body: "{}" });
    }
    return route.abort();
  });
  await page.goto("https://resources.mismo.org/cms/");
  await page.waitForSelector("#cms-cover", { state: "detached", timeout: 30000 }).catch(() => problem("the page never finished loading"));
  const t = await page.evaluate(() => window.CMS_READ_TIMES && { busy: CMS_READ_TIMES.busy, idle: CMS_READ_TIMES.idle, slow: CMS_READ_TIMES.slow, cycle: CMS_READ_TIMES.every("cycle-state"), act: CMS_READ_TIMES.every("activity") });
  if (!t || t.busy !== 120000 || t.idle !== 180000 || t.slow !== 900000 || t.cycle < 120000 || t.act !== 900000) problem("read timings are not 2 / 3 / 15 minutes: " + JSON.stringify(t));
  await page.evaluate(() => {
    window.__state = "pending";
    window.claude.use("db").then(db => db.collection("rate-test").doc("x").set({ note: "kept through the limit" }))
      .then(() => { window.__state = "saved"; }, e => { window.__state = "failed: " + e.message; });
  });
  await page.waitForTimeout(1200);
  let st = await page.evaluate(() => ({ s: window.__state, paused: MISMO_RELAY_LIMIT.paused(), note: (document.getElementById("relay-limit-note") || {}).textContent || "" }));
  if (st.s !== "pending") problem("during the pause the save should be waiting, but it is " + st.s);
  if (!st.paused) problem("a 429 did not pause relay reads");
  if (!/will save in a few minutes/.test(st.note)) problem("no quiet line while the save waits");
  if (/GitHub|relay|flow|job/i.test(st.note)) problem("the quiet line names something in the background (CN-120): " + st.note);
  const before = calls.get;
  const readDuring = await page.evaluate(() => window.CMS_READ("anything").then(v => v === null ? "null" : "data"));
  if (calls.get !== before) problem("a read during the pause reached the relay");
  if (readDuring !== "null") problem("a read during the pause should come back empty");
  /* polled with page.evaluate, not page.waitForFunction: waitForFunction compiles its test with eval, which the page
     safety list (Content-Security-Policy, CN-227) rightly refuses, so it gave up at once */
  for (const end = Date.now() + 15000; Date.now() < end && await page.evaluate(() => window.__state === "pending"); ) await page.waitForTimeout(250);
  st = await page.evaluate(() => ({ s: window.__state, note: !!document.getElementById("relay-limit-note") }));
  if (st.s !== "saved") problem("after the pause the save should have gone through, but it is " + st.s);
  if (calls.put !== 2) problem("expected the save to be sent twice (limited, then saved), sent " + calls.put);
  if (!calls.saved || !/kept through the limit/.test(calls.saved)) problem("the change that was saved is not the one that was kept");
  if (st.note) problem("the quiet line stayed after the save went through");
  await browser.close();
  console.log("Rate limit: " + (failures ? failures + " problem(s)." : "a forced 429 kept the change and saved it after the pause. 0 problem(s)."));
  process.exit(failures ? 1 : 0);
})();
