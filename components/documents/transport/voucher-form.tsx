"use client";

import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BOOKING_STATES } from "@/lib/documents/hotel";
import { newId } from "@/lib/documents/tour";
import {
  blankTransportVoucher, blankTransportVoucherCosts, blankVoucherVehicle, transportSupplierContents, transportVoucherInternal, transportVoucherProblems, tripName, vehicleName, type VoucherVehicle,
} from "@/lib/documents/transport";
import { COMPANY } from "@/lib/site";
import { indiaDate } from "@/lib/travel/types";
import { Pane } from "../../travel/booking/parts";
import { BookingField, pickBooking } from "../booking-field";
import type { DocumentForm, StepProps } from "../editor";
import { AreaField, Lines, SelectField, TextField } from "../fields";
import { makeInternalPdf, makeTransportVoucherPdf } from "../pdf/make";
import { PersonPane } from "../person";
import { change, putBack } from "../tour/parts";
import { TermsFields } from "../tour/words-step";
import { VoucherMoney } from "../voucher-money";
import { SchedulePane, TripPane, VehicleKindFields } from "./steps";

type Props = StepProps<"transport-voucher">;

const Passenger = ({ details, set, settings }: Props) => (
  <PersonPane title="Passenger" nameLabel="Passenger name" value={details} settings={settings} onChange={set}>
    <BookingField value={details.bookingRef} onChange={(bookingRef) => set({ bookingRef })} onPick={(b) => set((d) => pickBooking(d, b))} />
    <SelectField label="Booking status" value={details.bookingState} choices={BOOKING_STATES} onChange={(bookingState) => set({ bookingState: bookingState as typeof details.bookingState })} />
    <TextField label="Quotation number" optional value={details.quotationRef} maxLength={40} onChange={(quotationRef) => set({ quotationRef })} />
    <TextField label="Voucher date" type="date" value={details.date} onChange={(date) => set({ date })} />
  </PersonPane>
);

const TripStep = ({ details, set }: Props) => (
  <div className="space-y-5">
    <TripPane voucher trip={details} set={set} />
    <Pane title="Journey back">
      <p className="mt-1 text-sm text-[var(--cb-muted)]">Optional. The return date is with the trip above.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <TextField label="Return time" optional value={details.returnTime} maxLength={40} placeholder="9:00 am" onChange={(returnTime) => set({ returnTime })} />
        <TextField label="Return pickup" optional value={details.returnFrom} maxLength={300} onChange={(returnFrom) => set({ returnFrom })} />
        <TextField label="Return drop" optional value={details.returnTo} maxLength={300} onChange={(returnTo) => set({ returnTo })} />
      </div>
    </Pane>
    <SchedulePane trip={details} set={set} />
  </div>
);

