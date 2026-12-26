/**
 * Project Thrive — Google Apps Script backend for the application form.
 *
 * Receives POST submissions from apply.html (URL-encoded parameters),
 * validates the required fields, appends one timestamped row to the
 * "Applications" sheet — or to the spreadsheet's first tab (gid=0) when
 * there is no such tab yet — and returns a JSON success/error response.
 *
 * Target spreadsheet:
 * https://docs.google.com/spreadsheets/d/1nD0ZtA_SyGO1JcbTIFWh9K_pM0YkP593qpV4efpkYy8/edit?gid=0#gid=0
 *
 * Setup: see README.md ("Google Sheets setup").
 */

var SHEET_NAME = "Applications";

/* Column headers, in the exact order rows are appended below.
   Aligned with the 2027 application questions (Q1–Q15 + declaration). */
var HEADERS = [
  "Timestamp",
  "Full name (Q1)",
  "Phone number (WhatsApp) (Q2)",
  "Email address (Q3)",
  "Current location - City and State (Q4)",
  "18 years or older (Q5)",
  "Highest educational qualification (Q6)",
  "Current status (Q7)",
  "Previous experience (Q8)",
  "Why interested in Project Thrive (Q9)",
  "Scenario response (Q10)",
  "Can commit to full one-month training (Q11)",
  "Device and internet access (Q12)",
  "Available for in-person assessment/graduation (Q13)",
  "Consider for two-month placement (Q14)",
  "Available for full placement if selected (Q15)",
  "Declaration confirmed"
];

/* Form parameter names, aligned with HEADERS[1..]. */
var PARAMS = [
  "fullName",
  "phone",
  "email",
  "location",
  "age18OrOlder",
  "highestEducation",
  "currentStatus",
  "previousExperience",
  "whyInterested",
  "scenarioResponse",
  "commitTraining",
  "deviceInternetAccess",
  "assessmentGraduationAvailability",
  "placementConsideration",
  "placementAvailability",
  "declaration"
];

/* Every application question (and the declaration) is required. */
var REQUIRED_PARAMS = [
  "fullName",
  "phone",
  "email",
  "location",
  "age18OrOlder",
  "highestEducation",
  "currentStatus",
  "previousExperience",
  "whyInterested",
  "scenarioResponse",
  "commitTraining",
  "deviceInternetAccess",
  "assessmentGraduationAvailability",
  "placementConsideration",
  "placementAvailability",
  "declaration"
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var params = (e && e.parameter) || {};

    for (var i = 0; i < REQUIRED_PARAMS.length; i++) {
      var field = REQUIRED_PARAMS[i];
      if (!params[field] || String(params[field]).trim() === "") {
        return jsonResponse({
          status: "error",
          message: "Missing required field: " + field
        });
      }
    }

    var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = spreadsheet.getSheetByName(SHEET_NAME);
    if (!sheet) {
      // No "Applications" tab yet: write to the spreadsheet's first tab
      // (gid=0 in the sheet URL) if it has one, otherwise create the tab.
      var sheets = spreadsheet.getSheets();
      sheet = sheets.length > 0 ? sheets[0] : spreadsheet.insertSheet(SHEET_NAME);
    }

    if (sheet.getLastRow() === 0 || sheet.getRange(1, 1).getValue() === "") {
      sheet.appendRow(HEADERS);
    }

    var row = [new Date()];
    for (var j = 0; j < PARAMS.length; j++) {
      row.push(neutraliseFormula(PARAMS[j] ? params[PARAMS[j]] : ""));
    }
    sheet.appendRow(row);

    return jsonResponse({ status: "success" });
  } catch (err) {
    return jsonResponse({
      status: "error",
      message: "Could not save your application. Please try again."
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Prevent spreadsheet formula injection: a value beginning with =, +, -, @
 * or % would be executed as a formula by Sheets, so prefix it with an
 * apostrophe (Sheets stores it as plain text and hides the apostrophe).
 */
function neutraliseFormula(value) {
  var text = String(value === null || value === undefined ? "" : value).trim();
  if (/^[=+\-@%]/.test(text)) {
    return "'" + text;
  }
  return text;
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
