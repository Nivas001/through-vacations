import { notFound, redirect } from "next/navigation";
import { PrintDocumentButton } from "@/components/travel/print-document-button";
import { getServerSession } from "@/lib/auth/server";
import { getTeamMember } from "@/lib/auth/team";
import { getCreatorApplicationDetail } from "@/lib/creators/db";
import { COMPANY, formatINR, siteDefaults } from "@/lib/site";
import { travelDb } from "@/lib/travel/db";
import { formatDay } from "@/lib/travel/dates";
import { signInvoiceCode } from "@/lib/travel/invoice-sig";

export const dynamic = "force-dynamic";

export default async function CreatorDocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string }>;
}) {
  const session = await getServerSession();
  if (!(await getTeamMember(session?.user))?.can.includes("marketing")) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const query = await searchParams;
  const docType = query.type === "certificate" ? "certificate" : "voucher";

  const db = await travelDb();
  const detail = await getCreatorApplicationDetail(db, id);
  if (!detail) notFound();

  const { application, registration, deliverables } = detail;
  // Only documents that were issued can be printed.
  const docCode = docType === "certificate" ? deliverables?.certificateCode : registration?.voucherCode;
  if (!docCode) notFound();

  let verifySig = "";
  try {
    verifySig = await signInvoiceCode(docCode);
  } catch {
    verifySig = "VERIFY-OFFICE";
  }

  const issuedAt = docType === "certificate" ? deliverables?.certificateIssuedAt : registration?.confirmedAt ?? registration?.updatedAt;
  const issuedDate = new Date(issuedAt || application.updatedAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  if (docType === "certificate") {
    return (
      <div className="min-h-screen bg-slate-100 p-6 text-slate-900 print:bg-white print:p-0">
        <div className="mx-auto mb-4 flex max-w-4xl items-center justify-between print:hidden">
          <div className="text-xs font-semibold text-slate-600">
            Through Vacations Creator Certificate · {docCode}
          </div>
          <PrintDocumentButton label="Print / Save Certificate PDF" />
        </div>

        <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border-4 border-[#1e4be6] bg-white shadow-xl print:rounded-none print:shadow-none">
          <div className="bg-[#1e4be6] px-10 py-8 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold tracking-[0.22em] text-[#ffd23f] uppercase">
                  Through Vacations Creator Community
                </div>
                <div className="mt-1 font-display text-3xl font-extrabold tracking-tight">
                  Certificate of Participation
                </div>
              </div>
              <div className="text-right font-mono text-xs text-white/85">
                <div>{docCode}</div>
                <div className="text-[10px] text-[#ffd23f]">SIG: {verifySig.slice(0, 12).toUpperCase()}</div>
              </div>
            </div>
          </div>

          <div className="px-10 py-12 text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-slate-500 uppercase">
              This is proudly presented to
            </p>
            <h1 className="mt-4 font-display text-4xl font-black tracking-tight text-[#081538]">
              {application.fullName}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-slate-600">
              In recognition of active participation, creative travel storytelling, and community contribution during the{" "}
              <strong className="text-slate-900">Through Vacations Creator Programme</strong> —{" "}
              <strong className="text-slate-900">
                {registration?.programmeBatchLabel || application.preferredDestination}
              </strong>
              {registration?.confirmedTravelDates ? ` (${registration.confirmedTravelDates})` : ""}.
            </p>

            <div className="mx-auto mt-8 grid max-w-xl grid-cols-3 gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-xs">
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase">Application Token</div>
                <div className="mt-0.5 font-mono font-bold text-slate-900">{application.token}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase">Destination</div>
                <div className="mt-0.5 font-bold text-slate-900">{application.preferredDestination}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase">Issued On</div>
                <div className="mt-0.5 font-bold text-slate-900">{issuedDate}</div>
              </div>
            </div>

            <div className="mt-12 flex items-end justify-between border-t border-slate-200 pt-6 text-left text-xs">
              <div>
                <div className="font-bold text-slate-900">Vijay &amp; Pagalavan</div>
                <div className="text-slate-500">Co-Founders · {COMPANY.legalName}</div>
              </div>
              <div className="text-right text-slate-500">
                <div className="font-bold text-[#1e4be6]">THROUGH VACATIONS</div>
                <div>Travel • Explore • Create • Connect</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Confirmation Voucher
  return (
    <div className="min-h-screen bg-slate-100 p-6 text-slate-900 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between print:hidden">
        <div className="text-xs font-semibold text-slate-600">
          Creator Registration Voucher · {docCode}
        </div>
        <PrintDocumentButton label="Print / Save Voucher PDF" />
      </div>

      <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl print:rounded-none print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#1e4be6] px-8 py-6 text-white">
          <div>
            <div className="text-[11px] font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
              Creator Registration Confirmation Voucher
            </div>
            <h1 className="mt-1 font-display text-2xl font-extrabold">
              Through Vacations Creator Programme
            </h1>
          </div>
          <div className="text-right font-mono text-xs">
            <div className="font-bold text-[#ffd23f]">{docCode}</div>
            <div className="text-white/80">Token: {application.token}</div>
          </div>
        </div>

        <div className="space-y-6 p-8 text-sm">
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-2">
            <div>
              <div className="text-[11px] font-bold text-slate-500 uppercase">Creator Participant</div>
              <div className="mt-1 text-base font-extrabold text-slate-900">{application.fullName}</div>
              <div className="text-xs text-slate-600">
                {application.emailRaw} · {application.mobileRaw}
              </div>
              <div className="text-xs text-slate-600">
                {application.city}, {application.state}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-slate-500 uppercase">Confirmed Batch Details</div>
              <div className="mt-1 text-base font-extrabold text-slate-900">
                {registration?.programmeBatchLabel || application.preferredDestination}
              </div>
              <div className="text-xs text-slate-600">
                Travel Dates: {registration?.confirmedTravelDates || application.preferredMonth}
              </div>
              <div className="text-xs text-slate-600">Issued: {issuedDate}</div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Participation Fee</div>
              <div className="mt-1 font-mono text-base font-bold">
                {registration?.participationFeeInr ? formatINR(registration.participationFeeInr) : "Complimentary / TBA"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Amount Received</div>
              <div className="mt-1 font-mono text-base font-bold text-emerald-700">
                {formatINR(registration?.amountReceivedInr ?? 0)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Balance Due</div>
              <div className="mt-1 font-mono text-base font-bold">
                {formatINR(registration?.balanceAmountInr ?? 0)}
              </div>
            </div>
          </div>

          {deliverables?.agreedDeliverablesText && (
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="text-xs font-bold text-[#1e4be6] uppercase">Agreed Content Deliverables</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {deliverables.agreedDeliverablesText}
              </p>
              {deliverables.submissionDeadline && (
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  Submission Deadline: {formatDay(deliverables.submissionDeadline)}
                </p>
              )}
            </div>
          )}

          <div className="border-t border-slate-200 pt-4 text-xs text-slate-500">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {COMPANY.legalName} · {siteDefaults.phone} · {COMPANY.emails.general}
              </span>
              <span className="font-mono">VERIFICATION: {verifySig.slice(0, 12).toUpperCase()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
