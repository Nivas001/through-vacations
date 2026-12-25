"use client";

import { DocumentsDesk } from "./documents-desk";
import { hotelQuoteForm } from "./hotel/quote-form";
import { hotelVoucherForm } from "./hotel/voucher-form";
import { tourForm } from "./tour/tour-form";
import { transportQuoteForm } from "./transport/quote-form";
import { transportVoucherForm } from "./transport/voucher-form";

type Props = { onOpenSettings: () => void };
const shared = { placeholder: "Customer, phone, THV ID or destination" };

export const ToursDesk = (props: Props) => <DocumentsDesk {...props} {...shared} form={tourForm} title="Tour quotations" about="Make a full trip quotation, then download it or send it on WhatsApp or email." monthLabel="Month of travel" />;
export const HotelQuotesDesk = (props: Props) => <DocumentsDesk {...props} form={hotelQuoteForm} placeholder="Customer, phone, THV ID or hotel" title="Hotel quotations" about="Quote rooms at one hotel, then turn it into a voucher when it is booked." monthLabel="Month of check-in" />;
export const HotelVouchersDesk = (props: Props) => <DocumentsDesk {...props} form={hotelVoucherForm} placeholder="Guest, phone, hotel, voucher or booking ID" title="Hotel vouchers" about="The paper your guest shows at the hotel. Make one here, or from a quotation." monthLabel="Month of check-in" />;
export const TransportQuotesDesk = (props: Props) => <DocumentsDesk {...props} form={transportQuoteForm} placeholder="Customer, phone, THV ID or place" title="Transport quotations" about="Quote a vehicle for a trip, then turn it into a voucher when it is booked." monthLabel="Month of pickup" />;
export const TransportVouchersDesk = (props: Props) => <DocumentsDesk {...props} form={transportVoucherForm} placeholder="Passenger, phone, place, voucher or booking ID" title="Transport vouchers" about="The vehicle, driver and pickup details your customer travels with. Make one here, or from a quotation." monthLabel="Month of pickup" />;
