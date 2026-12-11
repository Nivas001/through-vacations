"use client";

import { BrandedInvoiceQr } from "@/components/admin/invoice-qr";
import type { ActiveTierSelection } from "@/components/packages/tiered-package-explorer";
import type { TestimonialItem } from "@/lib/data/testimonials";
import { shownPrice } from "@/lib/data/packages";
import { getRomance } from "@/lib/mock/romance";
import { COMPANY, formatINR, monthName, siteDefaults, siteUrl } from "@/lib/site";
import type { PackageDurationDay, PackageMode, TravelPackage } from "@/lib/types";
import "./package-print.css";

type PrintTheme = "royal" | "ocean" | "alpine" | "heritage";

const BRAND_MARK_SVG_PATH =
  "M370.2,942.0C372.6,941.5 377.6,940.3 381.5,939.4C385.4,938.6 393.4,937.0 399.5,935.9C405.6,934.8 414.3,932.7 419.0,931.1C423.7,929.5 430.4,927.6 434.0,927.0C437.6,926.4 442.5,925.2 445.0,924.3C447.5,923.5 452.2,921.9 455.5,920.8C468.6,916.5 485.1,909.3 487.8,906.7C491.6,903.2 493.8,897.9 495.5,888.1C496.4,883.0 497.9,876.7 498.9,874.2C499.9,871.6 501.5,865.7 502.5,861.0C503.4,856.3 505.6,848.0 507.2,842.5C508.9,837.0 510.7,829.8 511.2,826.5C511.8,823.2 513.3,816.7 514.7,812.0C516.1,807.3 518.0,799.7 519.0,795.0C520.0,790.3 522.1,781.5 523.8,775.4C525.5,769.3 527.4,761.3 528.0,757.6C528.6,754.0 529.9,748.8 530.9,746.2C531.9,743.6 533.5,737.7 534.5,733.0C537.9,716.1 543.9,697.8 548.1,691.4C550.2,688.1 552.0,684.9 552.0,684.4C552.0,683.2 569.1,666.5 574.7,662.2C579.1,658.8 580.6,658.1 595.0,652.6C610.0,646.8 630.8,644.8 648.6,647.4C657.5,648.6 659.3,649.3 664.1,652.7C667.1,654.8 671.8,658.8 674.5,661.6C679.1,666.2 679.9,667.9 682.9,677.4C686.2,687.7 686.2,688.5 685.7,700.3C685.2,713.2 681.1,734.9 676.5,749.0C675.2,753.1 673.4,760.2 672.5,764.7C671.7,769.3 669.8,776.9 668.4,781.7C667.0,786.6 665.0,794.5 663.9,799.4C662.8,804.2 661.3,809.8 660.4,811.8C659.6,813.8 658.3,819.2 657.5,823.9C655.1,837.8 653.1,847.0 652.1,848.8C651.6,849.7 650.2,855.2 649.0,861.0C647.7,866.8 645.7,874.2 644.4,877.6C643.2,880.9 641.7,887.0 641.1,891.2C640.5,895.3 638.9,902.2 637.6,906.5C635.7,912.3 635.4,914.8 636.1,916.7C637.0,919.2 637.3,919.2 644.8,918.8C649.0,918.5 657.7,916.9 664.0,915.2C670.3,913.5 680.7,910.7 687.0,909.1C699.5,905.9 713.9,901.2 718.8,898.6C720.5,897.7 724.1,896.5 726.8,895.9C729.6,895.4 735.2,892.7 739.6,889.9C755.0,880.2 764.3,865.9 767.6,847.0C768.5,841.2 770.2,834.8 771.2,832.8C772.2,830.7 773.5,825.7 774.1,821.5C774.6,817.3 776.6,808.7 778.5,802.4C780.4,796.1 782.7,786.3 783.6,780.7C784.5,775.1 786.1,768.9 787.1,767.0C788.0,765.1 789.6,758.6 790.5,752.6C791.4,746.6 793.5,737.4 795.1,732.1C796.8,726.8 798.5,719.1 799.1,715.0C799.6,710.9 800.7,705.5 801.5,703.0C802.2,700.5 803.9,692.6 805.2,685.5C807.1,674.5 807.5,669.2 807.4,651.5C807.4,628.2 806.2,618.2 802.6,608.8C801.3,605.3 799.4,600.4 798.5,597.8C797.6,595.2 795.6,591.5 794.0,589.5C792.4,587.5 790.9,584.6 790.5,583.0C790.1,581.2 787.5,578.0 783.3,574.3C762.9,556.2 766.2,558.3 746.0,551.1C729.1,545.2 722.2,544.1 701.5,544.0C684.1,544.0 671.0,545.4 662.5,548.2C659.2,549.3 653.1,550.7 649.0,551.5C644.9,552.2 637.5,554.6 632.5,556.8C627.5,559.0 622.4,561.1 621.0,561.5C618.4,562.3 610.2,566.9 601.5,572.5C598.8,574.3 595.1,576.5 593.3,577.4C591.6,578.3 589.3,580.4 588.3,582.1C587.3,583.8 584.9,586.1 583.0,587.3C581.1,588.4 578.2,590.4 576.7,591.7C573.2,594.5 570.4,594.6 569.0,592.1C567.3,588.9 567.8,586.4 571.5,579.8C573.9,575.4 575.3,571.2 576.0,566.1C576.6,562.0 577.9,556.7 579.0,554.3C580.0,551.9 581.2,548.2 581.6,546.2C583.0,538.4 586.1,526.3 587.9,521.4C589.0,518.6 590.6,512.3 591.5,507.4C592.4,502.5 594.2,495.4 595.6,491.5C596.9,487.6 598.6,481.4 599.4,477.5C600.2,473.6 602.0,467.6 603.3,464.0C604.7,460.4 606.1,455.4 606.5,452.8C607.4,446.8 610.2,442.3 614.2,440.5C622.6,436.7 637.2,432.0 643.3,431.0C647.0,430.4 652.9,428.9 656.4,427.6C659.9,426.3 665.3,424.7 668.6,424.0C671.8,423.3 677.9,421.5 682.0,419.9C686.1,418.4 692.4,416.6 696.0,416.0C699.6,415.5 707.0,413.7 712.5,412.0C718.0,410.4 726.5,408.1 731.5,407.0C736.5,405.9 743.9,403.9 748.0,402.6C752.1,401.2 757.9,399.9 760.8,399.5C767.6,398.7 787.8,394.2 790.1,393.0C792.4,391.7 796.6,391.7 799.0,393.0C802.2,394.7 802.9,400.5 802.8,421.8C802.6,443.0 802.9,444.8 806.9,443.5C809.4,442.8 917.3,334.9 920.1,330.5C923.0,325.9 922.5,324.4 916.3,319.8C913.2,317.4 908.8,314.0 906.6,312.3C904.3,310.5 900.0,307.2 897.0,305.0C894.0,302.8 889.0,299.0 886.0,296.5C883.0,294.1 878.7,290.8 876.5,289.4C872.2,286.5 853.3,272.2 848.4,268.1C841.4,262.3 837.5,259.3 832.5,256.0C818.7,246.9 815.2,244.5 811.6,241.4C804.3,235.2 800.8,237.5 801.0,248.3C801.0,251.7 800.9,261.4 800.7,269.8C800.3,282.7 800.0,285.4 798.5,287.0C796.3,289.4 788.1,292.0 769.2,296.0C761.3,297.6 753.5,299.7 751.9,300.6C750.2,301.4 743.9,303.2 737.7,304.5C731.5,305.8 724.5,307.7 722.0,308.8C719.5,309.9 715.4,311.1 713.0,311.5C710.6,311.9 705.8,313.3 702.3,314.6C698.9,315.9 690.8,318.3 684.3,320.1C677.8,321.8 668.7,324.4 664.0,326.0C659.3,327.5 653.0,329.0 650.0,329.4C647.0,329.7 642.2,331.1 639.5,332.4C636.8,333.8 630.5,335.6 625.5,336.5C620.5,337.4 612.0,339.6 606.5,341.5C601.0,343.3 592.9,345.4 588.5,346.1C584.1,346.8 578.8,348.2 576.7,349.2C574.7,350.2 569.1,351.7 564.4,352.5C559.7,353.4 549.7,355.6 542.4,357.5C535.0,359.4 526.4,361.3 523.2,361.6C520.1,362.0 515.4,363.1 512.9,364.1C510.4,365.0 501.4,366.8 492.9,368.0C484.4,369.1 473.2,371.2 468.0,372.5C456.5,375.3 441.7,378.0 437.2,378.0C435.4,378.0 429.8,378.9 424.7,380.1C411.8,383.0 406.9,383.9 395.6,385.4C386.7,386.7 385.4,387.2 382.3,390.2C378.3,394.0 371.4,404.2 367.8,411.5C363.1,421.1 358.0,430.6 353.5,438.0C351.0,442.1 347.6,448.4 345.9,452.0C344.2,455.6 342.3,459.2 341.5,460.0C340.8,460.8 337.4,466.9 334.0,473.4C330.7,480.0 326.8,486.6 325.5,488.2C322.6,491.6 322.4,493.2 324.5,495.0C325.7,496.0 331.5,496.2 351.3,495.6C378.6,494.8 397.5,493.2 414.0,490.0C419.8,488.9 429.3,487.6 435.2,487.1C441.1,486.5 447.5,485.4 449.5,484.6C451.5,483.7 456.3,482.4 460.3,481.5C464.3,480.7 469.7,479.4 472.3,478.5C481.7,475.6 486.7,480.8 482.5,489.0C481.6,490.7 480.3,495.6 479.6,500.0C478.8,504.4 477.3,509.5 476.1,511.3C475.0,513.1 473.8,517.0 473.4,520.0C473.0,523.0 471.5,528.9 470.0,533.0C468.5,537.1 466.3,545.0 465.2,550.5C464.1,556.0 461.7,564.7 460.0,569.9C458.3,575.0 456.4,581.8 455.9,584.9C455.4,588.1 453.9,593.3 452.6,596.6C451.3,599.8 449.4,606.3 448.5,610.9C447.6,615.5 446.0,621.1 445.1,623.4C444.1,625.6 443.0,629.3 442.6,631.5C442.2,633.7 440.2,640.9 438.3,647.5C436.3,654.1 433.7,664.0 432.5,669.5C431.2,675.0 429.1,682.6 427.6,686.5C426.2,690.4 425.0,694.5 425.0,695.8C425.0,697.1 423.2,703.6 421.1,710.3C418.9,717.0 416.6,725.2 416.0,728.5C415.3,731.8 413.7,737.4 412.4,740.9C411.0,744.5 409.3,751.1 408.5,755.7C407.7,760.3 406.2,765.7 405.2,767.7C404.1,769.8 402.3,776.4 401.1,782.3C399.9,788.3 398.0,795.2 396.9,797.7C395.8,800.2 393.6,807.5 392.0,813.9C390.4,820.3 388.2,827.6 387.1,830.0C386.0,832.5 384.8,837.4 384.4,841.0C384.1,844.6 382.7,850.2 381.4,853.5C380.1,856.8 378.2,863.3 377.1,868.0C376.0,872.7 374.5,878.3 373.7,880.6C372.2,884.6 368.8,898.2 367.5,905.0C367.1,906.9 365.7,911.0 364.4,914.1C363.1,917.3 361.7,922.2 361.2,925.1C360.7,928.1 359.6,932.7 358.9,935.3C357.6,939.8 357.7,940.3 359.5,941.6C361.7,943.2 364.4,943.4 370.2,942.0Z";

