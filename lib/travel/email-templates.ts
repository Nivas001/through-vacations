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
                    <span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:${palette.bg};color:${palette.fg};font-family:${FONT_STACK};font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;white-space:nowrap;">${escHtml(options.badgeText)}</span>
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
  invoice?: InvoiceEmailSummary;
}): { subject: string; html: string } {
  const isPaid = Boolean(input.invoice);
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

  const buttons: EmailButton[] = input.invoice
    ? [
        { label: "Download Paid Invoice", href: input.invoice.invoiceUrl, variant: "success" },
        { label: "View My Trip", href: `${siteUrl}/profile`, variant: "secondary" },
      ]
    : [
        { label: "View My Trip", href: `${siteUrl}/profile`, variant: "primary" },
        {
          label: "Chat on WhatsApp",
          href: whatsappLink(`Hi Through Vacations! Regarding my trip ${input.reference}.`),
          variant: "secondary",
        },
      ];

  const html = renderSwissShell({
    preheader: `${input.tripTitle} (${input.reference}) · ${input.statusLabel}`,
    badgeText: isPaid ? "PAID IN FULL" : "TRIP UPDATE",
    badgeTone: isPaid ? "success" : "brand",
    headline: isPaid
      ? `You're paid in full & ready to travel, ${input.customerName}`
      : `Your trip details are ready, ${input.customerName}`,
    intro: "Your itinerary, hotel details, pickup schedule, and vouchers are live in your Traveller Profile.",
    bodyHtml,
    buttons,
  });

  const subject = isPaid
    ? `Through Vacations — Paid Invoice & Trip Confirmation (${input.reference})`
    : `Through Vacations — Trip details updated (${input.reference})`;

  return { subject: cleanSubject(subject), html };
}

/* -------------------------------------------------------------------------- */
/*  5. Customer Official Paid Invoice Receipt                                 */
/* -------------------------------------------------------------------------- */

export function buildPaidInvoiceEmail(input: {
  customerName: string;
  reference: string;
  tripTitle: string;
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
    buttons: [
      { label: "Download Paid Invoice", href: input.invoice.invoiceUrl, variant: "success" },
      { label: "Open My Profile", href: `${siteUrl}/profile`, variant: "secondary" },
    ],
  });

  return {
    subject: cleanSubject(`Through Vacations — Paid Invoice (${input.reference})`),
    html,
  };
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
}): { subject: string; html: string } {
  const paragraphs = input.message
    .trim()
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(
      (block) =>
        `<p style="margin:0 0 14px;font-family:${FONT_STACK};font-size:14px;line-height:1.7;color:#334155;">${escHtml(block).replace(/\n/g, "<br/>")}</p>`,
    )
    .join("");

  const hasHighlight = Boolean(input.highlightValue?.trim());
  const highlightHtml = hasHighlight
    ? `
      <div style="margin:20px 0;padding:18px 20px;border-radius:12px;background-color:#f8fafc;border:1px solid #dbe4ff;border-left:4px solid #1e4be6;">
        ${
          input.highlightLabel?.trim()
            ? `<div style="font-family:${FONT_STACK};font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#1e4be6;margin:0 0 6px;">${escHtml(input.highlightLabel.trim())}</div>`
            : ""
        }
        <div style="font-family:${MONO_STACK};font-size:19px;font-weight:800;letter-spacing:0.04em;color:#0f172a;line-height:1.3;">${escHtml(input.highlightValue!.trim())}</div>
        ${
          input.highlightNote?.trim()
            ? `<div style="font-family:${FONT_STACK};font-size:12px;line-height:1.5;color:#475569;margin-top:6px;">${escHtml(input.highlightNote.trim())}</div>`
            : ""
        }
      </div>
    `
    : "";

  const buttons: EmailButton[] = [];
  if (input.ctaLabel && input.ctaUrl && /^https?:\/\//i.test(input.ctaUrl)) {
    buttons.push({ label: input.ctaLabel.trim(), href: input.ctaUrl.trim(), variant: "primary" });
  }

  const unsubHtml = input.unsubscribeUrl
    ? `<p style="margin:22px 0 0;padding-top:14px;border-top:1px solid #f1f5f9;font-family:${FONT_STACK};font-size:11px;color:#94a3b8;">You're receiving this exclusive update because you subscribed on Through Vacations. <a href="${escHtml(input.unsubscribeUrl)}" style="color:#64748b;text-decoration:underline;">Unsubscribe in 1 click</a>.</p>`
    : "";

  const html = renderSwissShell({
    preheader: input.headline,
    badgeText: (input.badgeText || "ANNOUNCEMENT").trim().toUpperCase().slice(0, 32),
    badgeTone: input.badgeTone ?? "brand",
    headline: input.headline.trim(),
    bodyHtml: `${paragraphs}${highlightHtml}${unsubHtml}`,
    buttons,
  });

  return {
    subject: cleanSubject(input.subject),
    html,
  };
}
