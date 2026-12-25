"use client";

import { useState } from "react";
import { FileCheck2, Loader2 } from "lucide-react";
import { voucherFromTour } from "@/lib/documents/hotel";
import { voucherFromTourActivity } from "@/lib/documents/activity";
import { transportVoucherFromTour } from "@/lib/documents/transport";
import { priceOption } from "@/lib/documents/pricing";
import { blankCosts, blankTour } from "@/lib/documents/tour";
import { tourInternal, tourProblems } from "@/lib/documents/tour-contents";
import { COMPANY, formatINR } from "@/lib/site";
import { FOCUS, Pane, SELECT } from "../../travel/booking/parts";
import type { DocumentForm, StepProps as AnyStepProps } from "../editor";
import { hotelVoucherForm } from "../hotel/voucher-form";
import { useMakeVoucher } from "../make-voucher";
import { makeInternalPdf, makeTourPdf } from "../pdf/make";
import { activityVoucherForm } from "../activity/voucher-form";
import { transportVoucherForm } from "../transport/voucher-form";
import { CustomerStep } from "./customer-step";
import { DaysStep } from "./days-step";
import { ExtrasStep } from "./extras-step";
import { HotelsStep } from "./hotels-step";
import type { StepProps } from "./parts";
import { PriceStep } from "./price-step";
import { WordsStep } from "./words-step";

/** The tour steps call their details "tour". */
const forTour = ({ details, ...rest }: AnyStepProps<"tour">): StepProps => ({ ...rest, tour: details });

