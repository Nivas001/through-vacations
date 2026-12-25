"use client";

import Image from "next/image";
import { isRemoteImage } from "@/lib/image-src";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import "./travel-album-rail.css";

export type TravelAlbum = {
  slug: string;
  destination: string;
  title: string;
  region: string;
  image: string;
  href: string;
};

function circularOffset(item: number, selected: number, total: number) {
  let offset = item - selected;
  if (offset > total / 2) offset -= total;
  if (offset < -total / 2) offset += total;
  return offset;
}

export function TravelAlbumRail({ albums }: { albums: TravelAlbum[] }) {
  const [index, setIndex] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [drag, setDrag] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [interaction, setInteraction] = useState(0);
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const suppressClick = useRef(false);
  const railRef = useRef<HTMLElement>(null);
  const active = albums[index];

  const goTo = useCallback((next: number) => {
    setIndex((next + albums.length) % albums.length);
    setSpinning(false);
    setInteraction((value) => value + 1);
  }, [albums.length]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    const initial = window.setTimeout(update, 0);
    query.addEventListener("change", update);
    return () => {
      window.clearTimeout(initial);
      query.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (albums.length < 2 || hovered || focused || spinning || reducedMotion || pointer.current) return;
    const timer = window.setTimeout(() => goTo(index + 1), 5000);
    return () => window.clearTimeout(timer);
  }, [albums.length, hovered, focused, spinning, reducedMotion, index, interaction, goTo]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointer.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pointer.current || pointer.current.id !== event.pointerId) return;
    const dx = event.clientX - pointer.current.x;
    const dy = event.clientY - pointer.current.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 7) {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
      setDrag(Math.max(-110, Math.min(110, dx)));
    }
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (!pointer.current || pointer.current.id !== event.pointerId) return;
    const dx = event.clientX - pointer.current.x;
    pointer.current = null;
    setDrag(0);
    if (Math.abs(dx) > 42) {
      suppressClick.current = true;
      goTo(index + (dx < 0 ? 1 : -1));
      window.setTimeout(() => { suppressClick.current = false; }, 0);
    }
  }

  function onCoverClick(itemIndex: number) {
    if (suppressClick.current) return;
    if (itemIndex === index) {
      setSpinning((value) => !value);
      setInteraction((value) => value + 1);
    } else {
      goTo(itemIndex);
    }
  }

  if (!active) return null;

  return (
    <section
      ref={railRef}
      className="travel-albums"
      aria-label="Travel albums"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") { event.preventDefault(); goTo(index - 1); }
        if (event.key === "ArrowRight") { event.preventDefault(); goTo(index + 1); }
      }}
    >
      <div className="travel-albums__intro">
        <div>
          <p className="travel-albums__overline">Through Vacations collection</p>
          <h2>The travel albums</h2>
        </div>
        <p>Pick a cover. Spin the record. Find the journey behind it.</p>
      </div>

      <div
        className="travel-albums__stage"
        aria-roledescription="carousel"
        aria-label="Featured destinations. Swipe or use the arrow buttons to browse."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {albums.map((album, itemIndex) => {
          const offset = circularOffset(itemIndex, index, albums.length);
          const distance = Math.abs(offset);
          const isActive = itemIndex === index;
          const isVisible = distance <= 3;
          const style: CSSProperties = {
            transform: `translate3d(calc(${offset} * var(--album-step) + ${drag}px), ${distance * 11}px, ${-distance * 54}px) rotateY(${-offset * 19}deg) rotateZ(${offset * 4.5}deg) scale(${1 - distance * 0.085})`,
            zIndex: 20 - distance,
            opacity: isVisible ? 1 : 0,
            pointerEvents: isVisible ? "auto" : "none",
          };
          return (
            <button
              key={album.slug}
              type="button"
              className="travel-albums__cover"
              style={style}
              data-active={isActive}
              data-spinning={isActive && spinning}
              aria-label={isActive ? `${spinning ? "Stop" : "Spin"} ${album.destination} travel record` : `Show ${album.destination} album`}
              aria-pressed={isActive ? spinning : undefined}
              tabIndex={distance <= 1 ? 0 : -1}
              onClick={() => onCoverClick(itemIndex)}
            >
              <span className="travel-albums__record" aria-hidden="true">
                <span className="travel-albums__record-face">
                  <span className="travel-albums__record-label">
                    <Image src={album.image} unoptimized={isRemoteImage(album.image)} alt="" fill sizes="70px" />
                  </span>
                </span>
              </span>
              <span className="travel-albums__sleeve">
                <Image src={album.image} unoptimized={isRemoteImage(album.image)} alt="" fill sizes="(max-width: 640px) 220px, 300px" className="travel-albums__photo" />
                <span className="travel-albums__grain" aria-hidden="true" />
                <span className="travel-albums__brand">through vacations</span>
                <span className="travel-albums__title">{album.destination}</span>
                <span className="travel-albums__edition">{album.region === "India" ? "India collection" : "World collection"}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="travel-albums__details" aria-live="polite">
        <p className="travel-albums__count">{String(index + 1).padStart(2, "0")} <span>/ {String(albums.length).padStart(2, "0")}</span></p>
        <div className="travel-albums__caption" key={active.slug}>
          <p>{active.destination}</p>
          <span>{active.title}</span>
        </div>
        <Link href={active.href} className="travel-albums__link">Explore this trip <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>

      <div className="travel-albums__controls" aria-label="Album rail controls">
        <button type="button" onClick={() => goTo(index - 1)} aria-label="Previous album" className="travel-albums__arrow"><ArrowLeft size={19} /></button>
        <div className="travel-albums__ruler" aria-label="Choose an album">
          {albums.map((album, itemIndex) => (
            <button
              key={album.slug}
              type="button"
              onClick={() => goTo(itemIndex)}
              aria-label={`Go to ${album.destination}`}
              aria-current={itemIndex === index ? "true" : undefined}
              className="travel-albums__tick"
            />
          ))}
        </div>
        <button type="button" onClick={() => goTo(index + 1)} aria-label="Next album" className="travel-albums__arrow"><ArrowRight size={19} /></button>
      </div>
      <p className="travel-albums__hint">Drag or swipe covers to browse · Tap the centre cover to spin</p>
    </section>
  );
}
