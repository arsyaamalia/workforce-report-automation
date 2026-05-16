/**
 * ATTENDANCE REPORT AUTOMATION
 * -------------------------------------------------
 * Automatically downloads and appends daily Attendance
 * data into a centralized Google Sheet.
 *
 * Trigger: Daily at 07:05 WIB (00:05 UTC)
 * Source:  Workforce management platform CSV export
 * Output:  "Attendance Data" sheet in this spreadsheet
 *
 * Columns retained:
 *   date | employee_email | supervisor_email |
 *   manager_email | status | role | shift
 *
 * Difference from Login Hours:
 *   Uses date only (not datetime), one row per employee
 *   per day representing their shift attendance record.
 * -------------------------------------------------
 */

// ── CONFIGURATION ──────────────────────────────────
const ATTENDANCE_CONFIG = {
  CSV_URL: "https://your-workforce-platform.com/export/attendance?format=csv",
  SHEET_NAME: "Attendance Data",
  COLUMNS_TO_KEEP: [0, 1, 2, 3, 4, 5, 6],
  HEADERS: [
    "date",
    "employee_email",
    "supervisor_email",
    "manager_email",
    "status",
    "role",
    "shift"
  ]
};

// ── MAIN FUNCTION ───────────────────────────────────
/**
 * Main entry point. Called by the daily time-based trigger.
 */
function downloadAttendance() {
  try {
    Logger.log("Starting Attendance download: " + new Date());

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateAttendanceSheet(ss, ATTENDANCE_CONFIG.SHEET_NAME, ATTENDANCE_CONFIG.HEADERS);

    const csvData = fetchAttendanceCSV(ATTENDANCE_CONFIG.CSV_URL);
    if (!csvData) {
      Logger.log("No data returned from CSV endpoint.");
      return;
    }

    const rows = parseAttendanceCSV(csvData);
    if (rows.length === 0) {
      Logger.log("CSV parsed but no data rows found.");
      return;
    }

    const filtered = filterAttendanceColumns(rows, ATTENDANCE_CONFIG.COLUMNS_TO_KEEP);
    appendAttendanceRows(sheet, filtered);

    Logger.log("Done. Appended " + filtered.length + " rows.");

  } catch (error) {
    Logger.log("Error in downloadAttendance: " + error.message);
  }
}


// ── HELPER FUNCTIONS ────────────────────────────────

function getOrCreateAttendanceSheet(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);

    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground("#059669");
    headerRange.setFontColor("#FFFFFF");
    headerRange.setFontWeight("bold");

    Logger.log("Created new sheet: " + sheetName);
  }

  return sheet;
}

function fetchAttendanceCSV(url) {
  try {
    const response = UrlFetchApp.fetch(url, {
      method: "GET",
      muteHttpExceptions: true
    });

    if (response.getResponseCode() !== 200) {
      Logger.log("HTTP error: " + response.getResponseCode());
      return null;
    }

    return response.getContentText();

  } catch (error) {
    Logger.log("Failed to fetch CSV: " + error.message);
    return null;
  }
}

function parseAttendanceCSV(csvText) {
  const lines = csvText.trim().split("\n");
  const dataLines = lines.slice(1);

  return dataLines
    .filter(line => line.trim() !== "")
    .map(line => parseAttendanceCSVLine(line));
}

function parseAttendanceCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

function filterAttendanceColumns(rows, columnIndices) {
  return rows.map(row =>
    columnIndices.map(i => (row[i] !== undefined ? row[i] : ""))
  );
}

function appendAttendanceRows(sheet, rows) {
  if (rows.length === 0) return;

  const lastRow = sheet.getLastRow();
  const startRow = lastRow + 1;

  sheet.getRange(startRow, 1, rows.length, rows[0].length)
    .setValues(rows);
}


// ── TRIGGER SETUP ───────────────────────────────────

/**
 * Run this function ONCE manually to set up the daily trigger.
 */
function setupAttendanceTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === "downloadAttendance") {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger("downloadAttendance")
    .timeBased()
    .everyDays(1)
    .atHour(0)
    .nearMinute(5)
    .inTimezone("Asia/Jakarta")
    .create();

  Logger.log("Daily trigger set for 07:05 WIB.");
}

function manualRunAttendance() {
  downloadAttendance();
}
