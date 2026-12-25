import type { Noun } from "../documents/kinds";
import { COMPANY, IG, siteDefaults, siteUrl, whatsappLink } from "../site";

export type BadgeTone = "brand" | "success" | "warning" | "danger";

export type KeyValueRow = {
  label: string;
  value: string;
  mono?: boolean;
  tone?: "default" | "success" | "danger";
};

export type EmailButton = {
  label: string;
  href: string;
  variant?: "primary" | "whatsapp" | "success" | "secondary";
};

export type InvoiceEmailSummary = {
  total: number;
  paid: number;
  invoiceUrl: string;
  payments: { amount: number; method: string; note?: string; createdAt: string }[];
};

export type ExpiredHoldRow = {
  reference: string;
  packageTitle: string;
  startDate: string;
  seats: number;
  customerName: string;
  customerPhone: string;
  hoursOverdue: number;
  whatsappHref?: string;
};

export function escHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function cleanSubject(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

// IMPORTANT: Never use double quotes inside font stacks — they break HTML style="..." attributes in Gmail!
const FONT_STACK = "-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif";
const MONO_STACK = "ui-monospace,SFMono-Regular,Menlo,Consolas,Liberation Mono,monospace";

function badgePalette(tone: BadgeTone): { bg: string; fg: string; accent: string } {
  switch (tone) {
    case "success":
      return { bg: "#dcfce7", fg: "#166534", accent: "#059669" };
    case "warning":
      return { bg: "#fef3c7", fg: "#92400e", accent: "#d97706" };
    case "danger":
      return { bg: "#fee2e2", fg: "#991b1b", accent: "#dc2626" };
    default:
      return { bg: "#e8eeff", fg: "#0a1a7a", accent: "#1e4be6" };
  }
}

const PUBLIC_FALLBACK_ORIGIN = `https://${COMPANY.website}`;

function logoUrl(): string {
  const base = siteUrl.replace(/\/+$/, "");
  const isPublicHttps =
    base.startsWith("https://") && !base.includes("localhost") && !base.includes("127.0.0.1");
  return `${isPublicHttps ? base : PUBLIC_FALLBACK_ORIGIN}/media/logo.jpg`;
}

/** Breaks Gmail / Apple Mail address & number auto-detection without affecting visible copy. */
function preventAutoLink(text: string): string {
  return escHtml(text)
    .replace(/\bNo\.\s*(\d+)/gi, "No.&#8204; $1")
    .replace(/\b(Street|St|Road|Rd|Avenue|Ave)\b/gi, "$1&#8204;")
    .replace(/(\d{3})\s+(\d{3})/g, "$1&#8204; $2");
}

function renderBrandLockup(): string {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td style="vertical-align:middle;padding-right:12px;">
          <a href="${escHtml(siteUrl)}" style="text-decoration:none;display:block;">
            <img
              src="${escHtml(logoUrl())}"
              width="42"
              height="42"
              alt="${escHtml(COMPANY.brand)}"
              style="display:block;width:42px;height:42px;border-radius:50%;background-color:#1e4be6;border:2px solid #e8eeff;color:#ffffff;font-family:${FONT_STACK};font-size:14px;font-weight:800;text-align:center;line-height:42px;"
            />
          </a>
        </td>
        <td style="vertical-align:middle;">
          <a href="${escHtml(siteUrl)}" style="text-decoration:none;color:#0f172a;display:block;">
            <div style="font-family:${FONT_STACK};font-size:17px;font-weight:800;letter-spacing:-0.02em;color:#0f172a;line-height:1.15;">Through Vacations</div>
            <div style="font-family:${FONT_STACK};font-size:10px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#64748b;margin-top:2px;line-height:1.1;">Travel Made Seamless</div>
          </a>
        </td>
      </tr>
    </table>
  `;
}

function renderKeyValueTable(rows: KeyValueRow[]): string {
  const validRows = rows.filter((r) => r.value && r.value.trim().length > 0);
  if (validRows.length === 0) return "";

  const body = validRows
    .map((row, idx) => {
      const border = idx < validRows.length - 1 ? "border-bottom:1px solid #f1f5f9;" : "";
      const valColor =
        row.tone === "success" ? "#047857" : row.tone === "danger" ? "#b91c1c" : "#0f172a";
      const valFont = row.mono ? `font-family:${MONO_STACK};` : `font-family:${FONT_STACK};`;
      const weight = row.tone || row.mono ? "700" : "600";
      return `
        <tr>
          <td style="padding:11px 16px;font-family:${FONT_STACK};font-size:12px;font-weight:600;color:#64748b;width:34%;vertical-align:top;${border}">${escHtml(row.label)}</td>
          <td style="padding:11px 16px;${valFont}font-size:13px;font-weight:${weight};color:${valColor};text-align:right;vertical-align:top;${border}">${escHtml(row.value)}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:separate;border-spacing:0;background-color:#fafbfe;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin:18px 0;">
      <tbody>${body}</tbody>
    </table>
  `;
}

function renderDetailsList(lines?: string[], heading?: string): string {
  if (!lines || lines.length === 0) return "";
  const items = lines
    .map(
      (line) =>
        `<li style="margin:0 0 6px;font-family:${FONT_STACK};font-size:13px;line-height:1.55;color:#334155;">${escHtml(line)}</li>`,
    )
    .join("");

  return `
    <div style="margin:16px 0;padding:14px 16px;background-color:#fafbfe;border:1px solid #e2e8f0;border-radius:10px;">
      ${heading ? `<div style="font-family:${FONT_STACK};font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;margin:0 0 8px;">${escHtml(heading)}</div>` : ""}
      <ul style="margin:0;padding-left:18px;">${items}</ul>
    </div>
  `;
}

function renderCallout(label: string, text: string, accent = "#1e4be6"): string {
  return `
    <div style="margin:18px 0;padding:14px 16px;border-left:3px solid ${accent};background-color:#f8fafc;border-top:1px solid #e2e8f0;border-right:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;border-radius:0 10px 10px 0;">
      <div style="font-family:${FONT_STACK};font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${accent};margin:0 0 4px;">${escHtml(label)}</div>
      <div style="font-family:${FONT_STACK};font-size:13px;line-height:1.6;color:#0f172a;white-space:pre-line;">${escHtml(text)}</div>
    </div>
  `;
}

function renderButtons(buttons: EmailButton[]): string {
  if (buttons.length === 0) return "";
  const cells = buttons
    .map((btn, idx) => {
      let bg = "#1e4be6";
      let fg = "#ffffff";
      let border = "#1e4be6";
      if (btn.variant === "whatsapp") {
        bg = "#16a34a";
        border = "#16a34a";
      } else if (btn.variant === "success") {
        bg = "#059669";
        border = "#059669";
      } else if (btn.variant === "secondary") {
        bg = "#ffffff";
        fg = "#0f172a";
        border = "#cbd5e1";
      }
      const padRight = idx < buttons.length - 1 ? "padding-right:10px;" : "";
      return `
        <td style="${padRight}padding-bottom:8px;">
          <a href="${escHtml(btn.href)}" style="display:inline-block;background-color:${bg};color:${fg};border:1px solid ${border};padding:11px 20px;border-radius:8px;text-decoration:none;font-family:${FONT_STACK};font-size:13px;font-weight:700;line-height:1.2;">${escHtml(btn.label)}</a>
        </td>
      `;
    })
    .join("");

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:22px 0 4px;">
      <tr>${cells}</tr>
    </table>
  `;
}

export function renderInvoiceBlock(invoice: InvoiceEmailSummary, options?: { showButton?: boolean }): string {
  const showButton = options?.showButton ?? true;
  const rows = invoice.payments
    .map((p, idx) => {
      const border = idx < invoice.payments.length - 1 ? "border-bottom:1px solid #f1f5f9;" : "";
      const dateStr = new Date(p.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      return `
        <tr>
          <td style="padding:10px 12px;font-family:${FONT_STACK};font-size:12px;color:#0f172a;white-space:nowrap;${border}">${escHtml(dateStr)}</td>
          <td style="padding:10px 12px;font-family:${FONT_STACK};font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;${border}">${escHtml(p.method)}</td>
          <td style="padding:10px 12px;font-family:${FONT_STACK};font-size:12px;color:#475569;${border}">${escHtml(p.note || "Payment")}</td>
          <td align="right" style="padding:10px 12px;font-family:${FONT_STACK};font-size:12px;font-weight:700;text-align:right;color:#047857;white-space:nowrap;${border}">₹${p.amount.toLocaleString("en-IN")}</td>
        </tr>
      `;
    })
    .join("");

  return `
    <div style="margin:20px 0 6px;border:1px solid #bbf7d0;border-radius:10px;background-color:#f0fdf4;padding:16px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;margin-bottom:12px;">
        <tr>
          <td style="font-family:${FONT_STACK};font-size:12px;color:#065f46;">
            <strong style="color:#047857;">Total Paid:</strong> ₹${invoice.paid.toLocaleString("en-IN")}
          </td>
          <td align="right" style="font-family:${FONT_STACK};font-size:12px;color:#065f46;text-align:right;">
            <strong style="color:#047857;">Balance Due:</strong> ₹0
          </td>
        </tr>
      </table>
      ${
        rows
          ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;background-color:#ffffff;border:1px solid #dcfce7;border-radius:8px;overflow:hidden;">
              <thead>
                <tr style="background-color:#f8fafc;">
                  <th align="left" style="padding:9px 12px;text-align:left;font-family:${FONT_STACK};font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;border-bottom:1px solid #e2e8f0;">Date</th>
                  <th align="left" style="padding:9px 12px;text-align:left;font-family:${FONT_STACK};font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;border-bottom:1px solid #e2e8f0;">Mode</th>
                  <th align="left" style="padding:9px 12px;text-align:left;font-family:${FONT_STACK};font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;border-bottom:1px solid #e2e8f0;">Note</th>
                  <th align="right" style="padding:9px 12px;text-align:right;font-family:${FONT_STACK};font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;border-bottom:1px solid #e2e8f0;">Amount</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>`
          : ""
      }
      ${
        showButton
          ? `<div style="margin-top:14px;">
              <a href="${escHtml(invoice.invoiceUrl)}" style="display:inline-block;background-color:#059669;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-family:${FONT_STACK};font-size:13px;font-weight:700;">Download Paid Invoice</a>
            </div>`
          : ""
      }
    </div>
  `;
}

function renderSwissShell(options: {
  preheader: string;
  badgeText: string;
  badgeTone?: BadgeTone;
  headline: string;
  intro?: string;
  bodyHtml: string;
  buttons?: EmailButton[];
  footnote?: string;
  internal?: boolean;
}): string {
  const palette = badgePalette(options.badgeTone ?? "brand");
  const waHref = whatsappLink("Hi Through Vacations! I have a question regarding my email.");

  const footerLinks = options.internal
    ? `<a href="${escHtml(siteUrl)}/admin/website" style="color:#1e4be6;text-decoration:none;font-weight:600;">Admin Travel Desk</a> &nbsp;·&nbsp; <a href="${escHtml(siteUrl)}" style="color:#1e4be6;text-decoration:none;font-weight:600;">${escHtml(COMPANY.website)}</a>`
    : `<a href="${escHtml(siteUrl)}" style="color:#1e4be6;text-decoration:none;font-weight:600;">Website</a> &nbsp;·&nbsp; <a href="${escHtml(waHref)}" style="color:#1e4be6;text-decoration:none;font-weight:600;">WhatsApp</a> &nbsp;·&nbsp; <a href="${escHtml(IG)}" style="color:#1e4be6;text-decoration:none;font-weight:600;">Instagram</a> &nbsp;·&nbsp; <a href="${escHtml(siteUrl)}/profile" style="color:#1e4be6;text-decoration:none;font-weight:600;">My Profile</a>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escHtml(options.headline)}</title>
  <style>
    a[x-apple-data-detectors],
    #MessageViewBody a,
    u + .tv-body .tv-no-link a {
      color: inherit !important;
      text-decoration: none !important;
      font-size: inherit !important;
      font-family: inherit !important;
      font-weight: inherit !important;
      line-height: inherit !important;
    }
  </style>
</head>
<body class="tv-body" style="margin:0;padding:0;background-color:#f4f6fb;font-family:${FONT_STACK};color:#0f172a;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:#f4f6fb;">
    ${escHtml(options.preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
  </div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;background-color:#f4f6fb;border-collapse:collapse;">
    <tr>
      <td align="center" style="padding:28px 14px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="580" style="width:100%;max-width:580px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;border-collapse:separate;border-spacing:0;">
          <!-- 4px Swiss Accent Bar -->
          <tr>
            <td style="height:4px;line-height:4px;font-size:4px;background-color:${palette.accent};">&nbsp;</td>
          </tr>

          <!-- Brand Header -->
          <tr>
            <td style="padding:20px 28px;border-bottom:1px solid #f1f5f9;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td style="vertical-align:middle;">${renderBrandLockup()}</td>
                  <td align="right" style="vertical-align:middle;text-align:right;">
                    ${options.badgeText ? `<span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:${palette.bg};color:${palette.fg};font-family:${FONT_STACK};font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;white-space:nowrap;">${escHtml(options.badgeText)}</span>` : ""}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:28px 28px 26px;">
              <h1 style="margin:0 0 10px;font-family:${FONT_STACK};font-size:21px;font-weight:700;letter-spacing:-0.02em;color:#0f172a;line-height:1.3;">${escHtml(options.headline)}</h1>
              ${options.intro ? `<p style="margin:0 0 4px;font-family:${FONT_STACK};font-size:14px;line-height:1.65;color:#475569;">${escHtml(options.intro)}</p>` : ""}
              ${options.bodyHtml}
              ${options.buttons ? renderButtons(options.buttons) : ""}
              ${options.footnote ? `<p style="margin:16px 0 0;font-family:${FONT_STACK};font-size:12px;line-height:1.6;color:#64748b;">${escHtml(options.footnote)}</p>` : ""}
            </td>
          </tr>

          <!-- Minimal Footer -->
          <tr>
            <td style="padding:18px 28px 20px;border-top:1px solid #f1f5f9;background-color:#fafbfe;">
              <div class="tv-no-link" style="font-family:${FONT_STACK};font-size:11px;line-height:1.65;color:#64748b;">
                <strong style="color:#334155;">${escHtml(COMPANY.legalName)}</strong><br />
                <span style="color:#64748b;text-decoration:none;">${preventAutoLink(COMPANY.address)}</span><br />
                <a href="tel:${escHtml(siteDefaults.phone.replace(/\s+/g, ""))}" style="color:#64748b;text-decoration:none;">${escHtml(siteDefaults.phone)}</a> &nbsp;·&nbsp; <a href="mailto:${escHtml(COMPANY.emails.general)}" style="color:#64748b;text-decoration:none;">${escHtml(COMPANY.emails.general)}</a>
              </div>
              <div style="font-family:${FONT_STACK};font-size:11px;margin-top:8px;color:#94a3b8;">
                ${footerLinks}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/* -------------------------------------------------------------------------- */
/*  1 & 2. Customer Lead / Booking / Seat Hold Confirmation                   */
/* -------------------------------------------------------------------------- */

const KIND_COPY: Record<
  "booking" | "seat_hold" | "quote" | "flight" | "passport" | "b2b" | "contact" | "callback",
  { headlinePrefix: string; badgeTone: BadgeTone }
> = {
  booking: { headlinePrefix: "We received your booking request", badgeTone: "brand" },
  seat_hold: { headlinePrefix: "Your seats are temporarily blocked", badgeTone: "warning" },
  quote: { headlinePrefix: "We received your custom trip request", badgeTone: "brand" },
  flight: { headlinePrefix: "We received your flight enquiry", badgeTone: "brand" },
  passport: { headlinePrefix: "We received your passport request", badgeTone: "brand" },
  b2b: { headlinePrefix: "We received your B2B enquiry", badgeTone: "brand" },
  contact: { headlinePrefix: "Thanks for reaching out", badgeTone: "brand" },
  callback: { headlinePrefix: "We received your callback request", badgeTone: "brand" },
};

export function buildCustomerLeadEmail(input: {
  kind: keyof typeof KIND_COPY;
  reference: string;
  customerName: string;
  summary: string;
  detailsLines?: string[];
  whatsappHref: string;
}): { subject: string; html: string } {
  const copy = KIND_COPY[input.kind];
  const isHold = input.kind === "seat_hold";

  const facts: KeyValueRow[] = [
    { label: "Reference", value: input.reference, mono: true },
    { label: "Request", value: input.summary },
  ];

  const bodyHtml = [
    renderKeyValueTable(facts),
    renderDetailsList(input.detailsLines, "Submitted Details"),
  ].join("");

  const html = renderSwissShell({
    preheader: `${input.summary} · Ref ${input.reference}`,
    badgeText: isHold ? "SEATS BLOCKED" : `REF: ${input.reference}`,
    badgeTone: copy.badgeTone,
    headline: `${copy.headlinePrefix}, ${input.customerName}`,
    intro: isHold
      ? "Your seats are held while our Puducherry travel desk connects with you on WhatsApp to confirm your booking."
      : `Our Puducherry travel desk (${COMPANY.hours}) will connect with you on WhatsApp shortly to finalize details.`,
    bodyHtml,
    buttons: [
      { label: "Chat on WhatsApp", href: input.whatsappHref, variant: "whatsapp" },
      { label: "Open My Profile", href: `${siteUrl}/profile`, variant: "secondary" },
    ],
    footnote: "Once confirmed, your itinerary, hotels, vouchers, and receipts will appear live in your Profile.",
  });

  const subject = isHold
    ? `Through Vacations — Seats Blocked (${input.reference})`
    : `Through Vacations — Request ${input.reference} received`;

  return { subject: cleanSubject(subject), html };
}

/* -------------------------------------------------------------------------- */
/*  3. Admin Desk New Lead Notification                                       */
/* -------------------------------------------------------------------------- */

export function buildDeskLeadEmail(input: {
  kind: keyof typeof KIND_COPY;
  reference: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  summary: string;
  detailsLines?: string[];
}): { subject: string; html: string } {
  const kindLabel = input.kind === "seat_hold" ? "SEATS BLOCKED" : input.kind.toUpperCase();
  const cleanPhone = (input.customerPhone || "").replace(/\D/g, "");
  const customerWaHref = cleanPhone
    ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}?text=${encodeURIComponent(
        `Hi ${input.customerName}! Connecting from Through Vacations regarding your reference ${input.reference}.`,
      )}`
    : undefined;

  const facts: KeyValueRow[] = [
    { label: "Reference", value: input.reference, mono: true },
    { label: "Customer", value: input.customerName },
    ...(input.customerPhone ? [{ label: "Phone / WhatsApp", value: input.customerPhone }] : []),
    ...(input.customerEmail ? [{ label: "Email", value: input.customerEmail }] : []),
  ];

  const bodyHtml = [
    renderKeyValueTable(facts),
    renderCallout("Request Summary", input.summary, "#1e4be6"),
    renderDetailsList(input.detailsLines, "Additional Details"),
  ].join("");

  const buttons: EmailButton[] = [
    { label: "Open Travel Desk", href: `${siteUrl}/admin/website`, variant: "primary" },
  ];
  if (customerWaHref) {
    buttons.push({ label: "WhatsApp Customer", href: customerWaHref, variant: "whatsapp" });
  }

  const html = renderSwissShell({
    preheader: `[${kindLabel}] ${input.customerName} · ${input.summary}`,
    badgeText: kindLabel,
    badgeTone: input.kind === "seat_hold" ? "warning" : "brand",
    headline: `New lead from ${input.customerName}`,
    bodyHtml,
    buttons,
    internal: true,
  });

  return {
    subject: cleanSubject(`[${kindLabel}] ${input.reference} · ${input.customerName}`),
    html,
  };
}

/* -------------------------------------------------------------------------- */
/*  4. Customer Trip Update / Confirmation                                    */
/* -------------------------------------------------------------------------- */

export function buildTripUpdateEmail(input: {
  customerName: string;
  reference: string;
  tripTitle: string;
  statusLabel: string;
  note?: string;
  detailsShared: boolean;
  hasAccount?: boolean;
  invoice?: InvoiceEmailSummary;
}): { subject: string; html: string } {
  const isPaid = Boolean(input.invoice);
  // Someone who asked without signing in has no profile page or invoice page to open.
  const canOpen = input.hasAccount !== false;
  const chat = (variant: EmailButton["variant"]): EmailButton => ({
    label: "Chat on WhatsApp", href: whatsappLink(`Hi Through Vacations! Regarding my trip ${input.reference}.`), variant,
  });
  const facts: KeyValueRow[] = [
    { label: "Trip", value: input.tripTitle },
    { label: "Reference", value: input.reference, mono: true },
    { label: "Status", value: input.statusLabel, tone: isPaid ? "success" : "default" },
  ];

  const bodyHtml = [
    renderKeyValueTable(facts),
    input.note ? renderCallout("Note from Puducherry Desk", input.note, "#1e4be6") : "",
    input.invoice ? renderInvoiceBlock(input.invoice, { showButton: false }) : "",
  ].join("");

  const buttons: EmailButton[] = !canOpen
    ? [chat("primary")]
    : input.invoice
      ? [
          { label: "Download Paid Invoice", href: input.invoice.invoiceUrl, variant: "success" },
          { label: "View My Trip", href: `${siteUrl}/profile`, variant: "secondary" },
        ]
      : [{ label: "View My Trip", href: `${siteUrl}/profile`, variant: "primary" }, chat("secondary")];

  const html = renderSwissShell({
    preheader: `${input.tripTitle} (${input.reference}) · ${input.statusLabel}`,
    badgeText: isPaid ? "PAID IN FULL" : "TRIP UPDATE",
    badgeTone: isPaid ? "success" : "brand",
    headline: isPaid
      ? `You're paid in full & ready to travel, ${input.customerName}`
      : input.detailsShared && canOpen
        ? `Your trip details are ready, ${input.customerName}`
        : `An update on your trip, ${input.customerName}`,
    intro: input.detailsShared && canOpen
      ? "Your confirmed trip details are in your Through Vacations account, under Active trips."
      : "Here is the latest on your trip. Reply to this email or message us on WhatsApp if you have a question.",
    bodyHtml,
    buttons,
  });

  const subject = isPaid
    ? `Through Vacations — Paid Invoice & Trip Confirmation (${input.reference})`
    : `Through Vacations — ${input.detailsShared && canOpen ? "Trip details updated" : "Trip update"} (${input.reference})`;

  return { subject: cleanSubject(subject), html };
}

