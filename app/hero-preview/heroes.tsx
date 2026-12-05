"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Camera, Compass, MapPin, Plane } from "lucide-react";
import { WindowSeatHero } from "@/components/about/window-seat-hero";
import "./heroes.css";

function Photo({ file, alt, sizes = "100vw" }: { file: string; alt: string; sizes?: string }) {
  return <Image src={`/media/${file}.webp`} alt={alt} fill sizes={sizes} loading="eager" unoptimized className="hv-photo" />;
}

const scenes = [
  { place: "Maldives", detail: "Indian Ocean", file: "maldives-4", slug: "maldives", alt: "Aerial view of turquoise reefs in the Indian Ocean", heading: "A little more ocean.", text: "Trade your morning commute for a swim above the reef. We’ll plan your island stay around the days you have." },
  { place: "Kashmir", detail: "Dal Lake", file: "kashmir", slug: "kashmir", alt: "Boats crossing Dal Lake below snow-covered mountains", heading: "Wake up on the lake.", text: "Watch Srinagar stir from the water, then head into the mountains. Tell us how long you’d like to stay." },
  { place: "Thailand", detail: "Phi Phi Islands", file: "thailand-2", slug: "phuket-krabi", alt: "Clear water between the limestone cliffs of the Phi Phi Islands", heading: "Out past the cliffs.", text: "Leave the shore for quiet coves and limestone islands. Find a Phuket and Krabi itinerary to make your own." },
];

export function BlueHorizon() {
  const [index, setIndex] = useState(0);
  const scene = scenes[index];
  return <section className="hv hv-horizon">
    <Photo file={scene.file} alt={scene.alt} />
    <div className="hv-horizon-copy">
      <p className="hv-location"><MapPin size={16} /> {scene.detail}, {scene.place}</p>
      <h1>{scene.heading}</h1><p className="hv-body">{scene.text}</p>
      <Link className="hv-button" href={`/packages/${scene.slug}`}>Explore {scene.place}</Link>
    </div>
    <div className="hv-film"><span className="hv-film-label">Featured escapes</span><div className="hv-film-options">{scenes.map((s, i) =>
      <button key={s.slug} aria-pressed={i === index} onClick={() => setIndex(i)}>
        <span className="hv-thumb"><Photo file={s.file} alt="" sizes="62px" /></span>{s.place}
      </button>)}</div></div>
  </section>;
}

export function FieldGuide() {
  return <section className="hv hv-guide">
    <div className="hv-guide-title"><span className="hv-kicker"><Compass size={18} /> The India field guide</span><h1>Days on <br/>Dal Lake.</h1>
      <p className="hv-body">Start in Srinagar, where the first boats leave before the city wakes. Head higher for the meadows of Gulmarg and Pahalgam.</p>
      <Link className="hv-button" href="/packages/kashmir">See the Kashmir itinerary</Link></div>
    <figure className="hv-guide-figure"><div><Photo file="kashmir" alt="Shikaras on Dal Lake beneath the mountains" sizes="60vw" /></div><figcaption><Camera size={16} /> Dal Lake, Srinagar <span>Jammu &amp; Kashmir</span></figcaption></figure>
  </section>;
}

const cards = [
  { city: "Jaipur", file: "udaipur-jaipur-4", alt: "The pink sandstone façade of Hawa Mahal", slug: "udaipur-jaipur" },
  { city: "Puducherry", file: "pondicherry", alt: "Ochre walls and white shutters in the French Quarter", slug: "pondicherry" },
  { city: "Alleppey", file: "munnar-alleppey-2", alt: "A houseboat on the backwaters of Kerala", slug: "munnar-alleppey" },
];

export function PostcardClub() {
  return <section className="hv hv-post">
    <div className="hv-post-copy"><p className="hv-kicker">A note from Puducherry</p><h1>Wish you <br/>were here.</h1>
      <p className="hv-body">A yellow lane in our hometown. A pink palace in Jaipur. A houseboat all to yourself. Pick a postcard and we’ll take you there.</p>
      <Link className="hv-button" href="/domestic">Browse India holidays</Link></div>
    <div className="hv-postcards">{cards.map(c => <Link className="hv-card" key={c.city} href={`/packages/${c.slug}`}>
      <div><Photo file={c.file} alt={c.alt} sizes="28vw" /></div><span>{c.city}</span></Link>)}</div>
  </section>;
}

const routes = [
  { code: "HKT", name: "Phuket", country: "Thailand", file: "thailand", slug: "phuket-krabi", alt: "Limestone cliffs overlooking a turquoise Thai beach" },
  { code: "DXB", name: "Dubai", country: "United Arab Emirates", file: "dubai-3", slug: "dubai", alt: "Boats and the illuminated Dubai waterfront" },
  { code: "MLE", name: "Malé", country: "Maldives", file: "maldives", slug: "maldives", alt: "An island fringed by shallow water in the Maldives" },
];
export function DepartureBoard() {
  const [index,setIndex] = useState(0);
  const route = routes[index];
  return <section className="hv hv-board"><div className="hv-board-left">
    <span className="hv-kicker"><Plane size={17} /> International holidays</span><h1>Departures</h1>
    <p className="hv-body">Choose a destination to explore its holiday itinerary.</p>
    <div className="hv-board-list">{routes.map((r,i) => <button key={r.code} aria-pressed={index === i} onClick={() => setIndex(i)}>
      <span className="hv-code">{r.code}</span><span>{r.name}</span><span className="hv-radio" aria-hidden="true" /></button>)}</div></div>
    <div className="hv-screen"><Photo file={route.file} alt={route.alt} sizes="50vw" />
      <div className="hv-screen-caption"><span>{route.country}</span><h2>{route.name}</h2><Link className="hv-button" href={`/packages/${route.slug}`}>View holiday itinerary</Link></div>
    </div></section>;
}

const south = [
  { label: "The hills", name: "Ooty", file: "ooty", alt: "Sunlight breaking across the green Nilgiri hills", slug: "ooty" },
  { label: "The backwaters", name: "Alleppey", file: "munnar-alleppey-2", alt: "Kerala houseboat drifting on calm water", slug: "munnar-alleppey" },
  { label: "The coast", name: "Puducherry", file: "pondicherry", alt: "Yellow colonial architecture in Puducherry", slug: "pondicherry" },
];
export function SouthernRoutes() {
  return <section className="hv hv-south"><div className="hv-south-title"><h1>Head south.</h1><div><p className="hv-body">From our home in Puducherry, three ways to get to know South India.</p><Link className="hv-inline" href="/domestic">All domestic tours</Link></div></div>
    <div className="hv-triptych">{south.map(s => <Link key={s.name} href={`/packages/${s.slug}`}><Photo file={s.file} alt={s.alt} sizes="34vw" /><div><span>{s.label}</span><h2>{s.name}</h2></div></Link>)}</div>
  </section>;
}

export function WindowSeat() {
  return (
    <WindowSeatHero
      eyebrow="Himalayan escapes"
      description="Blue lakes, high passes and long drives through Ladakh. Let our Puducherry team piece together your mountain holiday."
      primary={{ href: "/packages/ladakh", label: "Explore Ladakh" }}
      secondary={{ href: "/plan", label: "Plan a custom trip" }}
    />
  );
}
