"use client";

import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  BOOKING_STATES, blankHotelVoucher, blankHotelVoucherCosts, blankVisit, hotelVoucherInternal, hotelVoucherProblems, supplierContents, type VoucherVisit,
} from "@/lib/documents/hotel";
import { COMPANY } from "@/lib/site";
import { indiaDate } from "@/lib/travel/types";
import { Pane } from "../../travel/booking/parts";
import { BookingField, pickBooking } from "../booking-field";
import type { DocumentForm, StepProps } from "../editor";
import { Check, Lines, SelectField, TextField, Toggle } from "../fields";
import { PartyFields, PersonPane } from "../person";
import { makeHotelVoucherPdf, makeInternalPdf } from "../pdf/make";
import { change, putBack } from "../tour/parts";
import { TermsFields } from "../tour/words-step";
import { VoucherMoney } from "../voucher-money";
import { HotelPane, RoomsPane, TimesFields } from "./steps";

type Props = StepProps<"hotel-voucher">;
const Guest = ({ details, set, settings }: Props) => (
  <div className="space-y-5">
    <PersonPane title="Lead guest" nameLabel="Guest name" value={details} settings={settings} onChange={set}>
      <BookingField value={details.bookingRef} onChange={(bookingRef) => set({ bookingRef })} onPick={(b) => set((d) => pickBooking(d, b))} />
      <TextField label="Nationality" optional value={details.nationality} maxLength={80} onChange={(nationality) => set({ nationality })} />
      <TextField label="Quotation number" optional value={details.quotationRef} maxLength={40} onChange={(quotationRef) => set({ quotationRef })} />
      <TextField label="Voucher date" type="date" value={details.date} onChange={(date) => set({ date })} />
    </PersonPane>
    <Pane title="Everyone staying">
      <PartyFields value={details} onChange={set} />
      <h3 className="mt-5 mb-2 text-sm font-medium">Other guests&apos; names <span className="font-normal text-[var(--cb-muted)]">(optional)</span></h3>
      <Lines label="Other guests" lines={details.otherGuests} onChange={(otherGuests) => set({ otherGuests })} addLabel="Add guest" />
    </Pane>
  </div>
);

const Hotel = ({ details, set }: Props) => (
  <div className="space-y-5">
    <HotelPane voucher hotel={details.hotel} update={(update) => set((d) => ({ hotel: { ...d.hotel, ...update(d.hotel) } }))} />
    <Pane title="Hotel's confirmation">
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <SelectField label="Booking status" value={details.bookingState} choices={BOOKING_STATES} onChange={(bookingState) => set({ bookingState: bookingState as typeof details.bookingState })} />
        <TextField label="Confirmation number" value={details.confirmationNumber} maxLength={120} onChange={(confirmationNumber) => set({ confirmationNumber })} />
        <TextField label="Confirmed by" value={details.confirmedBy} maxLength={120} placeholder="Name of the person at the hotel" onChange={(confirmedBy) => set({ confirmedBy })} />
      </div>
      <p className="mt-3 text-sm text-[var(--cb-muted)]">Keep the hotel&apos;s own confirmation file in the last step.</p>
    </Pane>
  </div>
);

function Stay({ details, set }: Props) {
  const removeVisit = (visit: VoucherVisit, at: number) => {
    set((d) => ({ visits: d.visits.filter((v) => v.id !== visit.id) }));
    toast(`Visit ${at + 1} deleted.`, { action: { label: "Undo", onClick: () => set((d) => ({ visits: putBack(d.visits, at, visit) })) } });
  };
  return (
    <div className="space-y-5">
      <Pane title="When">
        <div role="group" aria-label="Kind of stay" className="mt-3 flex gap-1.5">
          <Toggle on={details.use === "stay"} onChange={() => set({ use: "stay" })}>Overnight stay</Toggle>
          <Toggle on={details.use === "day"} onChange={() => set((d) => ({ use: "day", visits: d.visits.length ? d.visits : [blankVisit()] }))}>Day use or refreshment</Toggle>
        </div>
        {details.use === "stay" ? (
          <>
            <TimesFields value={details} onChange={set} />
            <div className="mt-2 flex flex-wrap gap-x-6">
              <Check on={details.earlyCheckIn} onChange={(earlyCheckIn) => set({ earlyCheckIn })}>Hotel confirmed early check-in</Check>
              <Check on={details.lateCheckOut} onChange={(lateCheckOut) => set({ lateCheckOut })}>Hotel confirmed late check-out</Check>
            </div>
          </>
        ) : (
          <>
            <div className="mt-4 space-y-3">
              {details.visits.map((visit, i) => {
                const update = (patch: Partial<VoucherVisit>) => set((d) => ({ visits: change(d.visits, visit.id, patch) }));
                return (
                  <div key={visit.id} role="group" aria-label={`Visit ${i + 1}`} className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                    <TextField label={`Visit ${i + 1} date`} type="date" value={visit.date} onChange={(date) => update({ date })} />
                    <TextField label="Time" value={visit.time} maxLength={40} placeholder="5:30 am" onChange={(time) => update({ time })} />
                    <TextField label="How long" value={visit.duration} maxLength={60} placeholder="2.5 hours" onChange={(duration) => update({ duration })} />
                    <button type="button" aria-label={`Delete visit ${i + 1}`} disabled={details.visits.length === 1} onClick={() => removeVisit(visit, i)} className="cb-btn cb-btn-sm mb-1 justify-self-start disabled:opacity-40"><Trash2 className="size-3.5" /></button>
                  </div>
                );
              })}
            </div>
            <button type="button" disabled={details.visits.length >= 20} onClick={() => set((d) => ({ visits: [...d.visits, { ...blankVisit(), duration: d.visits.at(-1)?.duration ?? "" }] }))} className="cb-btn cb-btn-sm mt-3"><Plus className="size-3.5" /> Add visit</button>
          </>
        )}
      </Pane>
      <RoomsPane voucher rooms={details.rooms} update={(update) => set((d) => ({ rooms: update(d.rooms) }))} />
    </div>
  );
}