/* -------------------------------------------------------------------------- */
/*  5. Customer Official Paid Invoice Receipt                                 */
/* -------------------------------------------------------------------------- */

export function buildPaidInvoiceEmail(input: {
  customerName: string;
  reference: string;
  tripTitle: string;
  hasAccount?: boolean;
  invoice: InvoiceEmailSummary;
}): { subject: string; html: string } {
  const facts: KeyValueRow[] = [
    { label: "Trip", value: input.tripTitle },
    { label: "Reference", value: input.reference, mono: true },
  ];

  const bodyHtml = [
    renderKeyValueTable(facts),
    renderInvoiceBlock(input.invoice, { showButton: false }),
  ].join("");

  const html = renderSwissShell({
    preheader: `Paid in full: ₹${input.invoice.paid.toLocaleString("en-IN")} · Official receipt for ${input.tripTitle}`,
    badgeText: "PAID IN FULL",
    badgeTone: "success",
    headline: `Thank you, ${input.customerName} — your trip is paid in full!`,
    intro: "We've received your full payment. Here is your official receipt for your records.",
    bodyHtml,
    buttons: input.hasAccount === false
      ? [{ label: "Chat on WhatsApp", href: whatsappLink(`Hi Through Vacations! Regarding my invoice for ${input.reference}.`), variant: "primary" }]
      : [
          { label: "Download Paid Invoice", href: input.invoice.invoiceUrl, variant: "success" },
          { label: "Open My Profile", href: `${siteUrl}/profile`, variant: "secondary" },
        ],
  });

  return {
    subject: cleanSubject(`Through Vacations — Paid Invoice (${input.reference})`),
    html,
  };
}

