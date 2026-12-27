/**
 * Kaziranga communities: the Google Sheets backend.
 *
 * Two spreadsheets, both made by setup() below:
 *
 *  1. "Kaziranga Communities – Workspace"  (heads edit this)
 *       About            one row per community: head, photo, note, links
 *       <one tab each>   that community's events, one row per event
 *     The website reads it through doGet() and shows it on each community's
 *     page (cached about 5 minutes). WhatsApp is one community for the whole
 *     house, saved in the portal (Community pages), so its column here is not used.
 *
 *  2. "Kaziranga Communities – Join requests"  (the website writes this)
 *       All requests     every join request
 *       <one tab each>   that community's requests only
 *     Each "Join community" form sent from the portal arrives via doPost().
 *
 * Set up once:
 *  1. script.google.com → New project, paste this file, save.
 *  2. Run setup() once and allow access. It makes both spreadsheets, a random
 *     SECRET, and logs their links (View → Logs / Execution log).
 *  3. Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone.
 *  4. Put the /exec URL in COMMUNITY_SHEET_URL and the logged secret in
 *     COMMUNITY_SHEET_SECRET (.env.local and Vercel), then redeploy the site.
 *
 * "Anyone" only means the URL can be called without a Google sign-in. Reading
 * gives what the public site shows anyway; adding rows needs the SECRET.
 */

var COMMUNITIES = [
  ["anveshan", "Anveshan"],
  ["binary-minds", "Binary Minds"],
  ["codest", "Codest"],
  ["thunder", "Thunder"],
  ["rangmanch", "Rangmanch"],
  ["srijan", "Srijan"],
  ["snap-sphere", "Snap Sphere"],
  ["avatar-esports", "Avatar Esports"],
  ["grandmasters-guild", "The Grandmasters Guild"],
  ["kaziranga-forum", "The Kaziranga Forum"],
  ["kazi-street", "Kazi Street"],
  ["parakram", "Parakram"],
  ["divine-quest", "Divine Quest"],
  ["abhivyakti", "Abhivyakti"],
  ["operation-decode", "Operation Decode"],
];

var ABOUT_TAB = "About";
var ABOUT_COLUMNS = ["Slug (do not change)", "Community", "Head name", "Head photo link", "Note from the head", "Head profile link", "WhatsApp group link (not used)", "Instagram link"];
var EVENT_COLUMNS = ["Title", "Date & time", "Speaker", "Description", "Poster link", "Meet link", "YouTube link", "Winner", "1st runner-up", "2nd runner-up", "Honourable mentions"];
var ALL_TAB = "All requests";

function props() {
  return PropertiesService.getScriptProperties();
}