function resolvePrintTheme(pkg: TravelPackage): PrintTheme {
  const sigAccent = pkg.destinationSignature?.accent;
  if (sigAccent === "sky" || sigAccent === "teal") return "ocean";
  if (sigAccent === "emerald") return "alpine";
  if (sigAccent === "amber" || sigAccent === "rose") return "heritage";
  if (sigAccent === "indigo") return "royal";

  const key = `${pkg.slug} ${pkg.destination}`.toLowerCase();
  if (/andaman|maldives|lakshadweep|alleppey|goa|phuket|krabi|phu-quoc|bali|ha-long/.test(key)) return "ocean";
  if (/munnar|ooty|kodaikanal|chikkamagaluru|manali|shimla|kashmir|ladakh|shillong|thekkady|rishikesh|sri-lanka/.test(key)) return "alpine";
  if (/dubai|udaipur|jaipur|pondicherry|coorg|mysore|hoi-an/.test(key)) return "heritage";
  return "royal";
}

function formatBestSeason(bestMonths: number[]): string {
  if (!bestMonths.length) return "Year-round";
  if (bestMonths.length >= 11) return "Year-round";
  const first = monthName(bestMonths[0]).slice(0, 3);
  const last = monthName(bestMonths[bestMonths.length - 1]).slice(0, 3);
  return first === last ? first : `${first} – ${last}`;
}

