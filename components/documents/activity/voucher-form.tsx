"use client";

import {
  activityProviderContents, activityVoucherInternal, activityVoucherProblems, blankActivityVoucher, blankActivityVoucherCosts,
} from "@/lib/documents/activity";
import { BOOKING_STATES } from "@/lib/documents/hotel";
import { COMPANY } from "@/lib/site";
import { formatDay } from "@/lib/travel/dates";
import { indiaDate } from "@/lib/travel/types";
import { Pane } from "../../travel/booking/parts";
import { BookingField, pickBooking } from "../booking-field";
import type { DocumentForm, StepProps } from "../editor";
import { Lines, NumberField, SelectField, TextField } from "../fields";
import { makeActivityVoucherPdf, makeInternalPdf } from "../pdf/make";
import { PersonPane } from "../person";
import { TermsFields } from "../tour/words-step";
import { VoucherMoney } from "../voucher-money";
import { ActivityFields, ParticipantsPane } from "./steps";

type Props = StepProps<"activity-voucher">;

const Customer = ({ details, set, settings }: Props) => (
  <div className="space-y-5">
    <PersonPane value={details} settings={settings} onChange={set}>
      <BookingField value={details.bookingRef} onChange={(bookingRef) => set({ bookingRef })} onPick={(b) => set((d) => pickBooking(d, b))} />
      <TextField label="Quotation number" optional value={details.quotationRef} maxLength={40} onChange={(quotationRef) => set({ quotationRef })} />
      <TextField label="Voucher date" type="date" value={details.date} onChange={(date) => set({ date })} />
    </PersonPane>
    <ParticipantsPane value={details} set={set} />
    <Pane title="Special needs"><div className="mt-4"><Lines label="Special needs" lines={details.requests} onChange={(requests) => set({ requests })} addLabel="Add need" placeholder="One person can't swim" /></div></Pane>
  </div>
);

const ActivityStep = ({ details, set }: Props) => (
  <Pane title="Activity">
    <ActivityFields voucher activity={details.activity} update={(make) => set((d) => ({ activity: { ...d.activity, ...make(d.activity) } }))}>
      <TextField label="Reporting time" className="sm:col-span-2" value={details.reportTime} maxLength={60} placeholder="6:45 am" onChange={(reportTime) => set({ reportTime })} />
    </ActivityFields>
  </Pane>
);

const Confirmation = ({ details, set }: Props) => (
  <div className="space-y-5">
    <Pane title="Provider">
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Printed on the voucher, so the customer knows who to call on the day.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <TextField label="Provider" value={details.activity.provider} maxLength={160} onChange={(provider) => set((d) => ({ activity: { ...d.activity, provider } }))} />
        <TextField label="Contact person" optional value={details.contact} maxLength={120} onChange={(contact) => set({ contact })} />
        <TextField label="Contact's phone" optional value={details.contactPhone} maxLength={60} inputMode="tel" onChange={(contactPhone) => set({ contactPhone })} />
      </div>
    </Pane>
    <Pane title="Provider's confirmation">
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <SelectField label="Booking status" value={details.bookingState} choices={BOOKING_STATES} onChange={(bookingState) => set({ bookingState: bookingState as typeof details.bookingState })} />
        <TextField label="Confirmation number" value={details.confirmationNumber} maxLength={120} onChange={(confirmationNumber) => set({ confirmationNumber })} />
        <TextField label="Ticket reference" optional value={details.ticketRef} maxLength={200} onChange={(ticketRef) => set({ ticketRef })} />
        <NumberField label="Number of tickets" value={details.tickets} onChange={(tickets) => set({ tickets })} />
      </div>
      <p className="mt-3 text-sm text-[var(--cb-muted)]">Keep the provider&apos;s own confirmation file in the last step.</p>
    </Pane>
  </div>
);

