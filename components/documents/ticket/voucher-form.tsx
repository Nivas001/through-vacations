"use client";

import { BOOKING_STATES } from "@/lib/documents/hotel";
import { blankTicketVoucher, blankTicketVoucherCosts, legsText, ticketInstructions, ticketTitle, ticketVoucherInternal, ticketVoucherProblems, type TicketMode } from "@/lib/documents/ticket";
import { COMPANY } from "@/lib/site";
import { indiaDate } from "@/lib/travel/types";
import { Pane } from "../../travel/booking/parts";
import { BookingField, pickBooking } from "../booking-field";
import type { DocumentForm, StepProps } from "../editor";
import { Lines, SelectField, TextField } from "../fields";
import { makeInternalPdf, makeTicketVoucherPdf } from "../pdf/make";
import { PersonPane } from "../person";
import { TermsFields } from "../tour/words-step";
import { VoucherMoney } from "../voucher-money";
import { JourneysStep, PassengersPane } from "./steps";

type Props = StepProps<"ticket-voucher">;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function Customer({ details, set, settings }: Props) {
  /** The usual wording follows the kind of ticket, unless someone has already changed it. */
  const setMode = (mode: TicketMode) => set((d) => {
    const policies = (of: TicketMode) => (of === "flight" ? settings.flightPolicies : settings.trainPolicies);
    return {
      mode, ...(same(d.instructions, ticketInstructions(d.mode, settings)) ? { instructions: ticketInstructions(mode, settings) } : {}), ...(same(d.terms, policies(d.mode)) ? { terms: structuredClone(policies(mode)) } : {}),
      // A class or quota of one means nothing on the other.
      journeys: d.mode === mode ? d.journeys : d.journeys.map((j) => ({ ...j, legs: j.legs.map((l) => ({ ...l, travelClass: "", quota: "" })) })),
    };
  });
  return (
    <div className="space-y-5">
      <Pane title="Ticket">
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <SelectField label="Flight or train" value={details.mode} choices={[["flight", "Flight"], ["train", "Train"]]} onChange={(mode) => setMode(mode as TicketMode)} />
          <SelectField label="Booking status" value={details.bookingState} choices={BOOKING_STATES} onChange={(bookingState) => set({ bookingState: bookingState as typeof details.bookingState })} />
          <TextField label="Booking reference" optional value={details.confirmationNumber} maxLength={120} onChange={(confirmationNumber) => set({ confirmationNumber })} />
        </div>
        <p className="mt-3 text-sm text-[var(--cb-muted)]">The PNR goes with each {details.mode} on the next step. Keep the e-ticket itself in the last step.</p>
      </Pane>
      <PersonPane value={details} settings={settings} onChange={set}>
        <BookingField value={details.bookingRef} onChange={(bookingRef) => set({ bookingRef })} onPick={(b) => set((d) => pickBooking(d, b))} />
        <TextField label="Quotation number" optional value={details.quotationRef} maxLength={40} onChange={(quotationRef) => set({ quotationRef })} />
        <TextField label="Date of this confirmation" type="date" value={details.date} onChange={(date) => set({ date })} />
      </PersonPane>
    </div>
  );
}

const Instructions = ({ details, set }: Props) => (
  <div className="space-y-5">
    <Pane title="Before they travel"><div className="mt-4"><Lines label="Before they travel" lines={details.instructions} onChange={(instructions) => set({ instructions })} addLabel="Add instruction" placeholder="Reach the airport 3 hours before departure" /></div></Pane>
    <Pane title="Payment and help">
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <TextField label="Payment, as the customer sees it" optional value={details.payment} maxLength={300} placeholder="Paid in full" onChange={(payment) => set({ payment })} />
        <TextField label="Who to call for help" value={details.emergency.name} maxLength={100} onChange={(name) => set((d) => ({ emergency: { ...d.emergency, name } }))} />
        <TextField label="Their phone" value={details.emergency.phone} maxLength={40} inputMode="tel" onChange={(phone) => set((d) => ({ emergency: { ...d.emergency, phone } }))} />
      </div>
    </Pane>
    <Pane title="Cancellation and changes">
      <p className="mt-1 text-sm text-[var(--cb-muted)]">A heading with nothing under it is not printed.</p>
      <TermsFields terms={details.terms} onChange={(update) => set((d) => ({ terms: update(d.terms) }))} />
    </Pane>
  </div>
);

export const ticketVoucherForm: DocumentForm<"ticket-voucher"> = {
  kind: "ticket-voucher",
  blank: (settings) => ({ details: blankTicketVoucher(settings), costs: blankTicketVoucherCosts() }),
  reuse: ({ details, costs }) => ({
    details: {
      ...details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", passengers: [], quotationRef: "", bookingRef: "", bookingState: "On request", confirmationNumber: "", date: indiaDate(), payment: "",
      journeys: details.journeys.map((j) => ({ ...j, legs: j.legs.map((l) => ({ ...l, date: "", arriveDate: "", pnr: "" })) })),
    },
    costs: { ...blankTicketVoucherCosts(), supplier: costs.supplier, supplierContact: costs.supplierContact },
  }),
  title: (details) => details.guest || ticketTitle(details.mode, details),
  steps: [
    { label: "Customer", render: (props) => <Customer {...props} /> },
    { label: "Journey", render: ({ details, set }) => <JourneysStep ticket mode={details.mode} trip={details} set={set} /> },
    { label: "Passengers", render: ({ details, set }) => <PassengersPane ticket mode={details.mode} trip={details} set={set} /> },
    { label: "Instructions", render: (props) => <Instructions {...props} /> },
    { label: "Money", render: (props) => <VoucherMoney {...props} other="supplier" /> },
  ],
  sending: {
    problems: ({ details }, today) => ticketVoucherProblems(details, today),
    makePdf: makeTicketVoucherPdf,
    contact: (d) => ({ email: d.email, whatsapp: d.whatsapp || d.phone }),
    whatsapp: ({ details }, { number }) => [
      `Hello ${details.guest},`, "", `Here is your ${details.mode} ticket from Through Vacations.`, `Our number: ${number}`, ...legsText(details).slice(0, 12), "", "Please carry a valid photo ID for every passenger.", "", [details.emergency.name, details.emergency.phone].filter(Boolean).join(", "),
    ].join("\n"),
    copies: [
      { needs: "costs", label: "Internal copy", about: "Costs, profit and supplier payment, for your team only.", make: ({ details, costs }, settings, ids) => makeInternalPdf(ticketVoucherInternal(details, costs, ids), { ...settings.company, name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline }) },
    ],
    files: "E-ticket",
    emailFiles: true,
  },
};