function Vehicles({ details, set }: Props) {
  const remove = (vehicle: VoucherVehicle, at: number) => {
    set((d) => ({ vehicles: d.vehicles.filter((v) => v.id !== vehicle.id) }));
    toast(`${vehicleName(vehicle)} deleted.`, { action: { label: "Undo", onClick: () => set((d) => ({ vehicles: putBack(d.vehicles, at, vehicle) })) } });
  };
  return (
    <div className="space-y-5">
      <Pane title="Vehicles and drivers">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">One card for each vehicle. Don&apos;t have the driver yet? Leave it blank. The voucher says the details will follow, and you send it again when you have them.</p>
        <div className="mt-4 space-y-4">
          {details.vehicles.map((vehicle, i) => {
            const update = (patch: Partial<VoucherVehicle>) => set((d) => ({ vehicles: change(d.vehicles, vehicle.id, patch) }));
            return (
              <div key={vehicle.id} role="group" aria-label={`Vehicle ${i + 1}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">Vehicle {i + 1}</h3>
                  <div className="flex gap-1.5">
                    <button type="button" aria-label={`Copy vehicle ${i + 1}`} disabled={details.vehicles.length >= 40} onClick={() => set((d) => ({ vehicles: putBack(d.vehicles, i + 1, { ...vehicle, id: newId(), number: "", driver: "", driverPhone: "", driverPhone2: "" }) }))} className="cb-btn cb-btn-sm disabled:opacity-40"><Copy className="size-3.5" /></button>
                    <button type="button" aria-label={`Delete vehicle ${i + 1}`} disabled={details.vehicles.length === 1} onClick={() => remove(vehicle, i)} className="cb-btn cb-btn-sm disabled:opacity-40"><Trash2 className="size-3.5" /></button>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-3">
                  <VehicleKindFields value={vehicle} onChange={update} />
                  <TextField label="Vehicle number" value={vehicle.number} maxLength={40} placeholder="PY 01 AB 1234" autoCapitalize="characters" onChange={(number) => update({ number })} />
                  <TextField label="Colour" optional value={vehicle.colour} maxLength={60} onChange={(colour) => update({ colour })} />
                  <TextField label="Driver's name" value={vehicle.driver} maxLength={120} onChange={(driver) => update({ driver })} />
                  <TextField label="Driver's phone" value={vehicle.driverPhone} maxLength={40} inputMode="tel" onChange={(driverPhone) => update({ driverPhone })} />
                  <TextField label="Another number" optional value={vehicle.driverPhone2} maxLength={40} inputMode="tel" onChange={(driverPhone2) => update({ driverPhone2 })} />
                  <TextField label="Driver reports at (time)" optional value={vehicle.reportTime} maxLength={60} placeholder="5:15 am" onChange={(reportTime) => update({ reportTime })} />
                  <TextField label="Driver reports at (place)" optional className="col-span-2 lg:col-span-1" value={vehicle.reportPlace} maxLength={300} placeholder="Hotel entrance" onChange={(reportPlace) => update({ reportPlace })} />
                </div>
              </div>
            );
          })}
        </div>
        <button type="button" disabled={details.vehicles.length >= 40} onClick={() => set((d) => ({ vehicles: [...d.vehicles, blankVoucherVehicle()] }))} className="cb-btn mt-4"><Plus className="size-4" /> Add vehicle</button>
      </Pane>
    </div>
  );
}

const Instructions = ({ details, set }: Props) => (
  <div className="space-y-5">
    <Pane title="How to meet the vehicle"><AreaField label="Where the vehicle waits, and how to find the driver" optional className="mt-3" rows={2} value={details.reporting} maxLength={1000} placeholder="The driver waits at arrival gate 2 with a name board." onChange={(reporting) => set({ reporting })} /></Pane>
    <div className="grid gap-5 lg:grid-cols-2">
      <Pane title="Instructions for the passenger"><div className="mt-4"><Lines label="Instructions for the passenger" lines={details.instructions} onChange={(instructions) => set({ instructions })} addLabel="Add instruction" /></div></Pane>
      <Pane title="Special notes">
        <p className="mt-1 text-sm text-[var(--cb-muted)]">The driver and the operator see these too.</p>
        <div className="mt-4"><Lines label="Special notes" lines={details.notes} onChange={(notes) => set({ notes })} addLabel="Add note" placeholder="Child seat needed" /></div>
      </Pane>
    </div>
    <Pane title="Payment and help">
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <TextField label="Payment, as the passenger sees it" optional value={details.payment} maxLength={300} list="transport-payment" placeholder="Prepaid" onChange={(payment) => set({ payment })} />
        <datalist id="transport-payment"><option value="Prepaid" /><option value="Pay the driver at the end of the trip" /><option value="Part paid. Pay the balance to the driver." /></datalist>
        <TextField label="Who to call for help" value={details.emergency.name} maxLength={100} onChange={(name) => set((d) => ({ emergency: { ...d.emergency, name } }))} />
        <TextField label="Their phone" value={details.emergency.phone} maxLength={40} inputMode="tel" onChange={(phone) => set((d) => ({ emergency: { ...d.emergency, phone } }))} />
      </div>
    </Pane>
    <Pane title="Transport policies">
      <TermsFields terms={details.terms} onChange={(update) => set((d) => ({ terms: update(d.terms) }))} />
    </Pane>
  </div>
);

export const transportVoucherForm: DocumentForm<"transport-voucher"> = {
  kind: "transport-voucher",
  blank: (settings) => ({ details: blankTransportVoucher(settings), costs: blankTransportVoucherCosts() }),
  reuse: ({ details, costs }) => ({
    details: {
      ...details, clientId: "", guest: "", phone: "", whatsapp: "", email: "", quotationRef: "", bookingRef: "", bookingState: "On request", date: indiaDate(), startDate: "", endDate: "", notes: [], payment: "",
      vehicles: details.vehicles.map((v) => ({ ...v, number: "", colour: "", driver: "", driverPhone: "", driverPhone2: "" })),
    },
    costs: { ...blankTransportVoucherCosts(), supplier: costs.supplier, supplierContact: costs.supplierContact },
  }),
  title: (details) => details.guest || tripName(details),
  steps: [
    { label: "Passenger", render: (props) => <Passenger {...props} /> },
    { label: "Trip", render: (props) => <TripStep {...props} /> },
    { label: "Vehicle and driver", render: (props) => <Vehicles {...props} /> },
    { label: "Instructions", render: (props) => <Instructions {...props} /> },
    { label: "Money", render: (props) => <VoucherMoney {...props} other="operator" /> },
  ],
  sending: {
    problems: ({ details }, today) => transportVoucherProblems(details, today),
    makePdf: makeTransportVoucherPdf,
    contact: (d) => ({ email: d.email, whatsapp: d.whatsapp || d.phone }),
    whatsapp: ({ details }, { number }) => {
      const drivers = details.vehicles.filter((v) => v.driver || v.driverPhone || v.number).map((v) => [vehicleName(v), v.number.toUpperCase(), [v.driver, v.driverPhone].filter(Boolean).join(" ")].filter(Boolean).join(", "));
      return [
        `Hello ${details.guest},`, "", `Here is your transport voucher${tripName(details) ? ` for ${tripName(details)}` : ""} from Through Vacations.`, `Voucher number: ${number}`,
        ...(drivers.length ? ["", ...drivers] : ["", "We will send the vehicle number and the driver's phone before pickup."]), "", [details.emergency.name, details.emergency.phone].filter(Boolean).join(", "),
      ].join("\n");
    },
    copies: [
      { label: "Driver's trip sheet", about: "Pickup, passenger's phone and day plan for the driver. No prices.", make: ({ details }, settings, ids) => makeTransportVoucherPdf(transportSupplierContents({ voucher: details }, "driver", settings, ids)) },
      { label: "Operator's copy", about: "Asks for these vehicles. No prices, and no passenger phone number.", make: ({ details }, settings, ids) => makeTransportVoucherPdf(transportSupplierContents({ voucher: details }, "operator", settings, ids)) },
      { needs: "costs", label: "Internal copy", about: "Costs, profit and operator payment, for your team only.", make: ({ details, costs }, settings, ids) => makeInternalPdf(transportVoucherInternal(details, costs, ids), { ...settings.company, name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline }) },
    ],
    files: "Vehicle confirmation",
  },
};