/** A quotation or voucher, with its PDF attached. */
/** Tells the team what a customer did on their private quotation page. */
export function buildQuotationAnswerEmail(input: { kind: "accept" | "question"; name: string; guest: string; title: string; number: string; thvId: string; offer?: string; price?: string; message?: string }): { subject: string; html: string } {
  const yes = input.kind === "accept";
  const html = renderSwissShell({
    internal: true,
    preheader: yes ? `${input.guest} accepted ${input.offer}` : `${input.guest} asked: ${(input.message ?? "").slice(0, 90)}`,
    badgeText: yes ? "ACCEPTED" : "QUESTION",
    badgeTone: "brand",
    headline: yes ? `${input.guest} accepted your quotation` : `${input.guest} has a question`,
    intro: yes ? "Nothing is booked yet. Check the rooms, collect the advance, then press Make booking in the quotation." : "They asked this on their quotation page. Reply on WhatsApp, by phone or by email.",
    bodyHtml: [
      input.message ? renderCallout(`From ${input.name}`, input.message, "#1e4be6") : "",
      renderKeyValueTable([
        { label: "Trip", value: input.title },
        ...(yes ? [{ label: "They chose", value: input.offer ?? "" }, { label: "Price", value: input.price ?? "" }, { label: "Accepted by", value: input.name }] : []),
        { label: "Quotation", value: `${input.number} (${input.thvId})`, mono: true },
      ]),
    ].join(""),
    buttons: [{ label: "Open the travel desk", href: `${siteUrl}/admin/website/quote-builder`, variant: "primary" }],
  });
  return { subject: cleanSubject(yes ? `Accepted: ${input.guest}, ${input.title} (${input.thvId})` : `Question from ${input.guest} (${input.thvId})`), html };
}

