import type { FaqItem } from "../types";

export const faqTopics = ["Booking", "Payments", "Changes", "Visas & documents", "On the trip", "Groups & offices"];

/** The published FAQ list. The travel desk can edit, add, hide and reorder these. */
export const defaultFaqs: FaqItem[] = [
  { id: "faq-1", published: true, topic: "Booking", q: "How do I book a holiday?", a: "Pick a holiday and choose Reserve, or send a custom quote request. A planner confirms availability, sends your personal quote, and your booking is confirmed once you accept it and pay the advance." },
  { id: "faq-2", published: true, topic: "Booking", q: "Is reserving on the website a confirmed booking?", a: "Not yet. It sends us your request with dates and travellers. Nothing is charged online. We confirm availability first and then share the quote and payment details." },
  { id: "faq-3", published: true, topic: "Booking", q: "Can you customise a package?", a: "Yes, every trip is tailored. Change the number of nights, hotels, activities or add another destination. Tell us in the request notes or on WhatsApp." },
  { id: "faq-4", published: true, topic: "Booking", q: "How do I check the status of my booking?", a: "Open Manage my trip and enter your reference with the phone number or email you used. You will see the status, dates, payments and your office contact." },
  { id: "faq-5", published: true, topic: "Payments", q: "Are the prices on the site final?", a: "They are indicative starting prices from our published promotions, usually per person on twin sharing. Your personal quote confirms the final price for your dates and group." },
  { id: "faq-6", published: true, topic: "Payments", q: "When do I pay?", a: "An advance confirms the booking, and the balance is due by the date in your quote, usually before travel documents are issued. We share payment details directly with you." },
  { id: "faq-7", published: true, topic: "Payments", q: "Do I get a receipt?", a: "Yes. Every payment is recorded against your booking reference, and you can see what is paid and what is due on Manage my trip." },
  { id: "faq-8", published: true, topic: "Changes", q: "Can I change my dates after booking?", a: "Usually, yes. Tell your planner as early as possible. Changes depend on availability and may carry supplier charges, which we confirm in writing first." },
  { id: "faq-9", published: true, topic: "Changes", q: "What if I need to cancel?", a: "Cancellation charges depend on the hotels, flights and activities booked and how close to travel you cancel. The schedule for your trip is listed in your quote before you confirm." },
  { id: "faq-10", published: true, topic: "Changes", q: "What happens if weather affects an activity?", a: "Island, water and mountain activities depend on local conditions. If one is cancelled for safety, we reschedule where possible or arrange an alternative." },
  { id: "faq-11", published: true, topic: "Visas & documents", q: "Can you help with visas and passports?", a: "Yes, we offer visa assistance and passport services. Requirements depend on your destination and nationality, and the final decision rests with the authorities." },
  { id: "faq-12", published: true, topic: "Visas & documents", q: "What ID do I need for trips within India?", a: "A valid government photo ID for each adult. Some places, such as parts of Ladakh or the Andamans, may need extra permits, which we arrange or explain in your quote." },
  { id: "faq-13", published: true, topic: "Visas & documents", q: "Are flights included?", a: "Inclusions vary by package. Flights, visas and insurance are quoted separately unless your personal quote says they are included." },
  { id: "faq-14", published: true, topic: "On the trip", q: "Who do I contact during the trip?", a: "Your office is a WhatsApp message or call away. The contact is on your confirmation and on Manage my trip." },
  { id: "faq-15", published: true, topic: "On the trip", q: "Do you recommend travel insurance?", a: "Yes, especially for international trips. We can share options with your quote." },
  { id: "faq-16", published: true, topic: "On the trip", q: "Can you plan for seniors, kids or dietary needs?", a: "Yes. Tell us when you book and we will plan easier days, suitable rooms and meals where available." },
  { id: "faq-17", published: true, topic: "Groups & offices", q: "Do you organise corporate, student and family group trips?", a: "Yes: corporate offsites and incentive trips, student industrial visits, friends and family groups, camping and resort stays. See Group & corporate trips." },
  { id: "faq-18", published: true, topic: "Groups & offices", q: "Where are your offices?", a: "In Pondicherry and Chennai. Most planning happens on WhatsApp and phone, and you are welcome to visit either office by appointment." },
  { id: "faq-19", published: true, topic: "Groups & offices", q: "I live outside India. Can I book with you?", a: "Yes. International enquiries are welcome. Add your departure city, country and preferred budget currency in the quote form." },
];