const Instructions = ({ details, set }: Props) => (
  <div className="space-y-5">
    <div className="grid gap-5 lg:grid-cols-2">
      <Pane title="Included"><div className="mt-4"><Lines label="Included" lines={details.inclusions} onChange={(inclusions) => set({ inclusions })} addLabel="Add more" placeholder="Refreshment only" /></div></Pane>
      <Pane title="Special requests"><div className="mt-4"><Lines label="Special requests" lines={details.requests} onChange={(requests) => set({ requests })} addLabel="Add request" /></div></Pane>
    </div>
    <Pane title="What the guest should know">
      <TextField label="Breakfast time" optional className="mt-4 sm:w-72" value={details.breakfast} maxLength={120} placeholder="7:30 am to 10:00 am" onChange={(breakfast) => set({ breakfast })} />
      <h3 className="mt-4 mb-2 text-sm font-medium">Instructions</h3>
      <Lines label="Instructions" lines={details.instructions} onChange={(instructions) => set({ instructions })} addLabel="Add instruction" placeholder="Anything extra is paid at the hotel" />
    </Pane>
    <Pane title="Payment and help">
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <TextField label="Payment, as the guest and hotel see it" value={details.payment} maxLength={300} list="voucher-payment" placeholder="Prepaid" onChange={(payment) => set({ payment })} />
        <datalist id="voucher-payment"><option value="Prepaid" /><option value="Pay at the hotel" /><option value="Part paid. Pay the balance at the hotel." /></datalist>
        <TextField label="Who to call for help" value={details.emergency.name} maxLength={100} onChange={(name) => set((d) => ({ emergency: { ...d.emergency, name } }))} />
        <TextField label="Their phone" value={details.emergency.phone} maxLength={40} inputMode="tel" onChange={(phone) => set((d) => ({ emergency: { ...d.emergency, phone } }))} />
      </div>
    </Pane>
    <Pane title="Hotel policies and cancellation">
      <TermsFields terms={details.terms} onChange={(update) => set((d) => ({ terms: update(d.terms) }))} />
    </Pane>
  </div>
);

export const hotelVoucherForm: DocumentForm<"hotel-voucher"> = {
  kind: "hotel-voucher",
  blank: (settings) => ({ details: blankHotelVoucher(settings), costs: blankHotelVoucherCosts() }),
  reuse: ({ details, costs }) => ({
    details: {
      ...details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", nationality: "", otherGuests: [], quotationRef: "", bookingRef: "", confirmationNumber: "", confirmedBy: "", bookingState: "On request",
      date: indiaDate(), checkIn: "", checkOut: "", earlyCheckIn: false, lateCheckOut: false, visits: details.visits.map((v) => ({ ...v, date: "" })), rooms: details.rooms.map((r) => ({ ...r, reference: "", guests: "" })), requests: [], payment: "",
    },
    costs: { ...blankHotelVoucherCosts(), supplier: costs.supplier, supplierContact: costs.supplierContact },
  }),
  title: (details) => details.guest || details.hotel.name,
  steps: [
    { label: "Guest", render: (props) => <Guest {...props} /> },
    { label: "Hotel", render: (props) => <Hotel {...props} /> },
    { label: "Stay", render: (props) => <Stay {...props} /> },
    { label: "Instructions", render: (props) => <Instructions {...props} /> },
    { label: "Money", render: (props) => <VoucherMoney {...props} /> },
  ],
  sending: {
    problems: ({ details }, today) => hotelVoucherProblems(details, today),
    makePdf: makeHotelVoucherPdf,
    contact: (d) => ({ email: d.email, whatsapp: d.whatsapp || d.phone }),
    whatsapp: ({ details }, { number }) => [
      `Hello ${details.guest},`, "", `Here is your voucher for ${details.hotel.name} from Through Vacations. Please show it when you arrive.`, `Voucher number: ${number}`,
      ...(details.hotel.mapUrl ? [`Location: ${details.hotel.mapUrl}`] : []), "", [details.emergency.name, details.emergency.phone].filter(Boolean).join(", "),
    ].join("\n"),
    copies: [
      { label: "Hotel's copy", about: "What the hotel should prepare. No prices, and no guest phone number.", make: ({ details }, settings, ids) => makeHotelVoucherPdf(supplierContents({ voucher: details }, settings, ids)) },
      { needs: "costs", label: "Internal copy", about: "Costs, profit and supplier payment, for your team only.", make: ({ details, costs }, settings, ids) => makeInternalPdf(hotelVoucherInternal(details, costs, ids), { ...settings.company, name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline }) },
    ],
    files: "Hotel's confirmation",
  },
};