export function buildDocumentEmail(input: { /** The customer's private page, for a quotation. */ url?: string; noun: Noun; thvId: string; guest: string; title: string; message: string; consultant: { name: string; phone: string } }): { subject: string; html: string } {
  const voucher = input.noun !== "quotation";
  const html = renderSwissShell({
    preheader: `Your ${input.noun} for ${input.title} is attached`,
    badgeText: `YOUR ${input.noun.toUpperCase()}`,
    badgeTone: "brand",
    headline: `Your ${voucher ? input.noun : "travel quotation"} is ready, ${input.guest}`,
    intro: input.noun === "ticket" ? "Please check the names, dates and times in the attached PDF, and carry a valid photo ID for every passenger. Reply to this email or message us on WhatsApp if anything looks wrong."
      : voucher
      ? "Please keep the attached PDF and show it when you arrive. Reply to this email or message us on WhatsApp if anything looks wrong."
      : input.url ? "Open it online to see the full plan, ask a question or accept it. The same quotation is attached as a PDF."
        : "The full plan is in the attached PDF. Reply to this email or message us on WhatsApp if you would like anything changed.",
    bodyHtml: [
      input.message ? renderCallout(`From ${input.consultant.name || "Through Vacations"}`, input.message, "#1e4be6") : "",
      renderKeyValueTable([
        { label: voucher ? "For" : "Trip", value: input.title },
        { label: "THV ID", value: input.thvId, mono: true },
        { label: "Your consultant", value: [input.consultant.name, input.consultant.phone].filter(Boolean).join(", ") },
      ]),
    ].join(""),
    buttons: [
      ...(input.url ? [{ label: "Open your quotation", href: input.url, variant: "primary" as const }] : []),
      { label: "Chat on WhatsApp", href: whatsappLink(`Hi Through Vacations! Regarding my ${input.noun} ${input.thvId}.`), variant: input.url ? "secondary" as const : "primary" as const },
    ],
  });
  return { subject: cleanSubject(`Your ${input.noun} from Through Vacations: ${input.title} (${input.thvId})`), html };
}

/** Tells a new member of the team how to sign in. There is no password or code in it. */
export function buildTeamInviteEmail(input: { name: string; email: string; role: string; url: string }): { subject: string; html: string } {
  const html = renderSwissShell({
    preheader: "You can now sign in to the Through Vacations admin",
    badgeText: "WELCOME TO THE TEAM",
    badgeTone: "brand",
    headline: `Hello ${input.name}, you're in the team`,
    intro: "You can now open the Through Vacations admin. Sign in with this email address, using Google or the code we email you.",
    bodyHtml: renderKeyValueTable([{ label: "Sign in with", value: input.email }, { label: "Your role", value: input.role }]),
    buttons: [{ label: "Open the admin", href: input.url, variant: "primary" }],
    footnote: "Weren't expecting this? You can ignore this email.",
  });
  return { subject: "You can now sign in to the Through Vacations admin", html };
}

/* -------------------------------------------------------------------------- */
/*  6. Sign-In OTP Verification Code                                          */
/* -------------------------------------------------------------------------- */

export function buildOtpEmail(input: { otp: string }): { subject: string; html: string } {
  const bodyHtml = `
    <div style="margin:20px 0 4px;padding:24px 16px;border-radius:10px;background-color:#fafbfe;border:1px solid #e2e8f0;text-align:center;">
      <div style="font-family:${FONT_STACK};font-size:10px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#64748b;margin:0 0 8px;">Verification Code</div>
      <div style="font-family:${MONO_STACK};font-size:34px;font-weight:800;letter-spacing:0.28em;color:#1e4be6;padding-left:0.28em;line-height:1.2;">${escHtml(input.otp)}</div>
      <div style="font-family:${FONT_STACK};font-size:12px;color:#64748b;margin-top:8px;">Expires in 5 minutes</div>
    </div>
  `;

  const html = renderSwissShell({
    preheader: `Your Through Vacations sign-in code is ${input.otp} (expires in 5 minutes)`,
    badgeText: "SIGN-IN CODE",
    badgeTone: "brand",
    headline: "Your sign-in verification code",
    intro: "Enter this 6-digit code to sign in to your Through Vacations account.",
    bodyHtml,
    footnote: "If you didn't request this code, you can safely ignore this email.",
  });

  return {
    subject: "Your Through Vacations sign-in verification code",
    html,
  };
}

/* -------------------------------------------------------------------------- */
/*  7. Password Reset                                                         */
/* -------------------------------------------------------------------------- */

export function buildPasswordResetEmail(input: {
  name?: string;
  url: string;
}): { subject: string; html: string } {
  const html = renderSwissShell({
    preheader: "Choose a new password for your Through Vacations account",
    badgeText: "PASSWORD RESET",
    badgeTone: "brand",
    headline: `Reset your password${input.name ? `, ${input.name}` : ""}`,
    intro: "Click the button below to choose a new password for your Through Vacations account.",
    bodyHtml: "",
    buttons: [{ label: "Reset Password", href: input.url, variant: "primary" }],
    footnote: "If you didn't request a password reset, you can safely ignore this email.",
  });

  return {
    subject: "Through Vacations — Reset your password",
    html,
  };
}

/* -------------------------------------------------------------------------- */
/*  8. Admin Desk Pending Customer Review                                     */
/* -------------------------------------------------------------------------- */

