import assert from "node:assert/strict";
import test from "node:test";
import {
  BULK_EMAIL_CATEGORIES,
  matchBulkCategoryFromText,
  parseBulkEmails,
  parseDelimitedRows,
} from "../lib/travel/bulk-email-parser.ts";

test("parseBulkEmails parses Google Sheets / Drive CSV with BOM, quotes, Name, Email, Group", () => {
  const csv = [
    "\uFEFFFull Name,Email Address,Group",
    '"Sharma, Aarav",AARAV@example.com,Pondicherry Leads',
    "Priya Nair,priya@example.com,VIP Clients",
    "Duplicate Person,aarav@example.com,Other Group",
    "Bad Row,not-an-email,VIP Clients",
  ].join("\r\n");

  const result = parseBulkEmails(csv);
  assert.equal(result.format, "csv");
  assert.equal(result.hasHeader, true);
  assert.equal(result.valid.length, 2);
  assert.deepEqual(result.valid[0], {
    email: "aarav@example.com",
    name: "Sharma, Aarav",
    groupName: "Pondicherry Leads",
  });
  assert.deepEqual(result.valid[1], {
    email: "priya@example.com",
    name: "Priya Nair",
    groupName: "VIP Clients",
  });
  assert.deepEqual(result.duplicates, ["aarav@example.com"]);
  assert.equal(result.invalid.length, 1);
});

test("parseBulkEmails parses TSV pasted directly from Google Sheets or Excel", () => {
  const tsv = [
    "First Name\tLast Name\tEmail",
    "Karthik\tRaj\tkarthik.raj@example.com",
    "Meera\tS\tmeera@example.com",
  ].join("\n");

  const result = parseBulkEmails(tsv, "Drive Export");
  assert.equal(result.format, "tsv");
  assert.equal(result.valid.length, 2);
  assert.deepEqual(result.valid[0], {
    email: "karthik.raj@example.com",
    name: "Karthik Raj",
    groupName: "Drive Export",
  });
  assert.deepEqual(result.valid[1], {
    email: "meera@example.com",
    name: "Meera S",
    groupName: "Drive Export",
  });
});

test("parseBulkEmails handles headerless CSV and messy columns by auto-detecting email column", () => {
  const csv = [
    "1,+91 9876543210,Rohan Verma,rohan@example.com",
    "2,+91 9876543211,Ananya Iyer,ananya@example.com",
  ].join("\n");

  const result = parseBulkEmails(csv, "Leads");
  assert.equal(result.format, "csv");
  assert.equal(result.valid.length, 2);
  assert.equal(result.valid[0].email, "rohan@example.com");
  assert.equal(result.valid[1].email, "ananya@example.com");
  assert.equal(result.valid[0].groupName, "Leads");
});

test("parseBulkEmails handles freeform text with angle-bracket names, commas, semicolons, and duplicates", () => {
  const text = `
    Aarav Sharma <aarav@example.com>,
    priya@example.com; invalid-entry
    AARAV@example.com
    "Kavya M" <kavya@example.com>
  `;

  const result = parseBulkEmails(text);
  assert.equal(result.format, "text");
  assert.equal(result.valid.length, 3);
  assert.equal(result.valid[0].email, "aarav@example.com");
  assert.equal(result.valid[0].name, "Aarav Sharma");
  assert.equal(result.valid[1].email, "priya@example.com");
  assert.equal(result.valid[2].email, "kavya@example.com");
  assert.equal(result.valid[2].name, "Kavya M");
  assert.deepEqual(result.duplicates, ["aarav@example.com"]);
  assert.deepEqual(result.invalid, ["invalid-entry"]);
});

test("parseDelimitedRows preserves escaped quotes inside quoted CSV cells", () => {
  const rows = parseDelimitedRows('"John ""JD"" Doe",jd@example.com', ",");
  assert.deepEqual(rows, [['John "JD" Doe', "jd@example.com"]]);
});

test("BULK_EMAIL_CATEGORIES includes all 14 preset categories and auto-matches CSV filenames", () => {
  assert.equal(BULK_EMAIL_CATEGORIES.length, 14);
  assert.equal(matchBulkCategoryFromText("IT_Companies_Chennai.csv"), "IT Companies");
  assert.equal(matchBulkCategoryFromText("Wedding-Planners-2026.csv"), "Wedding Planners");
  assert.equal(matchBulkCategoryFromText("Hospitals_and_Medical_Colleges.csv"), "Hospitals & Medical Colleges");
  assert.equal(matchBulkCategoryFromText("NGOs_Trusts.csv"), "NGOs & Trusts");
  assert.equal(matchBulkCategoryFromText("schools.csv"), "Schools");
  assert.equal(matchBulkCategoryFromText("Coaching_Centres.csv"), "Coaching Centres & Institutes");
  assert.equal(matchBulkCategoryFromText("Colleges_Universities.csv"), "Colleges & Universities");
  assert.equal(matchBulkCategoryFromText("unknown-random-file.csv"), "");
});

test("keeps the name on pasted 'Name, email' lines, even one line or mixed with bare addresses", () => {
  const read = (text) => parseBulkEmails(text).valid.map((c) => [c.email, c.name]);
  assert.deepEqual(read("Zara, z@example.test"), [["z@example.test", "Zara"]]);
  assert.deepEqual(read("Asha Raman, asha@example.test\nkarthik@example.test"), [["asha@example.test", "Asha Raman"], ["karthik@example.test", ""]]);
  assert.deepEqual(read("a@example.test; b@example.test, c@example.test"), [["a@example.test", ""], ["b@example.test", ""], ["c@example.test", ""]]);
  assert.deepEqual(parseBulkEmails("Zara, z@example.test\nbroken").invalid, ["broken"]);
});
