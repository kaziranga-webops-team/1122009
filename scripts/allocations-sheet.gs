/**
 * Kaziranga House — private allocation sheet reader (Google Apps Script).
 *
 * Use this when the allocation spreadsheet is only accessible from your Google
 * account (e.g. private or View-only in Google Drive) and cannot be published
 * or shared publicly.
 *
 * Expected columns in the sheet (order does not matter):
 *   Student_Email | Term | Allocated_House | Allocated_Region
 *
 * Set up once:
 *  1. Sign in to https://script.google.com with the Google account that can open
 *     the allocation sheet, then click "New project".
 *  2. Paste this file into Code.gs and replace PASTE_YOUR_SHEET_ID_HERE below
 *     with the ID from your sheet URL:
 *       https://docs.google.com/spreadsheets/d/<THIS_PART_IS_THE_SHEET_ID>/edit
 *     (Optional: set TAB_NAME if the data is not on the first tab.)
 *  3. Save, select "setup" in the top toolbar, click Run, and grant permission
 *     when Google asks to read your spreadsheets.
 *  4. Open Execution log and copy the generated SECRET.
 *  5. Click Deploy → New deployment → Web app:
 *       - Execute as: Me
 *       - Who has access: Anyone
 *     Copy the Web app URL (ends in /exec).
 *  6. Add both to .env.local (and Vercel env vars):
 *       SHEET_ALLOCATIONS_URL=<the /exec URL>
 *       SHEET_ALLOCATIONS_SECRET=<the SECRET from step 4>
 *
 * Security: "Who has access: Anyone" only lets your Next.js server reach the
 * /exec endpoint without an interactive Google login. Every request must pass
 * SECRET; unauthorized callers get { ok: false, error: "Not allowed" }.
 */

var SHEET_ID = "PASTE_YOUR_SHEET_ID_HERE";
var TAB_NAME = ""; // Leave blank to use the first tab, or set e.g. "Allocations"
var TAB_GID = "";  // Optional: numeric gid from #gid=123456 in the sheet URL

function props() {
  return PropertiesService.getScriptProperties();
}

/**
 * Run once from the Apps Script editor:
 *  - generates and saves SECRET (reuses existing SECRET on re-runs)
 *  - verifies that this account can open the spreadsheet and find its columns
 *  - logs SECRET for SHEET_ALLOCATIONS_SECRET
 */
function setup() {
  var p = props();
  var sheetId = getSheetId();
  if (!sheetId || sheetId === "PASTE_YOUR_SHEET_ID_HERE") {
    throw new Error("Set SHEET_ID at the top of the script (or in Script Properties) before running setup().");
  }

  if (!p.getProperty("SECRET")) {
    p.setProperty("SECRET", Utilities.getUuid() + Utilities.getUuid());
  }

  var sheet = openTargetSheet(sheetId);
  var table = readTable(sheet);

  Logger.log("Spreadsheet opened successfully.");
  Logger.log("Tab: " + sheet.getName() + " (rows: " + table.rows.length + ")");
  Logger.log("SECRET (put in SHEET_ALLOCATIONS_SECRET): " + p.getProperty("SECRET"));
}

/**
 * Fast single-email lookup called by the Next.js server (POST { secret, email }).
 * Returns { ok: true, found: true, record: { email, term, allocatedHouse, allocatedRegion } }
 * or      { ok: true, found: false }.
 */
function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!isAuthorized(body.secret)) {
      return jsonReply({ ok: false, error: "Not allowed" });
    }

    var email = String(body.email || "").trim().toLowerCase();
    if (!email) {
      return jsonReply({ ok: false, error: "Missing email" });
    }

    var table = readTable(openTargetSheet(getSheetId()));
    var match = findLastByEmail(table.rows, email);
    if (!match) {
      return jsonReply({ ok: true, found: false });
    }

    return jsonReply({ ok: true, found: true, record: match });
  } catch (err) {
    return jsonReply({ ok: false, error: String(err) });
  }
}

