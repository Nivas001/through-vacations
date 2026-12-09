import { FeatureIllustration, type FeatureScene } from "./feature-illustration";
export const serviceStyles = {"page": "svc-page", "ground": "svc-ground", "passport": "svc-passport", "flight": "svc-flight", "group": "svc-group", "adventure": "svc-adventure", "art": "svc-art", "heroArt": "svc-heroArt", "heroNote": "svc-heroNote", "panel": "svc-panel", "sectionTop": "svc-sectionTop", "sectionArt": "svc-sectionArt", "feature": "svc-feature", "featureArt": "svc-featureArt", "compactArt": "svc-compactArt", "featureIcon": "svc-featureIcon", "featureCopy": "svc-featureCopy"};
const styles = serviceStyles;

export type ServiceTheme = "adventure" | "ground" | "passport" | "flight" | "group";

/** Decorative, resolution-independent travel scenes; visible headings provide their meaning. */
export function ServiceArt({ theme, compact = false }: { theme: ServiceTheme; compact?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 400 260" fill="none" className={compact ? styles.compactArt : styles.art}>
      <ellipse cx="202" cy="229" rx="163" ry="16" fill="currentColor" opacity=".09" />
      <circle cx="204" cy="125" r="103" fill="currentColor" opacity=".06" />
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M36 91h34m-17-17v34M334 49h18m-9-9v18" opacity=".35" />
        <circle cx="330" cy="168" r="5" opacity=".4" />
        {theme === "ground" && <>
          <circle cx="285" cy="71" r="29" fill="#FFDC77" stroke="none" />
          <path d="M40 209c55-43 119-33 174-6s106 23 148-7" strokeDasharray="6 8" />
          <path d="M81 189V83m0 20c-36-45-63-5-63-5 28-7 44-5 63 5Zm0 0c5-52 44-43 49-30-27 0-36 13-49 30Zm0 0c37-22 53 0 54 15-23-15-36-14-54-15Z" fill="#75BD98" />
          <path d="M230 178V91h70v87m-82 0h94M239 91l26-28 27 28" fill="#FBE2A5" />
          <path d="M249 178v-33h24v33m-30-68h10m20 0h10m-40 17h10m20 0h10" />
          <rect x="94" y="146" width="136" height="63" rx="14" fill="#FFFDF5" />
          <path d="M104 158h75v27h-75zm87 0h22l7 27h-29z" fill="#A7DACE" />
          <circle cx="122" cy="211" r="13" fill="#225E52" /><circle cx="202" cy="211" r="13" fill="#225E52" />
          <circle cx="122" cy="211" r="5" fill="white" /><circle cx="202" cy="211" r="5" fill="white" />
        </>}
        {theme === "passport" && <>
          <g transform="rotate(12 250 140)"><rect x="196" y="62" width="112" height="155" rx="9" fill="#FFFDF8" /><path d="M217 88h65m-65 15h42m-42 58h65m-65 14h50m-50 14h55" opacity=".4" /><circle cx="260" cy="132" r="16" fill="#D9EEE0" /><path d="m252 131 6 6 12-13" /></g>
          <g transform="rotate(-13 150 150)"><rect x="83" y="65" width="117" height="157" rx="10" fill="#68518F" stroke="#4B3675" /><rect x="91" y="73" width="101" height="141" rx="5" stroke="#D9C7F4" /><circle cx="142" cy="134" r="29" stroke="#FFE2A1" /><ellipse cx="142" cy="134" rx="13" ry="29" stroke="#FFE2A1" /><path d="M114 134h56m-50-15h44m-44 30h44m-45 33h46m-36 10h26" stroke="#FFE2A1" /></g>
          <circle cx="290" cy="205" r="27" fill="#F1CB73" /><path d="m278 205 9 9 16-20" stroke="#6C4D24" strokeWidth="4" />
        </>}
        {theme === "flight" && <>
          <path d="M30 103h58a15 15 0 0 0-28-10 18 18 0 0 0-30 10Zm254 83h75a18 18 0 0 0-33-12 23 23 0 0 0-42 12Z" fill="white" stroke="none" />
          <circle cx="285" cy="67" r="27" fill="#FFD982" stroke="none" />
          <path d="M56 206c2-67 141-5 209-111" strokeDasharray="5 8" opacity=".5" />
          <g transform="rotate(-17 205 119)"><path d="m75 126 102-17 34-67 24-3-12 64 79-7c18-2 28 4 30 12s-11 14-26 16l-83 10-35 65-23 3 16-62-74 4-26-18Z" fill="#FFFDF8" /><path d="m110 143-28 25-17-2 10-40m149-23 47-4m-89 41 41-6" /><path d="m274 105 8-1m-25 3 8-1m-25 3 8-1" strokeWidth="4" /></g>
          <path d="M265 225h79m-68-13h54" opacity=".3" />
        </>}
        {(theme === "group" || theme === "adventure") && <>
          <circle cx="288" cy="65" r="30" fill={theme === "group" ? "#F5B461" : "#FFE296"} stroke="none" />
          <path d="m35 196 88-115 81 115m-34 0 76-94 100 94" fill={theme === "group" ? "#EFC0A4" : "#A8C7DA"} stroke="none" />
          <path d="m97 115 26-34 25 35-24-8-10 13-17-6Z" fill="white" stroke="none" />
          <path d="M39 214c90-35 231-29 313 0" opacity=".4" />
          {[{x:128,y:148,c:"#648C82"},{x:198,y:132,c:"#E5AA50"},{x:264,y:149,c:"#C87868"}].map(({x,y,c}) => <g key={x}>
            <path d={`M${x-13} ${y+58}v-42q13-16 26 0v42`} fill={c} />
            <circle cx={x} cy={y} r="11" fill="#F3C8A6" />
            <path d={`m${x-8} ${y+58}-4 20m20-20 4 20m-25-56-14 18m39-18 14 18`} strokeWidth="5" />
            <path d={`M${x-9} ${y-6}q9-16 19 0`} fill="#403D43" />
          </g>)}
          <path d="m182 221 16-24 17 24h-33Z" fill="#F6BD69" /><path d="m181 228 35-3m-32 0 30 5" strokeWidth="4" />
        </>}
      </g>
      {/* Christmas theme overlay: fairy lights, stars, snow dots & mini pine tree */}
      <g className="xmas-ill-overlay" aria-hidden="true">
        <path d="M18 18 Q105 38 190 16" fill="none" stroke="#0e6b46" strokeOpacity=".45" strokeWidth="1.5" />
        <circle cx="48" cy="24" r="3" fill="#ff5464" className="xmas-bulb-a" />
        <circle cx="90" cy="28" r="3" fill="#ffd86b" className="xmas-bulb-b" />
        <circle cx="132" cy="25" r="3" fill="#7dd3fc" className="xmas-bulb-c" />
        <circle cx="170" cy="19" r="3" fill="#34d399" className="xmas-bulb-a" />
        <path d="M356 22 Q358 30 366 32 Q358 34 356 42 Q354 34 346 32 Q354 30 356 22 Z" fill="#f5b82e" className="xmas-twinkle" />
        <circle cx="318" cy="36" r="2.3" fill="#bae6fd" opacity=".85" />
        <circle cx="62" cy="54" r="2.1" fill="#e0f2fe" opacity=".85" />
        <circle cx="372" cy="96" r="2.4" fill="#bae6fd" opacity=".8" />
        <g transform="translate(342 174) scale(0.75)">
          <path d="M22 6 L34 28 H28 L39 48 H31 L43 70 H1 L13 48 H5 L16 28 H10 Z" fill="#0e6b46" stroke="currentColor" strokeWidth="2" />
          <path d="M22 6 L29 19 H15 Z" fill="#ffffff" opacity=".4" />
          <rect x="18" y="70" width="8" height="9" rx="1.5" fill="#8b5a2b" />
          <path d="M22 -2 L24 3 L29 4 L25 7 L26 12 L22 9.5 L18 12 L19 7 L15 4 L20 3 Z" fill="#ffd86b" className="xmas-twinkle" />
          <circle cx="18" cy="34" r="2.5" fill="#ff5464" className="xmas-bulb-a" />
          <circle cx="27" cy="46" r="2.5" fill="#ffd86b" className="xmas-bulb-b" />
          <circle cx="15" cy="58" r="2.5" fill="#7dd3fc" className="xmas-bulb-c" />
        </g>
      </g>
    </svg>
  );
}

export function ServiceFeature({ illustration, name, description, theme, index }: {
  illustration: FeatureScene; name: string; description: string; theme: ServiceTheme; index: number;
}) {
  return <article className={`${styles.feature} ${styles[theme]}`} data-tone={index % 3}>
    <div className={styles.featureArt}>
      <FeatureIllustration scene={illustration} />
    </div>
    <div className={styles.featureCopy}><h3>{name}</h3><p>{description}</p></div>
  </article>;
}
