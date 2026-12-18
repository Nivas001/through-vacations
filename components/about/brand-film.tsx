import { SectionHeading } from "@/components/brand/section-heading";

/**
 * Through Vacations brand film ("Break the Loop 2.0", 86s, 30fps).
 * Landscape (16:9) on tablets and up, portrait (9:16) on phones.
 * Each video only downloads when someone presses play (preload="none").
 */
export function BrandFilm() {
  return (
    <section className="mt-28">
      <SectionHeading eyebrow="Our film" title="Break the *loop*">
        One film on everything we do — from tailored domestic, international &amp; combo holidays and live Stranger Trips to flights, passport assistance, corporate &amp; college groups, South India B2B ground handling, and our Creator Programme. Captions are on screen, so it works with the sound off.
      </SectionHeading>
      <div className="mt-10">
        <video
          className="card-lift hidden aspect-video w-full rounded-[1.75rem] border bg-[#070b24] sm:block"
          controls
          playsInline
          preload="none"
          poster="/media/film/through-vacations-film-landscape.webp"
          aria-label="Through Vacations brand film, landscape"
        >
          <source src="/media/film/through-vacations-film-landscape.mp4" type="video/mp4" />
        </video>
        <video
          className="card-lift mx-auto block aspect-[9/16] w-full max-w-sm rounded-[1.75rem] border bg-[#070b24] sm:hidden"
          controls
          playsInline
          preload="none"
          poster="/media/film/through-vacations-film-portrait.webp"
          aria-label="Through Vacations brand film, portrait"
        >
          <source src="/media/film/through-vacations-film-portrait.mp4" type="video/mp4" />
        </video>
      </div>
    </section>
  );
}