/**
 * Reject GET requests so the spreadsheet can never be dumped or queried via URL.
 * All lookups must use POST with SECRET in the JSON body.
 */
function doGet() {
  return jsonReply({ ok: false, error: "Not allowed" });
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function getSheetId() {
  var fromProp = props().getProperty("SHEET_ID");
  if (fromProp && String(fromProp).trim()) return String(fromProp).trim();
  return String(SHEET_ID || "").trim();
}

function isAuthorized(provided) {
  var expected = props().getProperty("SECRET") || "";
  if (!expected || typeof provided !== "string") return false;
  if (provided.length !== expected.length) return false;
  var diff = 0;
  for (var i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  return diff === 0;
}

function openTargetSheet(sheetId) {
  if (!sheetId || sheetId === "PASTE_YOUR_SHEET_ID_HERE") {
    throw new Error("SHEET_ID is not set.");
  }
  var ss = SpreadsheetApp.openById(sheetId);
  var gid = (props().getProperty("TAB_GID") || TAB_GID || "").trim();
  if (gid) {
    var sheets = ss.getSheets();
    for (var i = 0; i < sheets.length; i++) {
      if (String(sheets[i].getSheetId()) === gid) return sheets[i];
    }
    throw new Error("Could not find tab with gid=" + gid);
  }
  var tabName = (props().getProperty("TAB_NAME") || TAB_NAME || "").trim();
  if (tabName) {
    var named = ss.getSheetByName(tabName);
    if (!named) throw new Error("Could not find tab named '" + tabName + "'");
    return named;
  }
  return ss.getSheets()[0];
}

function normalizeHeader(value) {
  return String(value || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function findColumnIndex(headers, candidates) {
  for (var c = 0; c < candidates.length; c++) {
    for (var i = 0; i < headers.length; i++) {
      if (headers[i] === candidates[c]) return i;
    }
  }
  return -1;
}

function readTable(sheet) {
  // getDisplayValues() keeps codes like "26DS" as exact strings instead of auto-parsed dates/numbers.
  var values = sheet.getDataRange().getDisplayValues();
  if (!values || values.length === 0) {
    return { rows: [] };
  }

  var emailAliases = ["student_email", "email", "iitm_email", "studentemail"];
  var termAliases = ["term", "academic_term", "batch"];
  var houseAliases = ["allocated_house", "house", "allocatedhouse"];
  var regionAliases = ["allocated_region", "region", "allocatedregion"];

  var headerRowIndex = 0;
  var emailCol = -1;
  var scanLimit = Math.min(values.length, 5);
  for (var r = 0; r < scanLimit; r++) {
    var normalized = values[r].map(normalizeHeader);
    var idx = findColumnIndex(normalized, emailAliases);
    if (idx !== -1) {
      headerRowIndex = r;
      emailCol = idx;
      break;
    }
  }

  if (emailCol === -1) {
    throw new Error("Could not find Student_Email column in the first " + scanLimit + " rows of tab '" + sheet.getName() + "'.");
  }

  var headers = values[headerRowIndex].map(normalizeHeader);
  var termCol = findColumnIndex(headers, termAliases);
  var houseCol = findColumnIndex(headers, houseAliases);
  var regionCol = findColumnIndex(headers, regionAliases);

  var rows = [];
  for (var i = headerRowIndex + 1; i < values.length; i++) {
    var row = values[i];
    var email = String(row[emailCol] || "").trim().toLowerCase();
    if (!email) continue;
    rows.push({
      email: email,
      term: termCol !== -1 ? String(row[termCol] || "").trim() : "",
      allocatedHouse: houseCol !== -1 ? String(row[houseCol] || "").trim() : "",
      allocatedRegion: regionCol !== -1 ? String(row[regionCol] || "").trim() : "",
    });
  }

  return { rows: rows };
}

function findLastByEmail(rows, cleanEmail) {
  for (var i = rows.length - 1; i >= 0; i--) {
    if (rows[i].email === cleanEmail) return rows[i];
  }
  return null;
}

function jsonReply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