export const tourForm: DocumentForm<"tour"> = {
  kind: "tour",
  blank: (settings) => ({ details: blankTour(settings), costs: blankCosts() }),
  reuse: ({ details, costs }, settings) => {
    const fresh = blankTour(settings);
    return {
      details: {
        ...details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", startDate: "", date: fresh.date, validUntil: fresh.validUntil,
        payment: { ...details.payment, advanceDue: "", secondDue: "", balanceDue: "" },
        options: details.options.map((o) => ({ ...o, stays: o.stays.map((s) => ({ ...s, checkIn: "", checkOut: "" })) })),
        activities: details.activities.map((a) => ({ ...a, date: "" })),
      },
      costs: { ...costs, note: "" },
    };
  },
  title: (details) => details.guest || details.title || details.destination,
  steps: [
    { label: "Customer", render: (props) => <CustomerStep {...forTour(props)} /> },
    { label: "Day plan", render: (props) => <DaysStep {...forTour(props)} /> },
    { label: "Hotels", render: (props) => <HotelsStep {...forTour(props)} /> },
    { label: "Transport & activities", render: (props) => <ExtrasStep {...forTour(props)} /> },
    { label: "Price", render: (props) => <PriceStep {...forTour(props)} /> },
    { label: "Wording", render: (props) => <WordsStep {...forTour(props)} /> },
  ],
  sending: {
    problems: ({ details, costs }, today) => tourProblems(details, costs, today),
    priceStep: 4,
    makePdf: makeTourPdf,
    contact: (d) => ({ email: d.email, whatsapp: d.whatsapp || d.phone }),
    whatsapp: ({ details, costs }, { thvId, url }) => [
      `Hello ${details.guest},`, "", `Here is your quotation for ${details.title || `${details.destination} tour`} from Through Vacations.`, `THV ID: ${thvId}`,
      ...details.options.flatMap((option) => { const { price } = priceOption(details, costs, option); return price ? [`${option.name}: ${formatINR(price)}`] : []; }),
      ...(url ? ["", "See the full plan, ask a question or accept it here:", url] : []),
      "", [details.consultant.name, details.consultant.phone].filter(Boolean).join(", "),
    ].join("\n"),
    copies: [{ needs: "costs", label: "Internal copy", about: "Costs, profit and providers, for your team only.", make: ({ details, costs }, settings, ids) => makeInternalPdf(tourInternal(details, costs, ids), { ...settings.company, name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline }) }],
    next: function MakeVouchers({ form, settings, save, doc: shown }) {
      const [chosen, setChosen] = useState("");
      const [busy, setBusy] = useState(false);
      const { open, notice } = useMakeVoucher(hotelVoucherForm, "hotel-vouchers", settings);
      const fun = useMakeVoucher(activityVoucherForm, "activity-vouchers", settings);
      const [activityId, setActivityId] = useState("");
      const ride = useMakeVoucher(transportVoucherForm, "transport-vouchers", settings);
      const hotels = form.details.options.flatMap((option) => option.stays.filter((stay) => stay.hotel).map((stay) => ({ option, stay, id: `${option.id}/${stay.id}` })));
      const accepted = shown?.answers.find((a) => a.kind === "accept" && a.version === shown.version)?.optionName;
      const pick = hotels.some((h) => h.id === chosen) ? chosen : (hotels.find((h) => h.option.name === accepted) ?? hotels[0])?.id ?? "";
      async function make() {
        setBusy(true);
        const doc = await save();
        const [optionId, stayId] = pick.split("/");
        const option = doc?.details.options.find((o) => o.id === optionId);
        const stay = option?.stays.find((s) => s.id === stayId);
        if (doc && option && stay) open(voucherFromTour(doc.details, option, stay, doc, settings), doc.id);
        setBusy(false);
      }
      async function makeRide() {
        setBusy(true);
        const doc = await save();
        if (doc) ride.open(transportVoucherFromTour(doc.details, doc, settings), doc.id);
        setBusy(false);
      }
      const activities = form.details.activities.filter((a) => a.name.trim());
      const activity = activities.find((a) => a.id === activityId) ?? activities[0];
      async function makeActivity() {
        setBusy(true);
        const doc = await save();
        const item = doc?.details.activities.find((a) => a.id === activity?.id);
        if (doc && item) fun.open(voucherFromTourActivity(doc.details, item, doc, settings), doc.id);
        setBusy(false);
      }
      const vehicle = form.details.transport.vehicle.trim();
      return (
        <>
        {hotels.length > 0 && <Pane title="Hotel vouchers">
          <p className="mt-1 text-sm text-[var(--cb-muted)]">Make a voucher for each hotel the customer chose. It keeps the same THV ID.</p>
          {notice}
          <div className="mt-3 flex flex-wrap gap-2">
            <select aria-label="Hotel" className={`${SELECT} ${FOCUS} !mt-0 min-w-0 flex-1 basis-52`} value={pick} onChange={(e) => setChosen(e.target.value)}>
              {hotels.map((h) => <option key={h.id} value={h.id}>{h.stay.hotel} ({h.option.name})</option>)}
            </select>
            <button type="button" disabled={busy} onClick={() => void make()} className="cb-btn">{busy ? <Loader2 className="size-4 animate-spin" /> : <FileCheck2 className="size-4" />} Make voucher</button>
          </div>
        </Pane>}
        {vehicle && <Pane title="Transport voucher">
          <p className="mt-1 text-sm text-[var(--cb-muted)]">For the {vehicle}, with the pickup, the dates and the day plan filled in. You only add the vehicle number and driver.</p>
          {ride.notice}
          <button type="button" disabled={busy} onClick={() => void makeRide()} className="cb-btn mt-3">{busy ? <Loader2 className="size-4 animate-spin" /> : <FileCheck2 className="size-4" />} Make transport voucher</button>
        </Pane>}
        {activity && <Pane title="Activity vouchers">
          <p className="mt-1 text-sm text-[var(--cb-muted)]">Make a voucher for each activity that is booked, with the date, time and people filled in.</p>
          {fun.notice}
          <div className="mt-3 flex flex-wrap gap-2">
            <select aria-label="Activity" className={`${SELECT} ${FOCUS} !mt-0 min-w-0 flex-1 basis-52`} value={activity.id} onChange={(e) => setActivityId(e.target.value)}>
              {activities.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <button type="button" disabled={busy} onClick={() => void makeActivity()} className="cb-btn">{busy ? <Loader2 className="size-4 animate-spin" /> : <FileCheck2 className="size-4" />} Make activity voucher</button>
          </div>
        </Pane>}
        </>
      );
    },
  },
};
