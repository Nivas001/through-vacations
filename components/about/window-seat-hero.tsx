import Image from "next/image";
import Link from "next/link";
import { MapPin, Waves } from "lucide-react";
import "./window-seat-hero.css";

type HeroLink = { href: string; label: string };

type WindowSeatProps = {
  eyebrow: string;
  description: string;
  primary: HeroLink;
  secondary: HeroLink;
};

export function WindowSeatHero({ eyebrow, description, primary, secondary }: WindowSeatProps) {
  return (
    <section className="window-seat-hero" aria-labelledby="window-seat-title">
      <figure className="window-seat-view">
        <div className="window-seat-frame">
          <div className="window-seat-glass">
            <Image
              src="/media/ladakh-2.webp"
              alt="A blue Himalayan lake surrounded by the mountains of Ladakh"
              fill
              preload
              sizes="(max-width: 650px) 30vw, (max-width: 1000px) 34vw, 360px"
              className="object-cover"
            />
          </div>
        </div>
        <figcaption><MapPin size={15} aria-hidden /> Ladakh, India</figcaption>
      </figure>
      <div className="window-seat-copy">
        <p className="window-seat-eyebrow"><Waves size={18} aria-hidden />{eyebrow}</p>
        <h1 id="window-seat-title">Take the <br /><span className="marker-highlight hero-marker">window</span> <span className="marker-highlight hero-marker">seat.</span></h1>
        <p className="window-seat-description">{description}</p>
        <div className="window-seat-actions">
          <Link className="window-seat-primary" href={primary.href}>{primary.label}</Link>
          <Link className="window-seat-secondary" href={secondary.href}>{secondary.label}</Link>
        </div>
      </div>
    </section>
  );
}
