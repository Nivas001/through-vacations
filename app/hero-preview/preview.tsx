"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BlueHorizon, DepartureBoard, FieldGuide, PostcardClub, SouthernRoutes, WindowSeat } from "./heroes";
import "./preview.css";

const concepts = [
  { id: "blue-horizon", name: "Blue Horizon", Hero: BlueHorizon },
  { id: "field-guide", name: "Field Guide", Hero: FieldGuide },
  { id: "postcard-club", name: "Postcard Club", Hero: PostcardClub },
  { id: "departure-board", name: "Departure Board", Hero: DepartureBoard },
  { id: "southern-routes", name: "Southern Routes", Hero: SouthernRoutes },
  { id: "window-seat", name: "Window Seat", Hero: WindowSeat },
];
const preferenceKey = "through-vacations:hero-choice";
function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  window.addEventListener("storage", listener);
  window.addEventListener("hero-choice", listener);
  return () => {
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("storage", listener);
    window.removeEventListener("hero-choice", listener);
  };
}
function activeIndex() {
  return Math.max(0, concepts.findIndex(c => c.id === location.hash.slice(1)));
}
function savedId() {
  try { return localStorage.getItem(preferenceKey) ?? ""; } catch { return ""; }
}
export function HeroPreview() {
  const index = useSyncExternalStore(subscribe, activeIndex, () => 0);
  const saved = useSyncExternalStore(subscribe, savedId, () => "");
  const [temporary, setTemporary] = useState("");
  const choice = concepts.find(c => c.id === (temporary || saved));
  const { Hero, id } = concepts[index];
  function choose() {
    try {
      localStorage.setItem(preferenceKey, id);
      setTemporary("");
      window.dispatchEvent(new Event("hero-choice"));
    } catch { setTemporary(id); }
  }
  function move(delta: number) {
    location.hash = concepts[(index + delta + concepts.length) % concepts.length].id;
  }
  return <div className="hp-shell">
    <header className="hp-mast"><Logo /><nav aria-label="Travel"><Link href="/domestic">Domestic</Link><Link href="/international">International</Link><Link href="/upcoming">Group trips</Link></nav><Link className="hp-plan" href="/plan">Plan my trip</Link></header>
    <main><Hero /></main>
    <aside className="hp-review" aria-label="Homepage design review">
      <div className="hp-review-title"><span>Design preview</span><strong>Homepage hero</strong></div>
      <div className="hp-controls"><button aria-label="Previous design" onClick={() => move(-1)}><ChevronLeft /></button>
        <label className="hp-select"><select aria-label="Preview design" value={id} onChange={e => { location.hash = e.target.value; }}>
          {concepts.map((c,i) => <option key={c.id} value={c.id}>{i + 1} / 6 · {c.name}</option>)}</select><ChevronDown size={15}/></label>
        <button aria-label="Next design" onClick={() => move(1)}><ChevronRight /></button></div>
      <button className="hp-save" aria-pressed={choice?.id === id} onClick={choose}>{choice?.id === id ? <Check size={17}/> : <Bookmark size={17}/>}
        {choice?.id === id ? "Selected" : "Choose this hero"}</button>
      {choice && <p role="status" className="hp-status">Your pick is <b>{choice.name}</b>. Send its name in chat to apply it to the homepage.</p>}
    </aside>
  </div>;
}
