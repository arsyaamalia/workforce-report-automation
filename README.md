# Workforce Report Automation
> Automated daily reporting pipeline built with Google Apps Script, reducing manual report generation from ~15 minutes to 3-5 minutes with zero critical errors in production.

## Overview

This project contains two Google Apps Script automations built for a content moderation BPO workforce management team:

1. **Login Hours Report** — captures granular status-change timestamps per employee throughout the day
2. **Attendance Report** — captures daily attendance records per employee per shift

Both automations run on a **daily trigger at 07:05 WIB**, download a CSV export from the workforce management platform, parse and filter the data, and accumulate it indefinitely into a centralized Google Sheet.

> Note: Sample data in this repo uses dummy values. All real employee and company data is confidential.

---

## The Problem

The team was manually downloading CSV exports every morning, cleaning the data, and pasting it into a master Google Sheet. For two separate reports, this took approximately **15 minutes per day** and was prone to human error — missed rows, wrong paste positions, formatting inconsistencies.

## The Solution

Two Apps Script automations that:
- Fetch the CSV export automatically via a daily time-based trigger
- Parse the CSV with header-row skipping and quoted-field handling
- Filter only the relevant columns
- Append new rows to the master sheet in batch (for performance)
- Create and style the sheet automatically on first run if it does not exist

## Results

| Metric | Before | After |
|--------|--------|-------|
| Time per report | ~15 minutes | 3-5 minutes |
| Manual steps | Download, clean, paste | Zero |
| Critical errors | Occasional | Zero (across full year) |
| Reports automated | 0 | 2 |

---

## File Structure

```
workforce-report-automation/
├── LoginHoursAutomation.gs     # Apps Script for login hours report
├── AttendanceAutomation.gs     # Apps Script for attendance report
├── sample_login_hours.csv      # Sample input: login hours CSV structure
├── sample_attendance.csv       # Sample input: attendance CSV structure
└── README.md
```

---

## How It Works

### Login Hours Report

Each row in the login hours CSV represents a **status change event** for an employee. One employee can appear multiple times in a single day as their status changes throughout their shift.

```
datetime            | employee_email        | status      | role      | shift
2024-03-01 07:02:14 | john.doe@company.com  | Moderating  | Moderator | Morning
2024-03-01 09:15:33 | john.doe@company.com  | Meeting     | Moderator | Morning
2024-03-01 09:47:21 | john.doe@company.com  | Moderating  | Moderator | Morning
```

### Attendance Report

Each row represents **one employee's attendance record for the day**, with date and shift period instead of granular timestamps.

```
date       | employee_email        | status     | role      | shift
2024-03-01 | john.doe@company.com  | Moderating | Moderator | Morning
2024-03-02 | john.doe@company.com  | Moderating | Moderator | Morning
```

### Script Flow

```
Daily trigger fires (07:05 WIB)
        ↓
Fetch CSV from workforce platform
        ↓
Parse CSV (skip header row, handle quoted fields)
        ↓
Filter to relevant columns only
        ↓
Append rows to master Google Sheet (batch write)
        ↓
Log completion
```

---

## Setup Instructions

### 1. Create a new Google Sheet

Open [Google Sheets](https://sheets.google.com) and create a new spreadsheet.

### 2. Open Apps Script editor

Go to **Extensions > Apps Script**.

### 3. Add the script

Copy the contents of `LoginHoursAutomation.gs` (or `AttendanceAutomation.gs`) into the editor. Replace the default `myFunction` code entirely.

### 4. Update the configuration

At the top of the script, update the `CONFIG` object:

```javascript
const CONFIG = {
  CSV_URL: "https://your-workforce-platform.com/export/login-hours?format=csv",
  SHEET_NAME: "Login Hours Data",
  COLUMNS_TO_KEEP: [0, 1, 2, 3, 4, 5, 6],
  HEADERS: ["datetime", "employee_email", "supervisor_email", "manager_email", "status", "role", "shift"]
};
```

### 5. Set up the daily trigger

Run the `setupDailyTrigger()` function **once manually** from the Apps Script editor. This creates the daily 07:05 WIB trigger. You only need to do this once.

### 6. Test manually

Run `manualRun()` from the editor to verify the script works before the first automated trigger fires.

---

## Status Column Values

| Status | Description |
|--------|-------------|
| Moderating | Actively processing content moderation queue |
| Non-Moderating | Logged in but not on queue |
| Meeting/Coaching | In a team meeting or 1:1 coaching session |
| Training | Attending formal training |
| Self-Learning | Independent learning/development time |
| Offline | Logged out or end of shift |

---

## Tech Stack

- Google Apps Script (JavaScript-based)
- Google Sheets API (via SpreadsheetApp)
- UrlFetchApp for CSV download
- Time-based trigger via ScriptApp

---

## Live Demo

View the sample output Google Sheet: [Click here to view demo](https://docs.google.com/spreadsheets/d/1cAh1Ko0NwnzyDkwXHPVsxsbAtVxVIZ8g5Tho-WTlEsI)

> The demo sheet contains dummy data that mirrors the real output structure.

---

## Author

**Arsya Amalia Ristias** — Data Analyst

[Portfolio](https://arsyaamalia.dev) · [LinkedIn](https://linkedin.com/in/arsyaamalia/) · [arsyaamalia1@gmail.com](mailto:arsyaamalia1@gmail.com)
