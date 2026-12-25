export type ParsedBulkContact = {
  email: string;
  name: string;
  groupName?: string;
};

export type BulkEmailParseResult = {
  valid: ParsedBulkContact[];
  duplicates: string[];
  invalid: string[];
  totalRows: number;
  format: "csv" | "tsv" | "text";
  hasHeader: boolean;
};

export const BULK_EMAIL_RE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;

const EMAIL_HEADER_HINTS = ["email", "e-mail", "mail", "email address", "email_address", "contact email"];
const NAME_HEADER_HINTS = ["name", "full name", "full_name", "fullname", "contact", "person", "traveller", "traveler", "client", "customer"];
const FIRST_NAME_HINTS = ["first name", "first_name", "firstname", "fname"];
const LAST_NAME_HINTS = ["last name", "last_name", "lastname", "lname"];
const GROUP_HEADER_HINTS = ["group", "list", "tag", "segment", "category", "label", "group_name", "list_name"];

/**
 * RFC-4180 aware delimited row parser supporting quoted fields, escaped quotes (""),
 * CRLF/LF line endings, and custom delimiters (comma or tab).
 */
export function parseDelimitedRows(raw: string, delimiter: "," | "\t" | ";"): string[][] {
  const text = raw.replace(/^\uFEFF/, ""); // Strip UTF-8 BOM from Excel / Google Sheets CSVs
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") i += 1;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function cleanName(name: string): string {
  return name.replace(/^["'\s]+|["'\s]+$/g, "").replace(/\s+/g, " ").slice(0, 120);
}

function cleanGroup(group: string): string {
  return group.replace(/^["'\s]+|["'\s]+$/g, "").replace(/\s+/g, " ").slice(0, 80);
}

/**
 * Extracts `{ email, name }` from a single token such as:
 * - "aarav@example.com"
 * - "Aarav Sharma <aarav@example.com>"
 * - '"Priya, K" <priya@example.com>'
 */
function extractFromToken(token: string): { email: string; name: string } | null {
  const trimmed = token.trim();
  if (!trimmed) return null;

  const angleMatch = trimmed.match(/^([^<]*)<([^>]+)>$/);
  if (angleMatch) {
    const email = angleMatch[2].trim().toLowerCase();
    const name = cleanName(angleMatch[1]);
    if (BULK_EMAIL_RE.test(email)) return { email, name };
    return null;
  }

  const lower = trimmed.toLowerCase();
  if (BULK_EMAIL_RE.test(lower)) {
    return { email: lower, name: "" };
  }

  // Fallback: extract embedded email inside freeform text (e.g. "Aarav - aarav@example.com")
  const embedded = trimmed.match(/([^\s@<>",;()]+@[^\s@<>",;()]+\.[^\s@<>",;()]{2,})/);
  if (embedded) {
    const email = embedded[1].trim().toLowerCase();
    if (BULK_EMAIL_RE.test(email)) {
      const leftover = trimmed
        .replace(embedded[0], "")
        .replace(/[<>()[\]{}|:;\-,]+/g, " ")
        .trim();
      return { email, name: cleanName(leftover) };
    }
  }

  return null;
}

function findHeaderIndex(headers: string[], hints: string[]): number {
  const normalized = headers.map((h) => h.trim().toLowerCase());
  for (const hint of hints) {
    const exact = normalized.indexOf(hint);
    if (exact !== -1) return exact;
  }
  for (let i = 0; i < normalized.length; i += 1) {
    if (hints.some((h) => normalized[i].includes(h))) return i;
  }
  return -1;
}

function detectFormat(raw: string): "tsv" | "csv" | "text" {
  const sampleLines = raw
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 10);

  if (sampleLines.length === 0) return "text";

  const tabLines = sampleLines.filter((l) => l.includes("\t")).length;
  if (tabLines >= Math.max(1, Math.ceil(sampleLines.length * 0.5))) return "tsv";

  // Detect CSV: multiple lines with commas (especially if first line looks like a header or rows have >=2 columns)
  const commaLines = sampleLines.filter((l) => l.includes(",")).length;
  const firstLower = sampleLines[0].toLowerCase();
  const looksLikeCsvHeader =
    commaLines > 0 &&
    (EMAIL_HEADER_HINTS.some((h) => firstLower.includes(h)) ||
      NAME_HEADER_HINTS.some((h) => firstLower.includes(h)));
  if (looksLikeCsvHeader) return "csv";

  // If multiple lines each contain a comma AND at least one cell isn't an email (e.g., "Name,email@x.com"), treat as CSV
  if (sampleLines.length >= 2 && commaLines === sampleLines.length) {
    const firstCells = parseDelimitedRows(sampleLines[0], ",")[0] ?? [];
    const hasNonEmailCell = firstCells.some((c) => c && !extractFromToken(c));
    if (firstCells.length >= 2 && hasNonEmailCell) return "csv";
  }

  return "text";
}

/**
 * Parses bulk email input from CSV files, Google Sheets / Excel TSV pastes,
 * or freeform comma/semicolon/newline-separated email lists.
 * Deduplicates by lowercase email while preserving the best available name & group.
 */
export function parseBulkEmails(rawInput: string, defaultGroupName = ""): BulkEmailParseResult {
  const trimmed = rawInput.replace(/^\uFEFF/, "").trim();
  const fallbackGroup = cleanGroup(defaultGroupName);

  if (!trimmed) {
    return { valid: [], duplicates: [], invalid: [], totalRows: 0, format: "text", hasHeader: false };
  }

  const format = detectFormat(trimmed);
  const byEmail = new Map<string, ParsedBulkContact>();
  const duplicates: string[] = [];
  const invalid: string[] = [];

  const registerContact = (email: string, name: string, groupName?: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!BULK_EMAIL_RE.test(cleanEmail)) {
      if (email.trim()) invalid.push(email.trim());
      return;
    }
    const existing = byEmail.get(cleanEmail);
    const resolvedName = cleanName(name);
    const resolvedGroup = cleanGroup(groupName || "") || fallbackGroup || undefined;
    if (existing) {
      duplicates.push(cleanEmail);
      if (!existing.name && resolvedName) existing.name = resolvedName;
      if (!existing.groupName && resolvedGroup) existing.groupName = resolvedGroup;
      return;
    }
    byEmail.set(cleanEmail, {
      email: cleanEmail,
      name: resolvedName,
      ...(resolvedGroup ? { groupName: resolvedGroup } : {}),
    });
  };

  if (format === "csv" || format === "tsv") {
    const delimiter = format === "tsv" ? "\t" : ",";
    const rows = parseDelimitedRows(trimmed, delimiter);
    if (rows.length === 0) {
      return { valid: [], duplicates: [], invalid: [], totalRows: 0, format, hasHeader: false };
    }

    const headerRow = rows[0];
    let emailCol = findHeaderIndex(headerRow, EMAIL_HEADER_HINTS);
    const firstNameCol = findHeaderIndex(headerRow, FIRST_NAME_HINTS);
    const lastNameCol = findHeaderIndex(headerRow, LAST_NAME_HINTS);
    const rawNameCol = findHeaderIndex(headerRow, NAME_HEADER_HINTS);
    const nameCol =
      rawNameCol !== -1 && rawNameCol !== firstNameCol && rawNameCol !== lastNameCol ? rawNameCol : -1;
    const groupCol = findHeaderIndex(headerRow, GROUP_HEADER_HINTS);

    const hasHeader =
      emailCol !== -1 ||
      nameCol !== -1 ||
      firstNameCol !== -1 ||
      groupCol !== -1 ||
      headerRow.every((c) => !extractFromToken(c));

    const dataRows = hasHeader ? rows.slice(1) : rows;

    // If no explicit email header column was found, auto-detect which column holds emails
    if (emailCol === -1 && dataRows.length > 0) {
      const colHits = new Map<number, number>();
      for (const r of dataRows.slice(0, 25)) {
        r.forEach((cell, idx) => {
          if (extractFromToken(cell)) {
            colHits.set(idx, (colHits.get(idx) ?? 0) + 1);
          }
        });
      }
      let bestCol = -1;
      let bestCount = 0;
      for (const [col, hits] of colHits.entries()) {
        if (hits > bestCount) {
          bestCount = hits;
          bestCol = col;
        }
      }
      emailCol = bestCol;
    }

    for (const r of dataRows) {
      let extracted: { email: string; name: string } | null = null;
      let matchedEmailCol = emailCol;

      if (emailCol !== -1 && r[emailCol]) {
        extracted = extractFromToken(r[emailCol]);
      }
      if (!extracted) {
        for (let c = 0; c < r.length; c += 1) {
          const hit = extractFromToken(r[c]);
          if (hit) {
            extracted = hit;
            matchedEmailCol = c;
            break;
          }
        }
      }

      if (!extracted) {
        const joined = r.filter(Boolean).join(" | ").slice(0, 80);
        if (joined) invalid.push(joined);
        continue;
      }

      let name = extracted.name;
      if (!name) {
        if (nameCol !== -1 && r[nameCol] && nameCol !== matchedEmailCol) {
          name = r[nameCol];
        } else if (firstNameCol !== -1 || lastNameCol !== -1) {
          const parts = [
            firstNameCol !== -1 ? r[firstNameCol] || "" : "",
            lastNameCol !== -1 ? r[lastNameCol] || "" : "",
          ].filter(Boolean);
          name = parts.join(" ");
        } else if (r.length >= 2) {
          // Guess name from the first non-email text column
          const candidate = r.find((cell, idx) => idx !== matchedEmailCol && cell && !cell.includes("@") && !/^\+?\d[\d\s\-()]{5,}$/.test(cell));
          if (candidate) name = candidate;
        }
      }

      const groupName = groupCol !== -1 && r[groupCol] ? r[groupCol] : "";
      registerContact(extracted.email, name, groupName);
    }

    return {
      valid: Array.from(byEmail.values()),
      duplicates,
      invalid,
      totalRows: dataRows.length,
      format,
      hasHeader,
    };
  }

  // Freeform text: any mix of addresses on lines, or separated by commas and semicolons
  const lines = trimmed.split(/[\r\n]+/).map((line) => ({ named: !line.includes(";"), tokens: line.split(/[,;]+/).map((t) => t.trim()).filter(Boolean) }));
  const tokens = lines.flatMap((line) => line.tokens);

  for (const { named, tokens: line } of lines) {
    const found = line.map((token) => ({ token, contact: extractFromToken(token) }));
    const emails = found.filter((f) => f.contact);
    const words = found.filter((f) => !f.contact);
    // "Asha Raman, asha@example.com": one address and one other piece of text on a line is that person's name.
    // Semicolons separate addresses, so they never mark a name.
    if (named && emails.length === 1 && words.length === 1 && !emails[0].contact!.name && /\p{L}/u.test(words[0].token) && !words[0].token.includes("@")) {
      registerContact(emails[0].contact!.email, words[0].token, "");
      continue;
    }
    for (const { token, contact } of found) {
      if (contact) registerContact(contact.email, contact.name, "");
      else invalid.push(token.slice(0, 80));
    }
  }

  return {
    valid: Array.from(byEmail.values()),
    duplicates,
    invalid,
    totalRows: tokens.length,
    format: "text",
    hasHeader: false,
  };
}

export const BULK_EMAIL_CATEGORIES = [
  "Sports Academies",
  "NGOs & Trusts",
  "Clubs & Associations",
  "Wedding Planners",
  "Hotels & Resorts",
  "Coaching Centres & Institutes",
  "Event Management Companies",
  "Hospitals & Medical Colleges",
  "Factories & Industries",
  "IT Companies",
  "Corporate Companies",
  "Travel Agencies",
  "Colleges & Universities",
  "Schools",
] as const;

export type BulkEmailCategory = (typeof BULK_EMAIL_CATEGORIES)[number];

const CATEGORY_KEYWORDS: { category: BulkEmailCategory; patterns: RegExp[] }[] = [
  { category: "Sports Academies", patterns: [/sport/i, /academ/i, /athlet/i] },
  { category: "NGOs & Trusts", patterns: [/\bngo/i, /trust/i, /foundation/i, /charity/i] },
  { category: "Clubs & Associations", patterns: [/club/i, /associat/i, /rotary/i, /lions/i] },
  { category: "Wedding Planners", patterns: [/wedding/i, /bridal/i, /matrimon/i] },
  { category: "Hotels & Resorts", patterns: [/hotel/i, /resort/i, /hospitality/i, /stay/i] },
  { category: "Coaching Centres & Institutes", patterns: [/coach/i, /institut/i, /tuition/i, /training/i] },
  { category: "Event Management Companies", patterns: [/event/i, /planner/i] },
  { category: "Hospitals & Medical Colleges", patterns: [/hospital/i, /medical/i, /clinic/i, /health/i] },
  { category: "Factories & Industries", patterns: [/factor/i, /industr/i, /manufactur/i, /plant/i] },
  { category: "IT Companies", patterns: [/\bit\b/i, /tech/i, /software/i, /infotech/i] },
  { category: "Corporate Companies", patterns: [/corporate/i, /compan/i, /enterprise/i, /office/i] },
  { category: "Travel Agencies", patterns: [/travel/i, /tour/i, /agenc/i] },
  { category: "Colleges & Universities", patterns: [/college/i, /universit/i, /campus/i] },
  { category: "Schools", patterns: [/school/i, /vidyalaya/i, /matric/i, /cbse/i] },
];

/**
 * Matches a CSV filename (e.g. "IT_Companies_Chennai.csv") or loose category string
 * to one of the 14 canonical Through Vacations bulk email categories.
 */
export function matchBulkCategoryFromText(input: string): BulkEmailCategory | "" {
  const cleaned = input
    .replace(/\.(csv|tsv|txt)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";

  const lower = cleaned.toLowerCase();
  const exact = BULK_EMAIL_CATEGORIES.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;

  // Check more specific patterns first (e.g. "Hospitals & Medical Colleges" before "Colleges & Universities")
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.patterns.some((re) => re.test(cleaned))) {
      return entry.category;
    }
  }
  return "";
}

export const SAMPLE_BULK_CSV = [
  "Name,Email,Category",
  "Aarav Sharma,aarav.sharma@example.com,IT Companies",
  "Priya Nair,priya.nair@example.com,Wedding Planners",
  "Karthik Raj,karthik.raj@example.com,Schools",
].join("\n");