export function buildReviewSubmittedEmail(input: {
  customerName: string;
  destination: string;
  bookingReference: string;
  rating: number;
  quote: string;
}): { subject: string; html: string } {
  const clamped = Math.max(1, Math.min(5, input.rating));
  const stars = `${"★".repeat(clamped)}${"☆".repeat(5 - clamped)}`;

  const facts: KeyValueRow[] = [
    { label: "Destination", value: input.destination },
    { label: "Booking Ref", value: input.bookingReference, mono: true },
    { label: "Rating", value: `${stars} (${clamped}/5)` },
  ];

  const bodyHtml = [
    renderKeyValueTable(facts),
    renderCallout("Customer Review", input.quote, "#d97706"),
  ].join("");

  const html = renderSwissShell({
    preheader: `${input.customerName} left a ${clamped}★ review for ${input.destination}`,
    badgeText: `${clamped}★ REVIEW`,
    badgeTone: "warning",
    headline: `${input.customerName} reviewed ${input.destination}`,
    bodyHtml,
    buttons: [
      { label: "Review & Approve in Desk", href: `${siteUrl}/admin/website`, variant: "primary" },
    ],
    footnote: "Publishing this review showcases it on the site and unlocks the traveller's Trip Stories badge.",
    internal: true,
  });

  return {
    subject: cleanSubject(`[REVIEW PENDING] ${input.customerName} · ${input.destination} (${clamped}★)`),
    html,
  };
}

/* -------------------------------------------------------------------------- */
/*  9. Admin Desk Expired Seat Holds Digest                                   */
/* -------------------------------------------------------------------------- */

export function buildExpiredHoldsEmail(items: ExpiredHoldRow[]): { subject: string; html: string } {
  const count = items.length;
  const rowsHtml = items
    .map((item, idx) => {
      const border = idx < items.length - 1 ? "border-bottom:1px solid #f1f5f9;" : "";
      return `
        <tr>
          <td style="padding:10px 12px;vertical-align:top;${border}">
            <div style="font-family:${FONT_STACK};font-size:12px;font-weight:700;color:#0f172a;">${escHtml(item.packageTitle)}</div>
            <div style="font-family:${MONO_STACK};font-size:11px;color:#64748b;margin-top:2px;">${escHtml(item.reference)} · ${escHtml(item.startDate || "TBD")} · ${item.seats} seat${item.seats > 1 ? "s" : ""}</div>
          </td>
          <td style="padding:10px 12px;vertical-align:top;${border}">
            <div style="font-family:${FONT_STACK};font-size:12px;font-weight:600;color:#0f172a;">${escHtml(item.customerName)}</div>
            <div style="font-family:${FONT_STACK};font-size:11px;color:#64748b;margin-top:2px;">${escHtml(item.customerPhone || "—")}</div>
          </td>
          <td align="right" style="padding:10px 12px;vertical-align:top;text-align:right;white-space:nowrap;${border}">
            <span style="display:inline-block;padding:3px 8px;border-radius:999px;background-color:#fee2e2;color:#b91c1c;font-family:${FONT_STACK};font-size:11px;font-weight:700;">${item.hoursOverdue}h overdue</span>
            ${item.whatsappHref ? `<div style="margin-top:6px;"><a href="${escHtml(item.whatsappHref)}" style="font-family:${FONT_STACK};font-size:11px;font-weight:700;color:#15803d;text-decoration:none;">WhatsApp →</a></div>` : ""}
          </td>
        </tr>
      `;
    })
    .join("");

  const tableHtml = `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:separate;border-spacing:0;background-color:#ffffff;border:1px solid #fecaca;border-radius:10px;overflow:hidden;margin:18px 0;">
      <thead>
        <tr style="background-color:#fef2f2;">
          <th align="left" style="padding:9px 12px;text-align:left;font-family:${FONT_STACK};font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#991b1b;border-bottom:1px solid #fecaca;">Event &amp; Ref</th>
          <th align="left" style="padding:9px 12px;text-align:left;font-family:${FONT_STACK};font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#991b1b;border-bottom:1px solid #fecaca;">Traveller</th>
          <th align="right" style="padding:9px 12px;text-align:right;font-family:${FONT_STACK};font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#991b1b;border-bottom:1px solid #fecaca;">Status</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  const html = renderSwissShell({
    preheader: `${count} unpaid seat hold${count > 1 ? "s" : ""} passed the hold window`,
    badgeText: `${count} OVERDUE`,
    badgeTone: "danger",
    headline: `${count} expired seat hold${count > 1 ? "s" : ""} need follow-up`,
    intro: "These holds passed their confirmation window without payment.",
    bodyHtml: tableHtml,
    buttons: [
      { label: "Open Admin Travel Desk", href: `${siteUrl}/admin/website`, variant: "primary" },
    ],
    internal: true,
  });

  return {
    subject: cleanSubject(`[ACTION NEEDED] ${count} expired seat hold${count > 1 ? "s" : ""} — Through Vacations`),
    html,
  };
}

export type BroadcastTheme = "royal" | "editorial" | "sunset" | "midnight";

export type BroadcastGalleryItem = {
  url: string;
  caption?: string;
};

export type BroadcastTripCard = {
  title: string;
  subtitle?: string;
  price?: string;
  imageUrl?: string;
  href?: string;
  tag?: string;
};

export type BroadcastFactPill = {
  label: string;
  value: string;
};

export type BroadcastDesign = {
  theme?: BroadcastTheme;
  preheader?: string;
  heroImageUrl?: string;
  heroCaption?: string;
  heroLinkUrl?: string;
  galleryImages?: BroadcastGalleryItem[];
  factPills?: BroadcastFactPill[];
  checklistTitle?: string;
  checklistItems?: string[];
  featuredTrips?: BroadcastTripCard[];
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
  includeWhatsappCta?: boolean;
  whatsappMessage?: string;
  showTrustBar?: boolean;
  showSignature?: boolean;
  signatureName?: string;
  signatureRole?: string;
};

function resolveEmailImageUrl(rawUrl: string | undefined, assetOrigin?: string): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) {
    if (assetOrigin) {
      return `${assetOrigin.replace(/\/+$/, "")}${trimmed}`;
    }
    const base = siteUrl.replace(/\/+$/, "");
    const isPublicHttps =
      base.startsWith("https://") && !base.includes("localhost") && !base.includes("127.0.0.1");
    return `${isPublicHttps ? base : PUBLIC_FALLBACK_ORIGIN}${trimmed}`;
  }
  return "";
}

function resolveSafeHref(rawUrl: string | undefined): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/")) {
    const base = siteUrl.replace(/\/+$/, "");
    const isPublicHttps =
      base.startsWith("https://") && !base.includes("localhost") && !base.includes("127.0.0.1");
    return `${isPublicHttps ? base : PUBLIC_FALLBACK_ORIGIN}${trimmed}`;
  }
  return "";
}

function formatRichInline(raw: string): string {
  const safe = escHtml(raw);
  return safe
    .replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#0f172a;font-weight:700;">$1</strong>')
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

function renderBroadcastMessageHtml(message: string): string {
  return message
    .trim()
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      const isBulletList = lines.length > 0 && lines.every((l) => /^[-•*]\s+/.test(l));
      if (isBulletList) {
        const items = lines
          .map(
            (l) =>
              `<li style="margin:0 0 7px;font-family:${FONT_STACK};font-size:14px;line-height:1.65;color:#334155;">${formatRichInline(l.replace(/^[-•*]\s+/, ""))}</li>`,
          )
          .join("");
        return `<ul style="margin:0 0 16px;padding-left:20px;">${items}</ul>`;
      }
      const htmlLines = lines.map((l) => formatRichInline(l)).join("<br/>");
      return `<p style="margin:0 0 15px;font-family:${FONT_STACK};font-size:14.5px;line-height:1.72;color:#334155;">${htmlLines}</p>`;
    })
    .join("");
}

type ThemeTokens = {
  outerBg: string;
  topBarPrimary: string;
  topBarSecondary: string;
  headerBg: string;
  headerBorder: string;
  headerDark: boolean;
  badgeBg: string;
  badgeFg: string;
  headlineFont: string;
  headlineSize: string;
  accent: string;
  ctaBg: string;
  ctaFg: string;
  voucherBg: string;
  voucherBorder: string;
  voucherEyebrow: string;
  voucherValue: string;
  voucherNote: string;
};

function getBroadcastThemeTokens(theme: BroadcastTheme): ThemeTokens {
  switch (theme) {
    case "editorial":
      return {
        outerBg: "#f5f2ec",
        topBarPrimary: "#b8893a",
        topBarSecondary: "#d4af63",
        headerBg: "#fdfbf7",
        headerBorder: "#ece5d8",
        headerDark: false,
        badgeBg: "#f5ebd4",
        badgeFg: "#7c581c",
        headlineFont: "Georgia,Times New Roman,Times,serif",
        headlineSize: "25px",
        accent: "#b8893a",
        ctaBg: "#1c1917",
        ctaFg: "#ffffff",
        voucherBg: "#fdfaf3",
        voucherBorder: "#d6b87c",
        voucherEyebrow: "#8f6722",
        voucherValue: "#1c1917",
        voucherNote: "#57534e",
      };
    case "sunset":
      return {
        outerBg: "#fff7ed",
        topBarPrimary: "#f59e0b",
        topBarSecondary: "#ea580c",
        headerBg: "#ffffff",
        headerBorder: "#ffedd5",
        headerDark: false,
        badgeBg: "#fef3c7",
        badgeFg: "#9a3412",
        headlineFont: FONT_STACK,
        headlineSize: "23px",
        accent: "#ea580c",
        ctaBg: "#ea580c",
        ctaFg: "#ffffff",
        voucherBg: "#fffbeb",
        voucherBorder: "#f59e0b",
        voucherEyebrow: "#b45309",
        voucherValue: "#1c1917",
        voucherNote: "#78350f",
      };
    case "midnight":
      return {
        outerBg: "#e9eef6",
        topBarPrimary: "#facc15",
        topBarSecondary: "#1e4be6",
        headerBg: "#0b1636",
        headerBorder: "#172554",
        headerDark: true,
        badgeBg: "#1e3a8a",
        badgeFg: "#fde047",
        headlineFont: FONT_STACK,
        headlineSize: "23px",
        accent: "#1e4be6",
        ctaBg: "#0b1636",
        ctaFg: "#ffffff",
        voucherBg: "#0b1636",
        voucherBorder: "#3b82f6",
        voucherEyebrow: "#facc15",
        voucherValue: "#ffffff",
        voucherNote: "#cbd5e1",
      };
    default:
      return {
        outerBg: "#f1f5fb",
        topBarPrimary: "#1e4be6",
        topBarSecondary: "#facc15",
        headerBg: "#ffffff",
        headerBorder: "#f1f5f9",
        headerDark: false,
        badgeBg: "#e8eeff",
        badgeFg: "#0a1a7a",
        headlineFont: FONT_STACK,
        headlineSize: "23px",
        accent: "#1e4be6",
        ctaBg: "#1e4be6",
        ctaFg: "#ffffff",
        voucherBg: "#f8faff",
        voucherBorder: "#93b4ff",
        voucherEyebrow: "#1e4be6",
        voucherValue: "#0f172a",
        voucherNote: "#475569",
      };
  }
}

function renderBroadcastFactPills(pills: BroadcastFactPill[] | undefined, accent: string): string {
  const valid = (pills ?? []).filter((p) => p.label.trim() && p.value.trim()).slice(0, 4);
  if (valid.length === 0) return "";
  const colWidth = `${Math.floor(100 / valid.length)}%`;
  const cells = valid
    .map((pill, idx) => {
      const border = idx < valid.length - 1 ? "border-right:1px dashed #cbd5e1;" : "";
      return `
        <td width="${colWidth}" style="width:${colWidth};padding:12px 10px;text-align:center;vertical-align:top;${border}">
          <div style="font-family:${FONT_STACK};font-size:9.5px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${accent};margin-bottom:4px;">${escHtml(pill.label.trim())}</div>
          <div style="font-family:${FONT_STACK};font-size:13px;font-weight:800;color:#0f172a;line-height:1.25;">${escHtml(pill.value.trim())}</div>
        </td>
      `;
    })
    .join("");

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:separate;border-spacing:0;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;overflow:hidden;margin:18px 0 20px;">
      <tr>${cells}</tr>
    </table>
  `;
}