const Instructions = ({ details, set }: Props) => (
  <div className="space-y-5">
    <div className="grid gap-5 lg:grid-cols-2">
      <Pane title="Included"><div className="mt-4"><Lines label="Included" lines={details.inclusions} onChange={(inclusions) => set({ inclusions })} addLabel="Add more" placeholder="Safety equipment" /></div></Pane>
      <Pane title="Instructions"><div className="mt-4"><Lines label="Instructions" lines={details.instructions} onChange={(instructions) => set({ instructions })} addLabel="Add instruction" placeholder="Bring a towel" /></div></Pane>
    </div>
    <Pane title="Payment and help">
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <TextField label="Payment, as the customer sees it" optional value={details.payment} maxLength={300} list="activity-payment" placeholder="Prepaid" onChange={(payment) => set({ payment })} />
        <datalist id="activity-payment"><option value="Prepaid" /><option value="Pay when you report" /><option value="Part paid. Pay the balance when you report." /></datalist>
        <TextField label="Who to call for help" value={details.emergency.name} maxLength={100} onChange={(name) => set((d) => ({ emergency: { ...d.emergency, name } }))} />
        <TextField label="Their phone" value={details.emergency.phone} maxLength={40} inputMode="tel" onChange={(phone) => set((d) => ({ emergency: { ...d.emergency, phone } }))} />
      </div>
    </Pane>
    <Pane title="Safety and policies">
      <TermsFields terms={details.terms} onChange={(update) => set((d) => ({ terms: update(d.terms) }))} />
    </Pane>
  </div>
);

export const activityVoucherForm: DocumentForm<"activity-voucher"> = {
  kind: "activity-voucher",
  blank: (settings) => ({ details: blankActivityVoucher(settings), costs: blankActivityVoucherCosts() }),
  reuse: ({ details, costs }) => ({
    details: {
      ...details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", names: [], quotationRef: "", bookingRef: "", bookingState: "On request", date: indiaDate(), activity: { ...details.activity, date: "" },
      confirmationNumber: "", ticketRef: "", tickets: null, requests: [], payment: "",
    },
    costs: { ...blankActivityVoucherCosts(), supplier: costs.supplier, supplierContact: costs.supplierContact },
  }),
  title: (details) => details.guest || details.activity.name,
  steps: [
    { label: "Customer", render: (props) => <Customer {...props} /> },
    { label: "Activity", render: (props) => <ActivityStep {...props} /> },
    { label: "Confirmation", render: (props) => <Confirmation {...props} /> },
    { label: "Instructions", render: (props) => <Instructions {...props} /> },
    { label: "Money", render: (props) => <VoucherMoney {...props} other="provider" /> },
  ],
  sending: {
    problems: ({ details }, today) => activityVoucherProblems(details, today),
    makePdf: makeActivityVoucherPdf,
    contact: (d) => ({ email: d.email, whatsapp: d.whatsapp || d.phone }),
    whatsapp: ({ details }, { number }) => {
      const { activity: a } = details;
      const time = details.reportTime ? `Report by ${details.reportTime}` : a.time && `Starts at ${a.time}`;
      return [
        `Hello ${details.guest},`, "", `Here is your voucher for ${a.name} from Through Vacations. Please show it when you report.`, `Voucher number: ${number}`, ...(a.date ? [[formatDay(a.date), time].filter(Boolean).join(". ")] : []),
        ...(a.reporting ? [`Where: ${a.reporting}`] : []), ...(a.mapUrl ? [`Location: ${a.mapUrl}`] : []), "", [details.emergency.name, details.emergency.phone].filter(Boolean).join(", "),
      ].join("\n");
    },
    copies: [
      { label: "Provider's copy", about: "Who is coming and what to prepare. No prices, and no customer phone number.", make: ({ details }, settings, ids) => makeActivityVoucherPdf(activityProviderContents(details, settings, ids)) },
      { needs: "costs", label: "Internal copy", about: "Costs, profit and provider payment, for your team only.", make: ({ details, costs }, settings, ids) => makeInternalPdf(activityVoucherInternal(details, costs, ids), { ...settings.company, name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline }) },
    ],
    files: "Provider's confirmation",
  },
};
