import { blankOptionCosts, blankStayCosts, stayDates, type Amount, type TourCosts, type TourDetails, type TourOption } from "./tour";

const sum = (values: (number | null | undefined)[]) => values.reduce<number>((total, value) => total + (value ?? 0), 0);
const amountOf = (amount: Amount, base: number) => (amount.kind === "%" ? (base * (amount.value ?? 0)) / 100 : amount.value ?? 0);

/** One option's price. Whole rupees, rounded once at the end. Options never affect each other. */
export function priceOption(tour: TourDetails, costs: TourCosts, option: TourOption) {
  const own = costs.options[option.id] ?? blankOptionCosts();
  const stays = option.stays.map((stay) => {
    const line = own.stays[stay.id] ?? blankStayCosts();
    const nights = stayDates(tour, option, stay).nights;
    const rooms = (line.rate ?? 0) * (stay.rooms ?? 0) * nights;
    return { id: stay.id, nights, rooms, total: rooms + sum([line.extraBed, line.childWithoutBed, line.meals, line.guests, line.taxes, line.other]) };
  });
  const shared = sum(Object.values(costs.shared));
  const supplier = Math.round(own.lump ?? sum(stays.map((stay) => stay.total)) + shared);
  const service = own.service ?? 0;
  const markup = amountOf(own.markup, supplier);
  const beforeDiscount = supplier + service + markup;
  const discount = amountOf(own.discount, beforeDiscount);
  const worked = Math.max(0, Math.round(beforeDiscount - discount));
  const price = own.final ?? worked;
  const people = (tour.adults ?? 0) + (tour.children ?? 0);
  const advance = Math.min(price, Math.max(0, Math.round(amountOf(tour.payment.advance, price))));
  const second = Math.min(price - advance, Math.max(0, tour.payment.second ?? 0));
  return {
    stays, shared, supplier, service, markup: Math.round(markup), discount: Math.round(discount), worked, price,
    profit: price - supplier,
    belowCost: price > 0 && price < supplier,
    perPerson: people > 0 ? Math.round(price / people) : 0,
    advance, second, balance: price - advance - second,
  };
}