function renderBroadcastGallery(items: BroadcastGalleryItem[] | undefined, assetOrigin?: string): string {
  const valid = (items ?? [])
    .map((item) => ({
      url: resolveEmailImageUrl(item.url, assetOrigin),
      caption: (item.caption || "").trim(),
    }))
    .filter((item) => Boolean(item.url))
    .slice(0, 4);

  if (valid.length === 0) return "";

  const renderCard = (item: { url: string; caption: string }, heightPx: number) => `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:separate;border-spacing:0;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background-color:#ffffff;">
      <tr>
        <td style="padding:0;line-height:0;font-size:0;">
          <img src="${escHtml(item.url)}" alt="${escHtml(item.caption || "Through Vacations destination")}" width="524" style="display:block;width:100%;height:${heightPx}px;object-fit:cover;border:0;" />
        </td>
      </tr>
      ${
        item.caption
          ? `<tr><td style="padding:8px 11px;font-family:${FONT_STACK};font-size:11.5px;font-weight:600;color:#475569;background-color:#fafbfe;line-height:1.35;">${escHtml(item.caption)}</td></tr>`
          : ""
      }
    </table>
  `;

  if (valid.length === 1) {
    return `<div style="margin:20px 0;">${renderCard(valid[0], 240)}</div>`;
  }

  const rows: string[] = [];
  let startIdx = 0;
  if (valid.length === 3) {
    rows.push(`<tr><td colspan="2" style="padding-bottom:10px;">${renderCard(valid[0], 210)}</td></tr>`);
    startIdx = 1;
  }

  for (let i = startIdx; i < valid.length; i += 2) {
    const left = valid[i];
    const right = valid[i + 1];
    const padBottom = i + 2 < valid.length ? "padding-bottom:10px;" : "";
    if (right) {
      rows.push(`
        <tr>
          <td width="50%" style="width:50%;vertical-align:top;padding-right:5px;${padBottom}">${renderCard(left, 155)}</td>
          <td width="50%" style="width:50%;vertical-align:top;padding-left:5px;${padBottom}">${renderCard(right, 155)}</td>
        </tr>
      `);
    } else {
      rows.push(`<tr><td colspan="2" style="${padBottom}">${renderCard(left, 200)}</td></tr>`);
    }
  }

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;margin:20px 0;">
      ${rows.join("")}
    </table>
  `;
}

function renderBroadcastChecklist(title: string | undefined, items: string[] | undefined, accent: string): string {
  const valid = (items ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 8);
  if (valid.length === 0) return "";
  const rows = valid
    .map(
      (item, idx) => `
      <tr>
        <td width="22" style="width:22px;vertical-align:top;padding:${idx === 0 ? "0" : "7px"} 8px 0 0;font-family:${FONT_STACK};font-size:13px;font-weight:800;color:${accent};line-height:1.5;">✓</td>
        <td style="vertical-align:top;padding:${idx === 0 ? "0" : "7px"} 0 0;font-family:${FONT_STACK};font-size:13.5px;line-height:1.55;color:#1e293b;">${formatRichInline(item)}</td>
      </tr>
    `,
    )
    .join("");

  return `
    <div style="margin:20px 0;padding:16px 18px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;">
      ${
        title?.trim()
          ? `<div style="font-family:${FONT_STACK};font-size:10.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${accent};margin:0 0 10px;">${escHtml(title.trim())}</div>`
          : ""
      }
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;">
        ${rows}
      </table>
    </div>
  `;
}

function renderFeaturedTrips(
  trips: BroadcastTripCard[] | undefined,
  accent: string,
  assetOrigin?: string,
): string {
  const valid = (trips ?? []).filter((t) => t.title.trim()).slice(0, 3);
  if (valid.length === 0) return "";

  const cards = valid
    .map((trip) => {
      const imgUrl = resolveEmailImageUrl(trip.imageUrl, assetOrigin);
      const href = resolveSafeHref(trip.href) || `${PUBLIC_FALLBACK_ORIGIN}/packages`;
      return `
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:separate;border-spacing:0;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-bottom:12px;">
          <tr>
            ${
              imgUrl
                ? `<td width="136" style="width:136px;vertical-align:top;padding:0;line-height:0;font-size:0;background-color:#e2e8f0;">
                    <a href="${escHtml(href)}" style="text-decoration:none;display:block;">
                      <img src="${escHtml(imgUrl)}" alt="${escHtml(trip.title)}" width="136" height="118" style="display:block;width:136px;height:118px;object-fit:cover;border:0;" />
                    </a>
                  </td>`
                : ""
            }
            <td style="padding:13px 16px;vertical-align:middle;">
              ${
                trip.tag?.trim()
                  ? `<div style="font-family:${FONT_STACK};font-size:9.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${accent};margin-bottom:4px;">${escHtml(trip.tag.trim())}</div>`
                  : ""
              }
              <div style="font-family:${FONT_STACK};font-size:15px;font-weight:800;color:#0f172a;line-height:1.25;">
                <a href="${escHtml(href)}" style="color:#0f172a;text-decoration:none;">${escHtml(trip.title.trim())}</a>
              </div>
              ${
                trip.subtitle?.trim()
                  ? `<div style="font-family:${FONT_STACK};font-size:12px;color:#64748b;margin-top:3px;line-height:1.4;">${escHtml(trip.subtitle.trim())}</div>`
                  : ""
              }
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;margin-top:9px;">
                <tr>
                  <td style="vertical-align:middle;font-family:${FONT_STACK};font-size:13px;font-weight:800;color:#0f172a;">
                    ${trip.price?.trim() ? escHtml(trip.price.trim()) : "&nbsp;"}
                  </td>
                  <td align="right" style="vertical-align:middle;text-align:right;">
                    <a href="${escHtml(href)}" style="font-family:${FONT_STACK};font-size:12px;font-weight:700;color:${accent};text-decoration:none;white-space:nowrap;">View Trip &rarr;</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      `;
    })
    .join("");

  return `
    <div style="margin:22px 0 12px;">
      <div style="font-family:${FONT_STACK};font-size:10.5px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#64748b;margin:0 0 10px;">CURATED FOR YOU</div>
      ${cards}
    </div>
  `;
}

export function buildBroadcastEmail(input: {
  subject: string;
  badgeText?: string;
  badgeTone?: BadgeTone;
  headline: string;
  message: string;
  highlightLabel?: string;
  highlightValue?: string;
  highlightNote?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  unsubscribeUrl?: string;
  design?: BroadcastDesign;
  assetOrigin?: string;
}): { subject: string; html: string } {
  const design = input.design ?? {};
  const theme: BroadcastTheme = design.theme ?? "royal";
  const t = getBroadcastThemeTokens(theme);
  const resolvedLogo = input.assetOrigin
    ? `${input.assetOrigin.replace(/\/+$/, "")}/media/logo.jpg`
    : logoUrl();

  const heroUrl = resolveEmailImageUrl(design.heroImageUrl, input.assetOrigin);
  const heroLink = resolveSafeHref(design.heroLinkUrl);
  const heroCaption = (design.heroCaption || "").trim();

  const heroImgTag = heroUrl
    ? `<img src="${escHtml(heroUrl)}" alt="${escHtml(heroCaption || input.headline)}" width="580" style="display:block;width:100%;max-height:310px;object-fit:cover;border:0;" />`
    : "";

  const heroRowHtml = heroUrl
    ? `
      <tr>
        <td style="padding:0;line-height:0;font-size:0;background-color:#0f172a;">
          ${heroLink ? `<a href="${escHtml(heroLink)}" style="display:block;text-decoration:none;">${heroImgTag}</a>` : heroImgTag}
        </td>
      </tr>
      ${
        heroCaption
          ? `<tr>
              <td style="padding:10px 28px;background-color:#f8fafc;border-bottom:1px solid #f1f5f9;font-family:${FONT_STACK};font-size:11.5px;font-weight:600;color:#64748b;line-height:1.4;">
                ${escHtml(heroCaption)}
              </td>
            </tr>`
          : ""
      }
    `
    : "";

  const paragraphsHtml = renderBroadcastMessageHtml(input.message);
  const factsHtml = renderBroadcastFactPills(design.factPills, t.accent);
  const galleryHtml = renderBroadcastGallery(design.galleryImages, input.assetOrigin);
  const checklistHtml = renderBroadcastChecklist(design.checklistTitle, design.checklistItems, t.accent);
  const tripsHtml = renderFeaturedTrips(design.featuredTrips, t.accent, input.assetOrigin);

  const hasHighlight = Boolean(input.highlightValue?.trim());
  const highlightHtml = hasHighlight
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:separate;border-spacing:0;margin:20px 0;background-color:${t.voucherBg};border:1.5px dashed ${t.voucherBorder};border-radius:12px;">
        <tr>
          <td style="padding:18px 20px;">
            ${
              input.highlightLabel?.trim()
                ? `<div style="font-family:${FONT_STACK};font-size:10px;font-weight:800;letter-spacing:0.15em;text-transform:uppercase;color:${t.voucherEyebrow};margin:0 0 6px;">${escHtml(input.highlightLabel.trim())}</div>`
                : ""
            }
            <div style="font-family:${MONO_STACK};font-size:20px;font-weight:800;letter-spacing:0.05em;color:${t.voucherValue};line-height:1.3;">${escHtml(input.highlightValue!.trim())}</div>
            ${
              input.highlightNote?.trim()
                ? `<div style="font-family:${FONT_STACK};font-size:12.5px;line-height:1.55;color:${t.voucherNote};margin-top:6px;">${escHtml(input.highlightNote.trim())}</div>`
                : ""
            }
          </td>
        </tr>
      </table>
    `
    : "";

  // Buttons: Primary CTA + Optional Secondary CTA + Optional WhatsApp Concierge CTA
  const buttonCells: string[] = [];
  const primaryHref = resolveSafeHref(input.ctaUrl);
  if (input.ctaLabel?.trim() && primaryHref) {
    buttonCells.push(`
      <td style="padding:0 10px 8px 0;">
        <a href="${escHtml(primaryHref)}" style="display:inline-block;background-color:${t.ctaBg};color:${t.ctaFg};border:1px solid ${t.ctaBg};padding:12px 22px;border-radius:9px;text-decoration:none;font-family:${FONT_STACK};font-size:13.5px;font-weight:700;line-height:1.2;">${escHtml(input.ctaLabel.trim())}</a>
      </td>
    `);
  }
  const secondaryHref = resolveSafeHref(design.secondaryCtaUrl);
  if (design.secondaryCtaLabel?.trim() && secondaryHref) {
    buttonCells.push(`
      <td style="padding:0 10px 8px 0;">
        <a href="${escHtml(secondaryHref)}" style="display:inline-block;background-color:#ffffff;color:#0f172a;border:1px solid #cbd5e1;padding:12px 20px;border-radius:9px;text-decoration:none;font-family:${FONT_STACK};font-size:13.5px;font-weight:700;line-height:1.2;">${escHtml(design.secondaryCtaLabel.trim())}</a>
      </td>
    `);
  }
  if (design.includeWhatsappCta) {
    const waHref = whatsappLink(
      design.whatsappMessage?.trim() || `Hi Through Vacations! I saw your email "${input.headline.trim()}" and would love to know more.`,
    );
    buttonCells.push(`
      <td style="padding:0 0 8px 0;">
        <a href="${escHtml(waHref)}" style="display:inline-block;background-color:#16a34a;color:#ffffff;border:1px solid #16a34a;padding:12px 20px;border-radius:9px;text-decoration:none;font-family:${FONT_STACK};font-size:13.5px;font-weight:700;line-height:1.2;">Chat on WhatsApp</a>
      </td>
    `);
  }

  const buttonsHtml =
    buttonCells.length > 0
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:22px 0 6px;"><tr>${buttonCells.join("")}</tr></table>`
      : "";

  const signatureHtml =
    design.showSignature && (design.signatureName?.trim() || design.signatureRole?.trim())
      ? `
        <div style="margin:22px 0 0;padding-top:16px;border-top:1px solid #f1f5f9;">
          <div style="font-family:${FONT_STACK};font-size:12px;color:#64748b;margin-bottom:3px;">Warm regards,</div>
          <div style="font-family:${FONT_STACK};font-size:14px;font-weight:800;color:#0f172a;">${escHtml((design.signatureName || "Team Through Vacations").trim())}</div>
          ${
            design.signatureRole?.trim()
              ? `<div style="font-family:${FONT_STACK};font-size:11.5px;color:#64748b;margin-top:2px;">${escHtml(design.signatureRole.trim())}</div>`
              : ""
          }
        </div>
      `
      : "";

  const trustBarHtml =
    design.showTrustBar !== false
      ? `
        <tr>
          <td style="padding:12px 28px;background-color:#f8fafc;border-top:1px solid #f1f5f9;text-align:center;">
            <span style="font-family:${FONT_STACK};font-size:10.5px;font-weight:700;letter-spacing:0.06em;color:#475569;">&#10003; Verified Stays &nbsp;&nbsp;&middot;&nbsp;&nbsp; &#10003; Transparent Pricing &nbsp;&nbsp;&middot;&nbsp;&nbsp; &#10003; Dedicated Trip Support</span>
          </td>
        </tr>
      `
      : "";

  const unsubHtml = input.unsubscribeUrl
    ? `<p style="margin:18px 0 0;padding-top:14px;border-top:1px solid #f1f5f9;font-family:${FONT_STACK};font-size:11px;color:#94a3b8;">You're receiving this because you are on the Through Vacations mailing list. <a href="${escHtml(input.unsubscribeUrl)}" style="color:#64748b;text-decoration:underline;">Unsubscribe</a>.</p>`
    : "";

  const badgeLabel = (input.badgeText ?? "").trim().toUpperCase().slice(0, 32);
  const preheaderText = (design.preheader || input.headline).trim();
  const waFooterHref = whatsappLink("Hi Through Vacations! I have a question regarding my email.");
  const brandTitleColor = t.headerDark ? "#ffffff" : "#0f172a";
  const brandSubColor = t.headerDark ? "#94a3b8" : "#64748b";
  const logoBorder = t.headerDark ? "#334155" : "#e8eeff";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escHtml(input.headline.trim())}</title>
  <style>
    a[x-apple-data-detectors],
    #MessageViewBody a,
    u + .tv-body .tv-no-link a {
      color: inherit !important;
      text-decoration: none !important;
      font-size: inherit !important;
      font-family: inherit !important;
      font-weight: inherit !important;
      line-height: inherit !important;
    }
  </style>
