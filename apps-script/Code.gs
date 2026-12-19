/**
 * Rao's Art Café – "Push to live" controller.
 *
 * Deploy as a Web app (Execute as: Me, Who has access: Anyone). The admin page (admin.html) calls it
 * with a passcode.  One push does two things, in this order:
 *   1. checks the staging page code is valid and builds the live version of it
 *   2. backs up the Main tab, then copies the R&D tab into the Main tab (values)
 *   3. publishes the new code: staging.html -> index.html in the GitHub repo
 *
 * Settings live in  Project Settings > Script properties  (never in the page):
 *   ADMIN_PASSCODE   the passcode you type on the admin page
 *   GH_TOKEN         GitHub fine-grained token: only this repo, permission "Contents: Read and write"
 *   GH_REPO          e.g. vinod-gowda/raos-art-cafe-menu
 *   GH_BRANCH        main
 *   RD_SHEET_ID      id of the spreadsheet that holds the R&D tab   (the long id in its URL)
 *   RD_TAB           name of the R&D tab, e.g. R&D
 *   MAIN_SHEET_ID    id of the spreadsheet that holds the Main tab (same id if they are tabs of one file)
 *   MAIN_TAB         name of the Main tab (the one that is published to the web)
 */

const KEEP_BACKUPS = 10;

function doGet() {
  return ContentService.createTextOutput("Rao's publish controller is running.");
}

function doPost(e) {
  let out;
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    auth_(body.passcode);
    if (body.action === "status") out = status_();
    else if (body.action === "push") out = push_(body);
    else throw new Error("Unknown action");
    out.ok = true;
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------ helpers ------------------------------ */
function prop_(k) {
  const v = PropertiesService.getScriptProperties().getProperty(k);
  if (!v) throw new Error("Setup incomplete: script property " + k + " is missing");
  return v;
}
function auth_(given) {
  const want = prop_("ADMIN_PASSCODE");
  const a = String(given || ""), ok = a.length === want.length && a.split("").reduce((d, ch, i) => d | (ch.charCodeAt(0) ^ want.charCodeAt(i)), 0) === 0;
  if (!ok) { Utilities.sleep(1500); throw new Error("Wrong passcode"); }
}
function tab_(idKey, nameKey) {
  const ss = SpreadsheetApp.openById(prop_(idKey));
  const sh = ss.getSheetByName(prop_(nameKey));
  if (!sh) throw new Error("Tab not found: " + prop_(nameKey));
  return { ss: ss, sh: sh };
}
function values_(sh) {
  const v = sh.getDataRange().getValues();
  while (v.length && v[v.length - 1].every(c => c === "" || c === null)) v.pop();   // trailing blank rows
  return v;
}
function same_(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

/* ---- code promotion: staging.html -> index.html (pure function, unit-tested outside Apps Script) ---- */
function promote_(src) {
  let out = src
    .replace(/<!--@STAGING-->[\s\S]*?<!--@\/STAGING-->\s*/g, "")
    .replace(/\/\*@STAGING\*\/[\s\S]*?\/\*@\/STAGING\*\/\s*/g, "")
    .replace(/const IS_STAGING = true;/, "const IS_STAGING = false;")
    .replace(/const SHEET_RD\s*=\s*"[^"]*";/, 'const SHEET_RD   = "";');
  if (/@\/?STAGING/.test(out) || /stagingTag/.test(out.replace(/getElementById\("stagingTag"\)/g, ""))
      || out.indexOf("const IS_STAGING = false;") < 0 || out.indexOf("const SHEET_MAIN") < 0 || out.indexOf("</html>") < 0)
    throw new Error("staging.html is not in the expected shape - nothing was changed");
  return out;
}

/* ------------------------------ GitHub ------------------------------ */
function gh_(path, opts) {
  const o = opts || {};
  const res = UrlFetchApp.fetch("https://api.github.com/repos/" + prop_("GH_REPO") + "/contents/" + path + (o.method === "put" ? "" : "?ref=" + prop_("GH_BRANCH")), {
    method: o.method || "get",
    muteHttpExceptions: true,
    contentType: o.payload ? "application/json" : undefined,
    payload: o.payload ? JSON.stringify(o.payload) : undefined,
    headers: { Authorization: "Bearer " + prop_("GH_TOKEN"), Accept: o.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }
  });
  const code = res.getResponseCode();
  if (code >= 300) throw new Error("GitHub said " + code + " for " + path + ": " + res.getContentText().slice(0, 160));
  return o.raw ? res.getContentText() : JSON.parse(res.getContentText());
}

/* ------------------------------ actions ------------------------------ */
function status_() {
  const rd = tab_("RD_SHEET_ID", "RD_TAB"), main = tab_("MAIN_SHEET_ID", "MAIN_TAB");
  const rdV = values_(rd.sh), mainV = values_(main.sh);
  const out = { rdRows: rdV.length, mainRows: mainV.length, dataInSync: same_(rdV, mainV),
                lastPush: PropertiesService.getScriptProperties().getProperty("LAST_PUSH") || "never" };
  try {
    const staging = gh_("staging.html", { raw: true }), live = gh_("index.html", { raw: true });
    out.codeInSync = promote_(staging) === live;
  } catch (err) { out.codeInSync = null; out.codeNote = String(err.message || err); }
  return out;
}

function push_(body) {
  const doData = body.data !== false, doCode = body.code !== false;
  if (!doData && !doCode) throw new Error("Nothing selected to push");
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error("Another push is running - try again in a minute");
  try {
    const log = [];
    // 1. validate everything before touching anything
    let rdV = null, newIndex = null;
    if (doData) {
      rdV = values_(tab_("RD_SHEET_ID", "RD_TAB").sh);
      if (rdV.length < 5) throw new Error("The R&D tab has only " + rdV.length + " rows - refusing to push an empty menu");
    }
    if (doCode) newIndex = promote_(gh_("staging.html", { raw: true }));

    // 2. data: back up Main, then copy R&D into it
    if (doData) {
      const m = tab_("MAIN_SHEET_ID", "MAIN_TAB");
      const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH.mm");
      m.sh.copyTo(m.ss).setName("Backup " + stamp);
      m.ss.getSheets().filter(s => /^Backup /.test(s.getName())).map(s => s.getName()).sort().reverse()
        .slice(KEEP_BACKUPS).forEach(n => m.ss.deleteSheet(m.ss.getSheetByName(n)));
      m.sh.clearContents();
      const width = rdV.reduce((w, r) => Math.max(w, r.length), 1);
      m.sh.getRange(1, 1, rdV.length, width).setValues(rdV.map(r => r.concat(new Array(width - r.length).fill(""))));
      SpreadsheetApp.flush();
      log.push("Main tab updated from R&D (" + rdV.length + " rows). Old version saved as 'Backup " + stamp + "'.");
    }

    // 3. code: staging.html -> index.html
    if (doCode) {
      const cur = gh_("index.html");
      gh_("index.html", { method: "put", payload: {
        message: "Promote staging to live (admin push)",
        content: Utilities.base64Encode(Utilities.newBlob(newIndex).getBytes()),
        sha: cur.sha, branch: prop_("GH_BRANCH") } });
      log.push("Design published: staging.html copied to index.html. The site updates in about a minute.");
    }
    PropertiesService.getScriptProperties().setProperty("LAST_PUSH", new Date().toISOString());
    return { log: log };
  } finally { lock.releaseLock(); }
}
