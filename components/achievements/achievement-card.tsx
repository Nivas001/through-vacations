"use client";
import { memo, type CSSProperties } from "react";
import type { AchievementCatalogItem } from "@/lib/travel/achievements";
import HoloCard, { type HoloCardProps } from "./HoloCard";
import "./achievement-card.css";

const foilOverrides: Partial<Record<string, HoloCardProps>> = {
  "first-departure": { preset: "bursts", intensity: 0.69, glare: 0.4 },
  "gta-6-quiz-special": { intensity: 0.58, glare: 0.25, edgeSparkle: 0.88, foilColor: "#edbfeb" },
};

export const AchievementCard = memo(function AchievementCard({
  card,
  active = false,
}: {
  card: AchievementCatalogItem;
  active?: boolean;
}) {
  const image = `/media/achievements/holo/${card.slug}-holo.webp`;
  const label = `${card.name} achievement. ${card.unlock}`;

  return (
    <HoloCard
      className={`achievement-card achievement-card--${card.slug} w-full!`}
      image={image}
      alt={label}
      active={active}
      width={340}
      radius={16}
      preset={card.foil}
      intensity={0.65}
      glare={0.32}
      foilColor={card.palette[1]}
      {...foilOverrides[card.slug]}
      frontContent={
        <div
          className="achievement-print"
          style={{ "--card-accent": card.palette[1], "--card-ink": card.palette[2] } as CSSProperties}
        >
          <div className="achievement-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" />
            <span className="achievement-wordmark">
              <span>through</span>
              <span>Vacations</span>
            </span>
          </div>
          {card.slug === "founding-traveller" ? <span className="achievement-edition">Edition 01</span> : null}
          <div className="achievement-copy">
            <h3 className="achievement-title">
              {card.title.map((line) => <span key={line}>{line}</span>)}
            </h3>
            <p>{card.unlock}</p>
          </div>
        </div>
      }
    />
  );
});
