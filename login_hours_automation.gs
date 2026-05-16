/**
 * LOGIN HOURS REPORT AUTOMATION
 * -------------------------------------------------
 * Automatically downloads and appends daily Login Hours
 * data into a centralized Google Sheet.
 *
 * Trigger: Daily at 07:05 WIB (00:05 UTC)
 * Source:  Workforce management platform CSV export
 * Output:  "Login Hours Data" sheet in this spreadsheet
 *
 * Columns retained:
 *   datetime | employee_email | supervisor_email |
 *   manager_email | status | role | shift
 * -------------------------------------------------
 */

// ── CONFIGURATION ──────────────────────────────────
const CONFIG = {
  // URL of the CSV export endpoint from your workforce platform
  // Replace this with the actual export URL
  CSV_URL: "https://your-workforce-platform.com/export/login-hours?format=csv",

  // Name of the sheet where data will be accumulated
  SHEET_NAME: "Login Hours Data",

  // Columns to retain from the raw CSV (0-indexed)
  // Adjust these indices based on your actual CSV structure
  COLUMNS_TO_KEEP: [0, 1, 2, 3, 4, 5, 6],

  // Expected headers in the retained columns
  HEADERS: [
    "datetime",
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
 * Downloads today's CSV, parses it, and appends new rows.
 */
function downloadLoginHours() {
  try {
    Logger.log("Starting Login Hours download: " + new Date());

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, CONFIG.SHEET_NAME, CONFIG.HEADERS);

    const csvData = fetchCSV(CONFIG.CSV_URL);
    if (!csvData) {
      Logger.log("No data returned from CSV endpoint.");
      return;
    }

    const rows = parseCSV(csvData);
    if (rows.length === 0) {
      Logger.log("CSV parsed but no data rows found.");
      return;
    }

    const filtered = filterColumns(rows, CONFIG.COLUMNS_TO_KEEP);
    appendRows(sheet, filtered);

    Logger.log("Done. Appended " + filtered.length + " rows.");

  } catch (error) {
    Logger.log("Error in downloadLoginHours: " + error.message);
    // Optional: send email alert on failure
    // MailApp.sendEmail("arsyaamalia1@gmail.com", "Login Hours Automation Error", error.message);
  }
}


// ── HELPER FUNCTIONS ────────────────────────────────

/**
 * Gets an existing sheet by name, or creates it with headers.
 * @param {Spreadsheet} ss
 * @param {string} sheetName
 * @param {string[]} headers
 * @returns {Sheet}
 */
function getOrCreateSheet(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);

  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);

    // Style header row
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground("#2563EB");
    headerRange.setFontColor("#FFFFFF");
    headerRange.setFontWeight("bold");

    Logger.log("Created new sheet: " + sheetName);
  }

  return sheet;
}


/**
 * Fetches raw CSV text from a URL.
 * @param {string} url
 * @returns {string|null}
 */
function fetchCSV(url) {
  try {
    const response = UrlFetchApp.fetch(url, {
      method: "GET",
      headers: {
        // Add authentication headers if required by your platform
        // "Authorization": "Bearer YOUR_TOKEN"
      },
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


/**
 * Parses CSV text into a 2D array, skipping the header row.
 * Handles quoted fields with commas inside them.
 * @param {string} csvText
 * @returns {string[][]}
 */
function parseCSV(csvText) {
  const lines = csvText.trim().split("\n");

  // Skip header row (index 0)
  const dataLines = lines.slice(1);

  return dataLines
    .filter(line => line.trim() !== "")
    .map(line => parseCSVLine(line));
}


/**
 * Parses a single CSV line, respecting quoted fields.
 * @param {string} line
 * @returns {string[]}
 */
function parseCSVLine(line) {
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


/**
 * Filters each row to only keep specified column indices.
 * @param {string[][]} rows
 * @param {number[]} columnIndices
 * @returns {string[][]}
 */
function filterColumns(rows, columnIndices) {
  return rows.map(row =>
    columnIndices.map(i => (row[i] !== undefined ? row[i] : ""))
  );
}


/**
 * Appends an array of rows to the sheet.
 * Uses batch write for performance on large datasets.
 * @param {Sheet} sheet
 * @param {string[][]} rows
 */
function appendRows(sheet, rows) {
  if (rows.length === 0) return;

  const lastRow = sheet.getLastRow();
  const startRow = lastRow + 1;

  sheet.getRange(startRow, 1, rows.length, rows[0].length)
    .setValues(rows);
}


// ── TRIGGER SETUP ───────────────────────────────────

/**
 * Run this function ONCE manually to set up the daily trigger.
 * After setup, downloadLoginHours() will run automatically every day.
 * Do NOT add this to a trigger itself.
 */
function setupDailyTrigger() {
  // Remove existing triggers for this function first
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === "downloadLoginHours") {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // Create new daily trigger at 07:05 WIB = 00:05 UTC
  ScriptApp.newTrigger("downloadLoginHours")
    .timeBased()
    .everyDays(1)
    .atHour(0)
    .nearMinute(5)
    .inTimezone("Asia/Jakarta")
    .create();

  Logger.log("Daily trigger set for 07:05 WIB.");
}


/**
 * Utility: manually run for a specific date range (backfill use).
 * Modify the URL to include date parameters as needed.
 */
function manualRun() {
  downloadLoginHours();
}