/** Makes both spreadsheets. Safe to run again: it never makes a second copy. */
function setup() {
  var p = props();
  if (!p.getProperty("SECRET")) p.setProperty("SECRET", Utilities.getUuid() + Utilities.getUuid());

  var work = p.getProperty("WORKSPACE_ID") ? SpreadsheetApp.openById(p.getProperty("WORKSPACE_ID")) : SpreadsheetApp.create("Kaziranga Communities – Workspace");
  p.setProperty("WORKSPACE_ID", work.getId());
  var about = work.getSheetByName(ABOUT_TAB) || work.getSheets()[0].setName(ABOUT_TAB);
  if (about.getLastRow() === 0) {
    header(about, ABOUT_COLUMNS, "#0f5e48");
    about.setColumnWidths(3, 6, 220);
  }
  // A row for each community that has none yet, so running this again adds the new ones.
  var listed = about.getDataRange().getValues().map(function (r) { return r[0]; });
  COMMUNITIES.forEach(function (c) {
    if (listed.indexOf(c[0]) === -1) about.appendRow([c[0], c[1], "", "", "", "", "", ""]);
  });
  about.getRange(2, 1, about.getLastRow() - 1, 2).setBackground("#f3ead7");
  COMMUNITIES.forEach(function (c) {
    var t = work.getSheetByName(c[1]) || work.insertSheet(c[1]);
    if (t.getLastRow() === 0) {
      header(t, EVENT_COLUMNS, "#c8102e");
      t.getRange("B2:B").setNumberFormat("d mmm yyyy, h:mm am/pm");
      t.setColumnWidth(1, 260);
      t.setColumnWidth(4, 360);
      t.getRange(1, 2).setNote("Type the date and time, e.g. 14/12/2026 19:00 (India time).");
    }
  });

  var joins = p.getProperty("JOINS_ID") ? SpreadsheetApp.openById(p.getProperty("JOINS_ID")) : SpreadsheetApp.create("Kaziranga Communities – Join requests");
  p.setProperty("JOINS_ID", joins.getId());
  if (!joins.getSheetByName(ALL_TAB)) joins.getSheets()[0].setName(ALL_TAB);
  COMMUNITIES.forEach(function (c) { if (!joins.getSheetByName(c[1])) joins.insertSheet(c[1]); });

  Logger.log("Workspace: " + work.getUrl());
  Logger.log("Join requests: " + joins.getUrl());
  Logger.log("SECRET: " + p.getProperty("SECRET"));
}

function header(sheet, cols, colour) {
  sheet.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight("bold").setFontColor("#ffffff").setBackground(colour);
  sheet.setFrozenRows(1);
}

/** The workspace for the website: { about: {slug: {...}}, events: {slug: [{...}]} }. */
function doGet() {
  try {
    var work = SpreadsheetApp.openById(props().getProperty("WORKSPACE_ID"));
    var out = { ok: true, about: {}, events: {} };
    var rows = work.getSheetByName(ABOUT_TAB).getDataRange().getValues().slice(1);
    rows.forEach(function (r) {
      if (!r[0]) return;
      out.about[r[0]] = { headName: s(r[2]), headPhoto: s(r[3]), headAbout: s(r[4]), headLink: s(r[5]), instagramUrl: s(r[7]) };
    });
    COMMUNITIES.forEach(function (c) {
      var t = work.getSheetByName(c[1]);
      if (!t) return;
      out.events[c[0]] = t.getDataRange().getValues().slice(1).filter(function (r) { return s(r[0]); }).map(function (r) {
        var o = {};
        EVENT_COLUMNS.forEach(function (col, i) { o[col] = s(r[i]); });
        return o;
      });
    });
    return reply(out);
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

/** Dates as ISO (the website reads them in India time); everything else as text. */
function s(v) {
  if (v instanceof Date) return v.toISOString();
  return v === null || v === undefined ? "" : String(v).trim();
}

/** One join request: appended to "All requests" and to each chosen community's tab. */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var secret = props().getProperty("SECRET") || "";
    if (!secret || body.secret !== secret) return reply({ ok: false, error: "Not allowed" });

    lock.waitLock(10000);
    var joins = SpreadsheetApp.openById(props().getProperty("JOINS_ID"));
    var tabs = [joins.getSheetByName(ALL_TAB)];
    (body.tabs || []).forEach(function (n) { var own = joins.getSheetByName(n); if (own) tabs.push(own); });
    tabs.forEach(function (t) { append(t, body.columns || [], body.row || {}); });
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

// Columns are matched by header, so a question added later on the website
// gets a new column instead of shifting the old ones.
function append(sheet, columns, row) {
  if (sheet.getLastRow() === 0) header(sheet, columns, "#2343b8");
  var head = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  columns.forEach(function (c) {
    if (head.indexOf(c) === -1) {
      head.push(c);
      sheet.getRange(1, head.length).setValue(c).setFontWeight("bold").setFontColor("#ffffff").setBackground("#2343b8");
    }
  });
  sheet.appendRow(head.map(function (c) { return row[c] === undefined ? "" : String(row[c]); }));
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