function sanitizeCssString(input: string): string {
  return input.replace(/["\\\n\r<>]/g, " ").replace(/\s+/g, " ").trim();
}

function formatPriceBasis(basis?: string): string {
  const clean = (basis ?? "").trim();
  if (!clean) return "Per person · Indicative starting fare";
  if (/per\s*person/i.test(clean)) {
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
  return `Per person · ${clean}`;
}

function BrandMarkSvg({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="280 200 680 780" aria-hidden="true">
      <path d={BRAND_MARK_SVG_PATH} fill="#ffffff" fillRule="evenodd" />
    </svg>
  );
}

export function PackagePrintBrochure({
  pkg,
  photos,
  modes,
  activeTier,
  selectedOptionId,
  packageReviews,
}: {
  pkg: TravelPackage;
  photos: string[];
  modes: PackageMode[];
  activeTier?: ActiveTierSelection;
  selectedOptionId: string;
  packageReviews: TestimonialItem[];
}) {
  const theme = resolvePrintTheme(pkg);
  const activeMode = activeTier?.mode;
  const activePlan = activeTier?.plan;
  const displayPrice = activePlan ? activePlan.pricePerPerson : shownPrice(pkg);
  const rom = getRomance(pkg.slug);
  const pageUrl = `${siteUrl}/packages/${pkg.slug}`;
  const coverPhotos = photos.slice(0, 3);
  const secondaryPhotos = coverPhotos.slice(1);
  const avgRating =
    packageReviews.length > 0
      ? (packageReviews.reduce((sum, r) => sum + r.rating, 0) / packageReviews.length).toFixed(1)
      : null;

  const summaryText = activePlan?.summary || pkg.summary;
  const highlights = (activePlan?.highlights?.length ? activePlan.highlights : pkg.highlights).slice(0, 4);

  const venueBases =
    pkg.facts?.bases?.length
      ? pkg.facts.bases.join(" → ")
      : activePlan?.stayBreakdown || pkg.destination;

  const gatewayText = pkg.facts
    ? `${pkg.facts.gateway}${pkg.facts.code ? ` (${pkg.facts.code})` : ""} · ${pkg.facts.fromChennai}`
    : activeMode?.pickupDrop || `${pkg.destination} (${pkg.region})`;

  const durationText = activePlan
    ? `${activePlan.durationLabel}${activePlan.stayBreakdown ? ` · ${activePlan.stayBreakdown}` : ""}`
    : pkg.durationLabel;

  const mealsTransportText = activeMode && activePlan
    ? `${activePlan.mealsSummary ?? `${activePlan.nights} ${activePlan.nights === 1 ? "Breakfast" : "Breakfasts"}`} · ${activeMode.transportLabel ?? activeMode.shortLabel}`
    : "Handpicked stays, private transfers & curated sightseeing";

  const idealForText =
    activeMode?.idealFor ||
    pkg.styles
      .filter((s) => ["Solo", "Couples", "Honeymoon", "Family", "Friends", "Group"].includes(s))
      .slice(0, 4)
      .join(" · ") ||
    "Couples, Families & Small Groups";

  const inclusions = activePlan?.inclusions?.length ? activePlan.inclusions : pkg.inclusions;
  const exclusions = activePlan?.exclusions?.length ? activePlan.exclusions : pkg.exclusions;
  const terms = activeMode?.terms?.length
    ? activeMode.terms
    : [
        COMPANY.bookingPolicy.advance,
        COMPANY.bookingPolicy.balance,
        COMPANY.bookingPolicy.cancellation,
        "Hotel rooms, ferries, and flight seats are subject to availability at the time of booking confirmation.",
      ];

  const isMultiMode = modes.length > 1;
  const isSingleModeMultiPlan = modes.length === 1 && modes[0].plans.length > 1;
  const isLongTitle = pkg.title.length > 23;

  // Dynamic section numbering so numbers are always strictly sequential (01, 02, 03...)
  let sectionCounter = 0;
  const nextSecNum = () => String(++sectionCounter).padStart(2, "0");

  const runningTitle = sanitizeCssString(`THROUGH VACATIONS  ·  ${pkg.title.toUpperCase()}`);
  const runningPlan = sanitizeCssString(
    activeMode && activePlan
      ? `${activeMode.shortLabel}  ·  ${activePlan.nights}N/${activePlan.days}D`
      : pkg.durationLabel,
  );

  // Scoped @page rules injected only while a package page is mounted so invoice/admin prints stay untouched
  const pageStyleCss = `
    @page {
      size: A4 portrait;
      margin: 14.5mm 13mm 14.5mm 13mm;
      @top-left {
        content: "${runningTitle}";
        font-family: var(--font-jetbrains), ui-monospace, monospace;
        font-size: 6.9pt;
        font-weight: 700;
        letter-spacing: 0.1em;
        color: #5b647d;
        border-bottom: 0.45pt solid #d9e0f2;
        padding-bottom: 2.6mm;
        margin-bottom: 2.8mm;
        vertical-align: bottom;
      }
      @top-right {
        content: "${runningPlan}";
        font-family: var(--font-jetbrains), ui-monospace, monospace;
        font-size: 6.9pt;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: #1e4be6;
        border-bottom: 0.45pt solid #d9e0f2;
        padding-bottom: 2.6mm;
        margin-bottom: 2.8mm;
        vertical-align: bottom;
      }
      @bottom-left {
        content: "throughvacations.com   |   +91 80159 50987   |   info@throughvacations.com";
        font-family: var(--font-inter), "Inter", ui-sans-serif, sans-serif;
        font-size: 7.1pt;
        font-weight: 500;
        color: #5b647d;
        border-top: 0.45pt solid #d9e0f2;
        padding-top: 2.4mm;
        margin-top: 2.8mm;
        vertical-align: top;
      }
      @bottom-right {
        content: "Page " counter(page) " of " counter(pages);
        font-family: var(--font-jetbrains), ui-monospace, monospace;
        font-size: 7.1pt;
        font-weight: 700;
        color: #070b24;
        border-top: 0.45pt solid #d9e0f2;
        padding-top: 2.4mm;
        margin-top: 2.8mm;
        vertical-align: top;
      }
    }
    @page :first {
      size: A4 portrait;
      margin: 0;
      @top-left { content: none; }
      @top-right { content: none; }
      @bottom-left { content: none; }
      @bottom-right { content: none; }
    }
  `;

  return (
    <article
      className="tv-print-brochure"
      data-print-theme={theme}
      data-sr-skip=""
      aria-label={`${pkg.title} printable holiday brochure`}
    >
      <style dangerouslySetInnerHTML={{ __html: pageStyleCss }} />
      {/* ====================================================================
          PAGE 1 — THROUGH VACATIONS BRANDING & VENUE COVER SHEET
          ==================================================================== */}
      <section className="tv-pb-cover">
        {/* Top Royal Blue Brand Masthead */}
        <header className="tv-pb-masthead">
          <div className="tv-pb-brand-lockup">
            <div className="tv-pb-brand-badge">
              <BrandMarkSvg size={22} />
              <span className="tv-pb-brand-sep" aria-hidden="true" />
              <span className="tv-pb-brand-words tv-pb-logo-word">
                <span>Through</span>
                <span>Vacations</span>
              </span>
            </div>
            <div className="tv-pb-brand-tagline">
              <div className="tv-pb-brand-tagline-main">{COMPANY.tagline}</div>
              <div className="tv-pb-brand-tagline-sub">{COMPANY.motto}</div>
            </div>
          </div>

          <div className="tv-pb-masthead-contact">
            <div className="tv-pb-masthead-phone">{siteDefaults.phone}</div>
            <div>{COMPANY.emails.general} · {COMPANY.website}</div>
          </div>
        </header>

        {/* Main Cover Content */}
        <div className="tv-pb-cover-inner">
          {/* Venue Photography Showcase */}
          {coverPhotos.length > 0 && (
            <div className="tv-pb-hero-grid" data-single={secondaryPhotos.length === 0 ? "true" : "false"}>
              <div className="tv-pb-hero-main">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverPhotos[0]}
                  alt={pkg.imageAlt || pkg.title}
                  loading="eager"
                  decoding="sync"
                  className="tv-pb-cover-img"
                />
                <div className="tv-pb-hero-scrim" />
                <div className="tv-pb-hero-top-pills">
                  <span className="tv-pb-pill-dark">
                    {pkg.region === "India" ? "Domestic India" : "International"}
                  </span>
                  {pkg.isCombo && <span className="tv-pb-pill-sun">Multi-City Combo</span>}
                </div>
                <div className="tv-pb-hero-bottom-caption">
                  <span className="tv-pb-hero-location">{pkg.destination}</span>
                  {pkg.facts?.code && (
                    <span className="tv-pb-hero-iata">
                      {pkg.facts.code} · {pkg.facts.gateway}
                    </span>
                  )}
                </div>
              </div>

              {secondaryPhotos.length > 0 && (
                <div className="tv-pb-hero-side" data-count={secondaryPhotos.length}>
                  {secondaryPhotos.map((src, idx) => (
                    <div key={`${src}-${idx}`} className="tv-pb-hero-sub">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`${pkg.destination} view ${idx + 2}`}
                        loading="eager"
                        decoding="sync"
                        className="tv-pb-cover-img"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Venue Title + Boarding-Pass Tariff Ticket */}
          <div className="tv-pb-title-row">
            <div>
              <div className="tv-pb-venue-kicker">
                <span>{pkg.destination}</span>
                <span className="tv-pb-venue-dot" aria-hidden="true" />
                <span>{pkg.durationLabel}</span>
                {pkg.destinationSignature?.epithet && (
                  <>
                    <span className="tv-pb-venue-dot" aria-hidden="true" />
                    <span>{pkg.destinationSignature.epithet}</span>
                  </>
                )}
              </div>

              <h1 className="tv-pb-title" data-long={isLongTitle ? "true" : "false"}>
                {pkg.title}
              </h1>

              {pkg.tagline && <p className="tv-pb-tagline">{pkg.tagline}</p>}

              <div className="tv-pb-style-row">
                {pkg.styles.slice(0, 5).map((style) => (
                  <span key={style} className="tv-pb-style-chip">
                    {style}
                  </span>
                ))}
                {avgRating && (
                  <span className="tv-pb-rating-chip">
                    ★ {avgRating} · {packageReviews.length} {packageReviews.length === 1 ? "review" : "reviews"}
                  </span>
                )}
              </div>
            </div>

            <div className="tv-pb-ticket">
              <div className="tv-pb-ticket-head">
                <span className="tv-pb-ticket-head-label">
                  {activeMode ? activeMode.shortLabel : "Holiday Tariff"}
                </span>
                <span className="tv-pb-ticket-head-dur">
                  {activePlan ? `${activePlan.nights}N/${activePlan.days}D` : `${pkg.nights}N/${pkg.days}D`}
                </span>
              </div>
              <div className="tv-pb-ticket-body">
                {displayPrice ? (
                  <>
                    <div className="tv-pb-ticket-price">{formatINR(displayPrice)}</div>
                    <div className="tv-pb-ticket-per">
                      {formatPriceBasis(activePlan?.priceBasis)}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="tv-pb-ticket-price-quote">Tailored Quote</div>
                    <div className="tv-pb-ticket-per">
                      Customised to your dates, hotels &amp; group size
                    </div>
                  </>
                )}
              </div>
              <div className="tv-pb-ticket-foot">
                50% booking advance · Written quote confirmation
              </div>
            </div>
          </div>

          {/* Venue & Trip Details Specification Grid */}
          <div className="tv-pb-venue-section">
            <div className="tv-pb-micro-heading">
              <span className="tv-pb-micro-heading-text">Venue &amp; Trip Snapshot</span>
              <span className="tv-pb-micro-heading-line" />
            </div>
            <div className="tv-pb-spec-grid">
              <div className="tv-pb-spec-cell">
                <div className="tv-pb-spec-label">Venue &amp; Overnight Bases</div>
                <div className="tv-pb-spec-value">{venueBases}</div>
              </div>
              <div className="tv-pb-spec-cell">
                <div className="tv-pb-spec-label">Gateway &amp; Access</div>
                <div className="tv-pb-spec-value">{gatewayText}</div>
              </div>
              <div className="tv-pb-spec-cell">
                <div className="tv-pb-spec-label">Duration &amp; Stay</div>
                <div className="tv-pb-spec-value">{durationText}</div>
              </div>
              <div className="tv-pb-spec-cell">
                <div className="tv-pb-spec-label">Meals &amp; Transport</div>
                <div className="tv-pb-spec-value">{mealsTransportText}</div>
              </div>
              <div className="tv-pb-spec-cell">
                <div className="tv-pb-spec-label">Best Season</div>
                <div className="tv-pb-spec-value">{formatBestSeason(pkg.bestMonths)}</div>
              </div>
              <div className="tv-pb-spec-cell">
                <div className="tv-pb-spec-label">Ideal For</div>
                <div className="tv-pb-spec-value">{idealForText}</div>
              </div>
            </div>
          </div>

          {/* Destination Overview & Highlights */}
          <div className="tv-pb-cover-overview">
            <div className="tv-pb-micro-heading">
              <span className="tv-pb-micro-heading-text">About This Vacation</span>
              <span className="tv-pb-micro-heading-line" />
            </div>
            {summaryText && <p className="tv-pb-summary-para">{summaryText}</p>}
            {highlights.length > 0 && (
              <ul className="tv-pb-highlights-grid">
                {highlights.map((item) => (
                  <li key={item} className="tv-pb-highlight-item">
                    <span className="tv-pb-check-dot" aria-hidden="true">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Cover Bottom Brand Office & Scannable QR Strip */}
        <footer className="tv-pb-cover-footer">
          <div>
            <div className="tv-pb-cover-footer-org">{COMPANY.legalName}</div>
            <div className="tv-pb-cover-footer-meta">
              Head Office: {COMPANY.address}
              <br />
              Phone &amp; WhatsApp: {siteDefaults.phone} · Email: {COMPANY.emails.general} ·{" "}
              <span style={{ whiteSpace: "nowrap" }}>Hours: {COMPANY.hours}</span>
            </div>
          </div>
          <div className="tv-pb-cover-qr">
            <div className="tv-pb-cover-qr-caption">
              <div>Scan for live pricing</div>
              <div className="tv-pb-cover-qr-url">/packages/{pkg.slug}</div>
            </div>
            <BrandedInvoiceQr value={pageUrl} size={48} />
          </div>
        </footer>
      </section>

      {/* ====================================================================
          PAGE 2 ONWARD — COMPLETE HOLIDAY DETAILS & ITINERARY DOSSIER
          ==================================================================== */}
      <div className="tv-pb-body-pages">
        {/* SECTION: Tariff & Plan Comparison Matrix (or Quote Overview) */}
        <section className="tv-pb-section">
          <div className="tv-pb-sec-head">
            <div className="tv-pb-sec-head-left">
              <span className="tv-pb-sec-num">{nextSecNum()}</span>
              <h2 className="tv-pb-sec-title">
                {isMultiMode
                  ? "Package Tiers & Tariff Comparison"
                  : isSingleModeMultiPlan
                    ? "Duration Options & Tariff"
                    : "Pricing & Quotation Overview"}
              </h2>
            </div>
            <span className="tv-pb-sec-sub">
              {activeMode && activePlan
                ? `Highlighted: ${activeMode.shortLabel} · ${activePlan.tabLabel ?? activePlan.durationLabel}`
                : pkg.durationLabel}
            </span>
          </div>

          {isMultiMode && (
            <div className="tv-pb-card-avoid">
              <div className="tv-pb-matrix-wrap">
                <table className="tv-pb-table">
                  <thead>
                    <tr>
                      <th>Package Option</th>
                      {modes[0].plans.map((col) => (
                        <th key={col.tabLabel ?? col.durationLabel}>
                          {col.tabLabel ?? `${col.nights}N / ${col.days}D`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {modes.map((m) => (
                      <tr key={m.id}>
                        <td>
                          {m.shortLabel}
                          <span className="tv-pb-table-mode-sub">{m.pickupDrop}</span>
                        </td>
                        {m.plans.map((p, idx) => {
                          const selected =
                            activeMode?.id === m.id &&
                            activePlan?.durationLabel === p.durationLabel &&
                            (activePlan?.tabLabel ?? "") === (p.tabLabel ?? "");
                          return (
                            <td key={`${m.id}-${idx}`} data-selected={selected ? "true" : "false"}>
                              <span className="tv-pb-table-price">{formatINR(p.pricePerPerson)}</span>
                              <span className="tv-pb-table-unit">
                                {selected ? "★ Selected / pax" : "per person"}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pkg.priceNote && <p className="tv-pb-matrix-note">{pkg.priceNote}</p>}
            </div>
          )}

          {isSingleModeMultiPlan && (
            <div className="tv-pb-card-avoid">
              <div className="tv-pb-single-plans">
                {modes[0].plans.map((p, idx) => {
                  const selected = activePlan?.durationLabel === p.durationLabel;
                  return (
                    <div key={`${p.durationLabel}-${idx}`} className="tv-pb-plan-box" data-selected={selected ? "true" : "false"}>
                      <div className="tv-pb-mono" style={{ fontSize: "7.3pt", fontWeight: 700, color: "#1e4be6" }}>
                        {p.tabLabel ?? p.durationLabel} {selected ? "· SELECTED" : ""}
                      </div>
                      <div className="tv-pb-display" style={{ fontSize: "15pt", fontWeight: 800, marginTop: "1mm" }}>
                        {formatINR(p.pricePerPerson)} <span style={{ fontSize: "8pt", fontWeight: 500 }}>/ person</span>
                      </div>
                      {p.stayBreakdown && (
                        <div className="tv-pb-body" style={{ fontSize: "8pt", color: "#334155", marginTop: "1mm" }}>
                          {p.stayBreakdown}
                        </div>
                      )}
                      <div className="tv-pb-body" style={{ fontSize: "7.6pt", color: "#5b647d", marginTop: "0.6mm" }}>
                        {p.priceBasis}
                      </div>
                    </div>
                  );
                })}
              </div>
              {pkg.priceNote && <p className="tv-pb-matrix-note">{pkg.priceNote}</p>}
            </div>
          )}

          {!isMultiMode && !isSingleModeMultiPlan && (
            <div className="tv-pb-quote-banner tv-pb-card-avoid">
              <div className="tv-pb-display" style={{ fontSize: "11pt", fontWeight: 800, color: "#070b24" }}>
                {displayPrice ? `Starting from ${formatINR(displayPrice)} per person` : "Custom Quotation on Request"}
              </div>
              <p className="tv-pb-body" style={{ margin: "1.4mm 0 0", fontSize: "8.8pt", lineHeight: 1.54, color: "#334155" }}>
                {pkg.priceNote || "Final package pricing is confirmed in writing based on your exact travel dates, preferred hotel category, and group size."}
              </p>
              {pkg.facts?.fromChennai && (
                <p className="tv-pb-body" style={{ margin: "1.4mm 0 0", fontSize: "8.2pt", color: "#475569" }}>
                  <strong>Typical access from Chennai:</strong> {pkg.facts.fromChennai}
                </p>
              )}
            </div>
          )}
        </section>

        {/* SECTION: Destination Signature ("Only in ...") */}
        {pkg.destinationSignature && (
          <section className="tv-pb-section">
            <div className="tv-pb-sec-head">
              <div className="tv-pb-sec-head-left">
                <span className="tv-pb-sec-num">{nextSecNum()}</span>
                <h2 className="tv-pb-sec-title">Only in {pkg.destination}</h2>
              </div>
              <span className="tv-pb-mono" style={{ fontSize: "7.2pt", color: "#4a5568" }}>
                {pkg.destinationSignature.telemetry}
              </span>
            </div>

            <div className="tv-pb-signature-card">
              <p className="tv-pb-sig-lead">{pkg.destinationSignature.lead}</p>

              {pkg.destinationSignature.visual.kind === "elevation" && (
                <div className="tv-pb-sig-grid" data-cols={pkg.destinationSignature.visual.stops.length >= 4 ? "4" : "2"}>
                  {pkg.destinationSignature.visual.stops.slice(0, 4).map((stop) => (
                    <div key={stop.name} className="tv-pb-sig-tile">
                      <div className="tv-pb-sig-tile-title">{stop.name}</div>
                      <div className="tv-pb-sig-tile-meta">{stop.elevationM.toLocaleString("en-IN")} m elevation</div>
                      <p className="tv-pb-sig-tile-text">{stop.tag}</p>
                    </div>
                  ))}
                </div>
              )}

              {pkg.destinationSignature.visual.kind === "coastal-zones" && (
                <div className="tv-pb-sig-grid">
                  {pkg.destinationSignature.visual.zones.slice(0, 4).map((zone) => (
                    <div key={zone.name} className="tv-pb-sig-tile">
                      <div className="tv-pb-sig-tile-title">{zone.name}</div>
                      <div className="tv-pb-sig-tile-meta">{zone.vibe} · {zone.timing}</div>
                      <p className="tv-pb-sig-tile-text">{zone.highlight}</p>
                    </div>
                  ))}
                </div>
              )}

              {pkg.destinationSignature.visual.kind === "twin-city" && (
                <div className="tv-pb-sig-grid">
                  {pkg.destinationSignature.visual.hubs.slice(0, 4).map((hub) => (
                    <div key={hub.name} className="tv-pb-sig-tile">
                      <div className="tv-pb-sig-tile-title">{hub.name}</div>
                      <div className="tv-pb-sig-tile-meta">{hub.role} · {hub.tag}</div>
                      <p className="tv-pb-sig-tile-text">{hub.highlights.join(" · ")}</p>
                    </div>
                  ))}
                </div>
              )}

              {pkg.destinationSignature.visual.kind === "wildlife-heritage" && (
                <div className="tv-pb-sig-grid">
                  {pkg.destinationSignature.visual.pillars.slice(0, 4).map((pillar) => (
                    <div key={pillar.name} className="tv-pb-sig-tile">
                      <div className="tv-pb-sig-tile-title">{pillar.name}</div>
                      <div className="tv-pb-sig-tile-meta">{pillar.area} · {pillar.tag}</div>
                      <p className="tv-pb-sig-tile-text">{pillar.note}</p>
                    </div>
                  ))}
                </div>
              )}

              {(pkg.destinationSignature.localFlavours.length > 0 || pkg.destinationSignature.insiderTip) && (
                <div className="tv-pb-flavours-row">
                  <div>
                    <div className="tv-pb-display" style={{ fontSize: "8.8pt", fontWeight: 800, marginBottom: "1.4mm" }}>
                      Local Flavours to Try
                    </div>
                    <ul className="tv-pb-ul" style={{ fontSize: "8pt" }}>
                      {pkg.destinationSignature.localFlavours.slice(0, 4).map((flavour) => (
                        <li key={flavour.name}>
                          <strong>{flavour.name}:</strong> {flavour.detail}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {pkg.destinationSignature.insiderTip && (
                    <div className="tv-pb-insider-box">
                      <div className="tv-pb-display" style={{ fontSize: "8.6pt", fontWeight: 800, color: "#070b24" }}>
                        Insider Tip: {pkg.destinationSignature.insiderTip.title}
                      </div>
                      <p className="tv-pb-body" style={{ margin: "1mm 0 0", fontSize: "8pt", lineHeight: 1.46, color: "#334155" }}>
                        {pkg.destinationSignature.insiderTip.body}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION: Complete Day-by-Day Itinerary (ALL DAYS EXPANDED) */}
        {(activePlan?.itinerary.length || pkg.itinerary.length) > 0 && (
          <section className="tv-pb-section">
            <div className="tv-pb-sec-head">
              <div className="tv-pb-sec-head-left">
                <span className="tv-pb-sec-num">{nextSecNum()}</span>
                <h2 className="tv-pb-sec-title">Day-by-Day Itinerary</h2>
              </div>
              <span className="tv-pb-sec-sub">
                {activeMode && activePlan
                  ? `${activeMode.label} · ${activePlan.durationLabel}`
                  : pkg.durationLabel}
              </span>
            </div>

            <ol className="tv-pb-day-list">
              {activePlan?.itinerary.length
                ? activePlan.itinerary.map((day) => (
                    <TieredPrintDay key={day.day} day={day} selectedOptionId={selectedOptionId} />
                  ))
                : pkg.itinerary.map((day, idx) => (
                    <li key={`${day.title}-${idx}`} className="tv-pb-day-card">
                      <div className="tv-pb-day-rail">
                        <span className="tv-pb-day-badge">DAY {String(idx + 1).padStart(2, "0")}</span>
                        {day.pace && <span className="tv-pb-day-tag">{day.pace}</span>}
                        {day.overnight && (
                          <div className="tv-pb-day-overnight">
                            <strong>{day.overnight === "Departure" ? "Journey End" : "Overnight"}</strong>
                            {day.overnight === "Departure" ? "Departure day" : day.overnight}
                          </div>
                        )}
                      </div>
                      <div className="tv-pb-day-body">
                        <h3 className="tv-pb-day-title">{day.title}</h3>
                        {!!day.stops?.length && (
                          <div className="tv-pb-day-stops">
                            {day.stops.map((stop, stopIdx) => (
                              <span key={`${stop}-${stopIdx}`}>
                                {stopIdx > 0 && <span className="tv-pb-stop-arrow"> → </span>}
                                {stop}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="tv-pb-day-desc">{day.description}</p>
                        {day.tip && (
                          <div className="tv-pb-day-tip">
                            <strong>Planner&apos;s Note:</strong> {day.tip}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
            </ol>
          </section>
        )}

        {/* SECTION: Inclusions, Exclusions & Optional Experiences */}
        <section className="tv-pb-section">
          <div className="tv-pb-sec-head">
            <div className="tv-pb-sec-head-left">
              <span className="tv-pb-sec-num">{nextSecNum()}</span>
              <h2 className="tv-pb-sec-title">Inclusions &amp; Exclusions</h2>
            </div>
            <span className="tv-pb-sec-sub">
              {inclusions.length} included · {exclusions.length} excluded
            </span>
          </div>

          <div className="tv-pb-incexc-grid">
            <div className="tv-pb-box">
              <div className="tv-pb-box-head" data-kind="inc">
                <span>What&apos;s Included</span>
                <span className="tv-pb-mono" style={{ fontSize: "7.2pt" }}>{inclusions.length} items</span>
              </div>
              <ul className="tv-pb-box-list">
                {inclusions.map((item, idx) => (
                  <li key={idx}>
                    <span className="tv-pb-mark-inc" aria-hidden="true">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="tv-pb-box">
              <div className="tv-pb-box-head" data-kind="exc">
                <span>Not Included</span>
                <span className="tv-pb-mono" style={{ fontSize: "7.2pt" }}>{exclusions.length} items</span>
              </div>
              <ul className="tv-pb-box-list">
                {exclusions.map((item, idx) => (
                  <li key={idx}>
                    <span className="tv-pb-mark-exc" aria-hidden="true">✕</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {!!pkg.optionalSightseeing?.length && (
            <div className="tv-pb-two-col-cards">
              {pkg.optionalSightseeing.map((opt) => (
                <div key={opt.title} className="tv-pb-soft-card">
                  <h3 className="tv-pb-soft-card-title">Optional Add-On: {opt.title}</h3>
                  <p className="tv-pb-soft-card-body">{opt.note}</p>
                </div>
              ))}
            </div>
          )}

          {pkg.extraDetailsBody?.trim() && (
            <div className="tv-pb-insider-box tv-pb-card-avoid" style={{ marginTop: "3.6mm", padding: "3mm 3.8mm" }}>
              <div className="tv-pb-display" style={{ fontSize: "9.2pt", fontWeight: 800, color: "#070b24" }}>
                {pkg.extraDetailsTitle?.trim() || "Good to Know"}
              </div>
              <p className="tv-pb-body" style={{ margin: "1.2mm 0 0", fontSize: "8.4pt", lineHeight: 1.52, whiteSpace: "pre-wrap", color: "#29324b" }}>
                {pkg.extraDetailsBody.trim()}
              </p>
            </div>
          )}
        </section>

        {/* SECTION: Couples & Romantic Ideas (if present) */}
        {rom && rom.dates.length > 0 && (
          <section className="tv-pb-section">
            <div className="tv-pb-sec-head">
              <div className="tv-pb-sec-head-left">
                <span className="tv-pb-sec-num">{nextSecNum()}</span>
                <h2 className="tv-pb-sec-title">Curated for Couples</h2>
              </div>
              <span className="tv-pb-serif" style={{ fontStyle: "italic", fontSize: "9.2pt", color: "#475569" }}>
                {rom.line}
              </span>
            </div>

            <div className="tv-pb-two-col-cards" style={{ marginTop: 0 }}>
              {rom.dates.slice(0, 4).map((d) => (
                <div key={d.title} className="tv-pb-soft-card">
                  <div className="tv-pb-mono" style={{ fontSize: "6.8pt", fontWeight: 700, color: "var(--pb-accent)", textTransform: "uppercase" }}>
                    {d.when}
                  </div>
                  <h3 className="tv-pb-soft-card-title" style={{ marginTop: "0.7mm" }}>{d.title}</h3>
                  <p className="tv-pb-soft-card-body">{d.text}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SECTION: Pricing Notes, Paperwork & Booking Terms */}
        <section className="tv-pb-section">
          <div className="tv-pb-sec-head">
            <div className="tv-pb-sec-head-left">
              <span className="tv-pb-sec-num">{nextSecNum()}</span>
              <h2 className="tv-pb-sec-title">Pricing Notes, Paperwork &amp; Terms</h2>
            </div>
            <span className="tv-pb-sec-sub">Important pre-booking details</span>
          </div>

          <div className="tv-pb-notes-stack">
            {!!pkg.priceNotes?.length && (
              <div className="tv-pb-note-panel">
                <h3 className="tv-pb-note-panel-title">Pricing Notes</h3>
                <ul className="tv-pb-ul">
                  {pkg.priceNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            {pkg.facts?.paperwork && (
              <div className="tv-pb-note-panel">
                <h3 className="tv-pb-note-panel-title">ID, Visa &amp; Travel Paperwork</h3>
                <p className="tv-pb-body" style={{ margin: 0, fontSize: "8.4pt", lineHeight: 1.52, color: "#334155" }}>
                  {pkg.facts.paperwork}
                </p>
              </div>
            )}

            <div className="tv-pb-note-panel">
              <h3 className="tv-pb-note-panel-title">Terms &amp; Conditions</h3>
              <ol className="tv-pb-ol">
                {terms.map((term, idx) => (
                  <li key={idx}>{term}</li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* SECTION: Verified Traveller Reviews (only when matched reviews exist) */}
        {packageReviews.length > 0 && (
          <section className="tv-pb-section">
            <div className="tv-pb-sec-head">
              <div className="tv-pb-sec-head-left">
                <span className="tv-pb-sec-num">{nextSecNum()}</span>
                <h2 className="tv-pb-sec-title">Verified Traveller Reviews</h2>
              </div>
              <span className="tv-pb-sec-sub">
                ★ {avgRating} average from {packageReviews.length} {packageReviews.length === 1 ? "traveller" : "travellers"}
              </span>
            </div>

            <div className="tv-pb-reviews-grid" data-single={packageReviews.length === 1 ? "true" : "false"}>
              {packageReviews.slice(0, 2).map((rev) => (
                <div key={rev.id} className="tv-pb-review-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "2mm" }}>
                    <span className="tv-pb-display" style={{ fontSize: "9.4pt", fontWeight: 800 }}>
                      {rev.customerName}
                    </span>
                    <span style={{ color: "#b45309", fontSize: "8pt", fontWeight: 700 }}>
                      {"★".repeat(Math.max(1, Math.min(5, rev.rating)))}
                    </span>
                  </div>
                  <div className="tv-pb-body" style={{ fontSize: "7.3pt", color: "#5b647d", marginTop: "0.4mm" }}>
                    {rev.destination}
                    {rev.tripDuration ? ` · ${rev.tripDuration}` : ""}
                    {rev.travelDate ? ` · ${rev.travelDate}` : ""}
                  </div>
                  <p className="tv-pb-review-quote">&ldquo;{rev.quote}&rdquo;</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* FINAL CLOSING CARD: Book or Customize with Through Vacations */}
        <footer className="tv-pb-closing-card">
          <div className="tv-pb-closing-band">
            <div style={{ display: "flex", alignItems: "center", gap: "2.4mm" }}>
              <BrandMarkSvg size={16} />
              <span className="tv-pb-logo-word" style={{ fontSize: "10.5pt" }}>Through Vacations</span>
              <span style={{ opacity: 0.65, fontSize: "8pt" }}>·</span>
              <span className="tv-pb-body" style={{ fontSize: "8.2pt", fontWeight: 600, color: "#ffd23f" }}>
                Ready to confirm or tailor this holiday?
              </span>
            </div>
            <span className="tv-pb-mono" style={{ fontSize: "7.2pt", fontWeight: 700 }}>
              {COMPANY.website}
            </span>
          </div>

          <div className="tv-pb-closing-body">
            <div>
              <div className="tv-pb-closing-label">Head Office</div>
              <p className="tv-pb-closing-text">
                <strong>{COMPANY.legalName}</strong>
                <br />
                {COMPANY.address}
                <br />
                Office Hours: {COMPANY.hours}
              </p>
            </div>

            <div>
              <div className="tv-pb-closing-label">Talk to a Planner</div>
              <p className="tv-pb-closing-text">
                <strong>Call / WhatsApp:</strong> {siteDefaults.phone}
                <br />
                <strong>Bookings:</strong> {COMPANY.emails.booking}
                <br />
                <strong>General:</strong> {COMPANY.emails.general}
              </p>
            </div>

            <div style={{ textAlign: "center" }}>
              <BrandedInvoiceQr value={pageUrl} size={54} />
              <div className="tv-pb-body" style={{ fontSize: "6.8pt", fontWeight: 600, color: "#475569", marginTop: "0.8mm" }}>
                Scan to book online
              </div>
            </div>
          </div>
        </footer>
      </div>
    </article>
  );
}

function TieredPrintDay({
  day,
  selectedOptionId,
}: {
  day: PackageDurationDay;
  selectedOptionId: string;
}) {
  const chosenOption = day.options?.find((o) => o.id === selectedOptionId) ?? day.options?.[0];
  const alternateOptions = day.options?.filter((o) => o.id !== chosenOption?.id) ?? [];
  const bullets = chosenOption?.bullets ?? day.bullets;
  const stops = chosenOption?.stops ?? day.stops;
  const isDeparture = day.overnight === "Departure";

  return (
    <li className="tv-pb-day-card">
      <div className="tv-pb-day-rail">
        <span className="tv-pb-day-badge">DAY {String(day.day).padStart(2, "0")}</span>
        {day.badge && <span className="tv-pb-day-tag">{day.badge}</span>}
        {day.subtitle && !day.badge && <span className="tv-pb-day-tag">{day.subtitle}</span>}
        {day.overnight && (
          <div className="tv-pb-day-overnight">
            <strong>{isDeparture ? "Journey End" : "Overnight"}</strong>
            {isDeparture ? "Departure day" : day.overnight}
          </div>
        )}
      </div>

      <div className="tv-pb-day-body">
        <h3 className="tv-pb-day-title">
          {day.title}
          {chosenOption ? ` — ${chosenOption.label}` : ""}
        </h3>

        {!!stops?.length && (
          <div className="tv-pb-day-stops">
            {stops.map((stop, idx) => (
              <span key={`${stop}-${idx}`}>
                {idx > 0 && <span className="tv-pb-stop-arrow"> → </span>}
                {stop}
              </span>
            ))}
          </div>
        )}

        {!!bullets.length && (
          <ul className="tv-pb-day-bullets">
            {bullets.map((bullet, idx) => (
              <li key={idx}>{bullet}</li>
            ))}
          </ul>
        )}

        {alternateOptions.map((alt) => (
          <div key={alt.id} className="tv-pb-day-alt-option">
            <strong>Alternative Option — {alt.label}:</strong>{" "}
            {alt.stops?.length ? `${alt.stops.join(" → ")}. ` : ""}
            {alt.bullets.join(" ")}
          </div>
        ))}
      </div>
    </li>
  );
}