</head>
<body class="tv-body" style="margin:0;padding:0;background-color:${t.outerBg};font-family:${FONT_STACK};color:#0f172a;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${t.outerBg};">
    ${escHtml(preheaderText)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
  </div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;background-color:${t.outerBg};border-collapse:collapse;">
    <tr>
      <td align="center" style="padding:28px 14px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="580" style="width:100%;max-width:580px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;border-collapse:separate;border-spacing:0;">
          <!-- Signature Split Top Accent Bar -->
          <tr>
            <td style="padding:0;line-height:0;font-size:0;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td width="78%" style="height:5px;line-height:5px;font-size:5px;background-color:${t.topBarPrimary};">&nbsp;</td>
                  <td width="22%" style="height:5px;line-height:5px;font-size:5px;background-color:${t.topBarSecondary};">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Brand Header -->
          <tr>
            <td style="padding:18px 28px;background-color:${t.headerBg};border-bottom:1px solid ${t.headerBorder};">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                      <tr>
                        <td style="vertical-align:middle;padding-right:12px;">
                          <a href="${escHtml(siteUrl)}" style="text-decoration:none;display:block;">
                            <img src="${escHtml(resolvedLogo)}" width="40" height="40" alt="${escHtml(COMPANY.brand)}" style="display:block;width:40px;height:40px;border-radius:50%;background-color:#1e4be6;border:2px solid ${logoBorder};color:#ffffff;font-family:${FONT_STACK};font-size:14px;font-weight:800;text-align:center;line-height:40px;" />
                          </a>
                        </td>
                        <td style="vertical-align:middle;">
                          <a href="${escHtml(siteUrl)}" style="text-decoration:none;color:${brandTitleColor};display:block;">
                            <div style="font-family:${FONT_STACK};font-size:17px;font-weight:800;letter-spacing:-0.02em;color:${brandTitleColor};line-height:1.15;">Through Vacations</div>
                            <div style="font-family:${FONT_STACK};font-size:9.5px;font-weight:600;letter-spacing:0.15em;text-transform:uppercase;color:${brandSubColor};margin-top:2px;line-height:1.1;">Travel Made Seamless</div>
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle;text-align:right;">
                    ${badgeLabel ? `<span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:${t.badgeBg};color:${t.badgeFg};font-family:${FONT_STACK};font-size:10px;font-weight:800;letter-spacing:0.09em;text-transform:uppercase;white-space:nowrap;">${escHtml(badgeLabel)}</span>` : ""}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Full-Bleed Hero Banner Photo (optional) -->
          ${heroRowHtml}

          <!-- Main Editorial Body -->
          <tr>
            <td style="padding:28px 28px 26px;">
              <h1 style="margin:0 0 14px;font-family:${t.headlineFont};font-size:${t.headlineSize};font-weight:800;letter-spacing:-0.02em;color:#0f172a;line-height:1.26;">${escHtml(input.headline.trim())}</h1>
              ${factsHtml}
              ${paragraphsHtml}
              ${galleryHtml}
              ${checklistHtml}
              ${highlightHtml}
              ${tripsHtml}
              ${buttonsHtml}
              ${signatureHtml}
              ${unsubHtml}
            </td>
          </tr>

          <!-- Trust Strip (optional) -->
          ${trustBarHtml}

          <!-- Minimal HQ Footer -->
          <tr>
            <td style="padding:18px 28px 20px;border-top:1px solid #f1f5f9;background-color:#fafbfe;">
              <div class="tv-no-link" style="font-family:${FONT_STACK};font-size:11px;line-height:1.65;color:#64748b;">
                <strong style="color:#334155;">${escHtml(COMPANY.legalName)}</strong><br />
                <span style="color:#64748b;text-decoration:none;">${preventAutoLink(COMPANY.address)}</span><br />
                <a href="tel:${escHtml(siteDefaults.phone.replace(/\s+/g, ""))}" style="color:#64748b;text-decoration:none;">${escHtml(siteDefaults.phone)}</a> &nbsp;&middot;&nbsp; <a href="mailto:${escHtml(COMPANY.emails.general)}" style="color:#64748b;text-decoration:none;">${escHtml(COMPANY.emails.general)}</a>
              </div>
              <div style="font-family:${FONT_STACK};font-size:11px;margin-top:8px;color:#94a3b8;">
                <a href="${escHtml(siteUrl)}" style="color:#1e4be6;text-decoration:none;font-weight:600;">Website</a> &nbsp;&middot;&nbsp; <a href="${escHtml(waFooterHref)}" style="color:#1e4be6;text-decoration:none;font-weight:600;">WhatsApp</a> &nbsp;&middot;&nbsp; <a href="${escHtml(IG)}" style="color:#1e4be6;text-decoration:none;font-weight:600;">Instagram</a> &nbsp;&middot;&nbsp; <a href="${escHtml(siteUrl)}/profile" style="color:#1e4be6;text-decoration:none;font-weight:600;">My Profile</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject: cleanSubject(input.subject),
    html,
  };
}
