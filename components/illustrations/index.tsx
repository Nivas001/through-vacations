import { cn } from "@/lib/utils";

/*
 * One hand-drawn set for the site: ink outlines that draw themselves when scrolled into view
 * (.ln, see globals.css), flat brand fills that settle in after, and small details that pop.
 * Colours come from theme tokens, so every illustration follows the colour theme and dark mode.
 */

type Delay = { d?: number };
const v = (d = 0) => ({ "--d": `${d}ms` }) as React.CSSProperties;

/** An outline that draws in. Fill is optional and fades in once the line is down. */
function L({ d, fill = "none", delay = 0, className, ...rest }: React.SVGProps<SVGPathElement> & { delay?: number }) {
  return <path d={d} pathLength={1} fill={fill} className={cn("ln", className)} style={v(delay)} {...rest} />;
}
/** A detail that pops in after the outlines. */
function Pop({ children, d = 0, className }: { children: React.ReactNode; className?: string } & Delay) {
  return <g className={cn("pop", className)} style={v(d)}>{children}</g>;
}
const rect = (x: number, y: number, w: number, h: number, r = 0) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;

function Sparkle({ x, y, s = 1, d = 0, fill = "var(--sun)" }: { x: number; y: number; s?: number; fill?: string } & Delay) {
  return (
    <Pop d={d} className="drift">
      <path d={`M${x} ${y - 12 * s}Q${x + 2 * s} ${y - 2 * s} ${x + 12 * s} ${y}Q${x + 2 * s} ${y + 2 * s} ${x} ${y + 12 * s}Q${x - 2 * s} ${y + 2 * s} ${x - 12 * s} ${y}Q${x - 2 * s} ${y - 2 * s} ${x} ${y - 12 * s}Z`} fill={fill} stroke="none" />
    </Pop>
  );
}
function Blob({ d = "M60 190C40 110 120 40 210 50s160 40 150 130-90 120-180 110S80 270 60 190Z" }: { d?: string }) {
  return <Pop d={-900}><path d={d} fill="var(--secondary)" stroke="none" /></Pop>;
}

/** Subtle Christmas overlay (stars, snow dots, fairy lights & mini pine tree) shown only in Christmas theme via CSS. */
function XmasIllustrationAccents() {
  return (
    <g className="xmas-ill-overlay" stroke="none" aria-hidden="true">
      {/* Delicate fairy-light garland along upper-left corner */}
      <path
        d="M16 24 Q94 46 174 20"
        fill="none"
        stroke="var(--brand)"
        strokeWidth={1.6}
        strokeOpacity={0.45}
      />
      <circle cx={42} cy={31} r={3.4} fill="#ff5464" className="xmas-bulb-a" />
      <circle cx={78} cy={35} r={3.4} fill="#ffd86b" className="xmas-bulb-b" />
      <circle cx={116} cy={33} r={3.4} fill="#7dd3fc" className="xmas-bulb-c" />
      <circle cx={152} cy={25} r={3.4} fill="#34d399" className="xmas-bulb-a" />

      {/* Twinkling winter stars */}
      <path
        d="M356 26 Q358 34 366 36 Q358 38 356 46 Q354 38 346 36 Q354 34 356 26 Z"
        fill="var(--sun)"
        className="xmas-twinkle"
      />
      <path
        d="M44 256 Q45.5 262 51.5 263.5 Q45.5 265 44 271 Q42.5 265 36.5 263.5 Q42.5 262 44 256 Z"
        fill="#7dd3fc"
        className="xmas-twinkle-slow"
      />

      {/* Soft snow flurries */}
      <circle cx={96} cy={58} r={2.6} fill="#bae6fd" opacity={0.85} />
      <circle cx={312} cy={46} r={2.2} fill="#e0f2fe" opacity={0.9} />
      <circle cx={374} cy={128} r={2.8} fill="#bae6fd" opacity={0.8} />
      <circle cx={32} cy={168} r={2.4} fill="#e0f2fe" opacity={0.8} />
      <circle cx={240} cy={30} r={2} fill="#bae6fd" opacity={0.75} />

      {/* Mini hand-drawn Christmas pine tree tucked in lower-right corner */}
      <g transform="translate(332 230)">
        <path
          d="M22 6 L34 28 H28 L39 48 H31 L43 70 H1 L13 48 H5 L16 28 H10 Z"
          fill="var(--brand)"
          stroke="currentColor"
          strokeWidth={2.2}
        />
        <path d="M22 6 L29 19 H15 Z" fill="#ffffff" opacity={0.42} />
        <rect x={18} y={70} width={8} height={9} rx={1.5} fill="#8b5a2b" stroke="currentColor" strokeWidth={1.8} />
        {/* Topper star */}
        <path
          d="M22 -2 L24 3 L29 4 L25 7 L26 12 L22 9.5 L18 12 L19 7 L15 4 L20 3 Z"
          fill="var(--sun)"
          className="xmas-twinkle"
        />
        {/* Tiny glowing ornaments */}
        <circle cx={18} cy={34} r={2.6} fill="#ff5464" className="xmas-bulb-a" />
        <circle cx={27} cy={44} r={2.6} fill="#ffd86b" className="xmas-bulb-b" />
        <circle cx={14} cy={56} r={2.6} fill="#7dd3fc" className="xmas-bulb-c" />
        <circle cx={29} cy={60} r={2.4} fill="#ff5464" className="xmas-bulb-a" />
      </g>
    </g>
  );
}

function Frame({ label, className, children, viewBox = "0 0 400 320" }: { label: string; className?: string; children: React.ReactNode; viewBox?: string }) {
  return (
    <svg viewBox={viewBox} role="img" aria-label={label} className={cn("ill block h-auto w-full text-foreground", className)} stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      {children}
      <XmasIllustrationAccents />
    </svg>
  );
}

/* ------------------------------------------------------------------ */

/** Contact: a sealed envelope, a postcard tucked behind, a paper plane on its way. */
export function ArtMail({ className }: { className?: string }) {
  return (
    <Frame label="An envelope and a postcard, with a paper plane flying off" className={className}>
      <Blob />
      <g transform="rotate(-9 245 120)">
        <L d={rect(170, 62, 160, 108, 8)} fill="var(--card)" />
        <L d="M258 80V152" delay={200} />
        <L d="M272 98H312M272 116H316M272 134H300" delay={300} />
        <Pop d={100}><path d={rect(186, 78, 40, 46, 3)} fill="var(--sun)" strokeWidth={2.5} /><path d="M193 112l9-12 7 8 5-5 6 9" fill="none" strokeWidth={2} /></Pop>
      </g>
      <L d={rect(80, 138, 210, 136, 10)} fill="var(--card)" delay={150} />
      <L d="M84 146L185 214L286 146" delay={350} />
      <L d="M84 270L160 206M286 270L210 206" delay={450} />
      <Pop d={200}><path d="M185 222c-8-10-22-4-16 7 3 6 16 13 16 13s13-7 16-13c6-11-8-17-16-7Z" fill="var(--brand)" stroke="none" /></Pop>
      <path d="M118 118C170 60 250 40 312 60" fill="none" stroke="var(--brand)" strokeWidth={3} className="dash" />
      <Pop d={300} className="drift-2"><path d="M300 66L364 36L338 98L326 76Z" fill="var(--brand-soft)" /><path d="M326 76L364 36" fill="none" strokeWidth={2.5} /></Pop>
      <Sparkle x={70} y={92} d={400} /><Sparkle x={340} y={160} s={0.7} d={500} fill="var(--brand)" />
    </Frame>
  );
}

/** FAQ: a compass and two speech bubbles. */
export function ArtQuestions({ className }: { className?: string }) {
  return (
    <Frame label="A compass beside speech bubbles with a question mark" className={className}>
      <Blob d="M50 200C30 120 110 50 200 60s170 30 160 120-80 120-170 110S70 280 50 200Z" />
      <L d={circle(150, 196, 74)} fill="var(--card)" />
      <L d={circle(150, 196, 58)} delay={250} />
      <L d="M150 128V140M150 252V264M82 196H94M206 196H218" delay={400} />
      <Pop d={100} className="wobble"><path d="M150 150L163 196L150 242L137 196Z" fill="var(--brand)" strokeWidth={2.5} /><path d="M150 150L163 196H137Z" fill="var(--sun)" strokeWidth={2.5} /><circle cx={150} cy={196} r={5} fill="var(--card)" /></Pop>
      <L d="M238 46H346Q366 46 366 66V112Q366 132 346 132H290L262 156L268 132H238Q218 132 218 112V66Q218 46 238 46Z" fill="var(--brand)" delay={200} />
      <Pop d={250}><text x={292} y={112} textAnchor="middle" fontSize={64} fontWeight={800} fill="var(--primary-foreground)" stroke="none" style={{ fontFamily: "var(--font-bricolage)" }}>?</text></Pop>
      <L d="M268 170H340Q356 170 356 186V206Q356 222 340 222H330L336 240L314 222H268Q252 222 252 206V186Q252 170 268 170Z" fill="var(--sun)" delay={400} />
      <Pop d={450}><circle cx={284} cy={196} r={4.5} fill="currentColor" stroke="none" /><circle cx={304} cy={196} r={4.5} fill="currentColor" stroke="none" /><circle cx={324} cy={196} r={4.5} fill="currentColor" stroke="none" /></Pop>
      <Sparkle x={72} y={96} d={300} /><Sparkle x={236} y={270} s={0.7} d={500} fill="var(--brand)" />
    </Frame>
  );
}

/** Journal: a spiral notebook with a sketch, a camera and a printed photo. */
export function ArtJournal({ className }: { className?: string }) {
  return (
    <Frame label="A travel notebook, a camera and a printed photo" className={className}>
      <Blob />
      <g transform="rotate(-7 150 200)">
        <L d={rect(70, 104, 156, 184, 10)} fill="var(--card)" />
        {[0, 1, 2, 3, 4, 5].map((i) => <L key={i} d={circle(92 + i * 23, 104, 7)} fill="var(--card)" delay={300 + i * 40} />)}
        <L d="M92 150l30-30 22 20 16-14 30 24" delay={500} />
        <L d="M92 196H200M92 220H186M92 244H170" delay={600} />
        <Pop d={200}><circle cx={180} cy={132} r={10} fill="var(--sun)" stroke="none" /></Pop>
      </g>
      <g transform="rotate(8 300 90)">
        <L d={rect(250, 30, 104, 116, 6)} fill="var(--card)" delay={150} />
        <Pop d={150}><path d={rect(262, 42, 80, 72, 2)} fill="var(--brand-soft)" stroke="none" /><path d="M262 104l24-26 18 16 14-10 24 20V114H262Z" fill="var(--brand)" stroke="none" /><circle cx={322} cy={60} r={8} fill="var(--sun)" stroke="none" /></Pop>
      </g>
      <L d="M218 170H246L256 154H296L306 170H352Q366 170 366 184V262Q366 276 352 276H218Q204 276 204 262V184Q204 170 218 170Z" fill="var(--brand)" delay={250} />
      <L d={circle(285, 222, 36)} fill="var(--card)" delay={450} />
      <Pop d={300}><circle cx={285} cy={222} r={22} fill="var(--brand-soft)" /><circle cx={277} cy={214} r={6} fill="var(--card)" stroke="none" /><path d={rect(330, 182, 22, 12, 3)} fill="var(--sun)" strokeWidth={2} /></Pop>
      <Sparkle x={58} y={70} s={0.8} d={400} />
    </Frame>
  );
}

/** Plan: a folded map, a dotted route and a pin. */
export function ArtMap({ className }: { className?: string }) {
  return (
    <Frame label="A folded paper map with a dotted route ending at a pin" className={className}>
      <Blob d="M40 180C30 100 120 40 220 50s150 50 140 140-90 110-190 100S50 260 40 180Z" />
      <L d="M60 98L150 76L240 98L330 76V246L240 268L150 246L60 268Z" fill="var(--card)" />
      <Pop d={-200}><path d="M150 76L240 98V268L150 246Z" fill="var(--secondary)" stroke="none" /></Pop>
      <L d="M150 76V246M240 98V268" delay={300} />
      <Pop d={0}><path d="M78 230c20-6 22-30 44-32" fill="none" stroke="var(--brand-soft)" strokeWidth={10} /><path d="M282 112c14 4 30 0 36-10" fill="none" stroke="var(--brand-soft)" strokeWidth={10} /></Pop>
      <path d="M84 220C120 150 170 230 210 170S268 120 282 136" fill="none" stroke="var(--brand)" strokeWidth={4} className="dash" />
      <Pop d={100}><circle cx={84} cy={220} r={8} fill="var(--sun)" /></Pop>
      <Pop d={250} className="drift"><path d="M282 140C266 116 262 104 262 94a20 20 0 0 1 40 0c0 10-4 22-20 46Z" fill="var(--brand)" /><circle cx={282} cy={94} r={7} fill="var(--card)" /></Pop>
      <g transform="rotate(-38 320 250)">
        <L d="M262 238H350L366 250L350 262H262Z" fill="var(--sun)" delay={500} />
        <L d="M262 238V262M350 238V262" delay={650} />
      </g>
      <Sparkle x={66} y={60} d={350} fill="var(--brand)" s={0.7} /><Sparkle x={356} y={52} d={450} />
    </Frame>
  );
}

/** Travel information: a passport, a boarding pass and an entry stamp. */
export function ArtPassport({ className }: { className?: string }) {
  return (
    <Frame label="A passport with a boarding pass and an entry stamp" className={className}>
      <Blob />
      <g transform="rotate(-6 160 170)">
        <L d={rect(80, 58, 148, 200, 12)} fill="var(--brand)" />
        <L d={circle(154, 140, 34)} stroke="var(--primary-foreground)" delay={300} />
        <L d="M120 140H188M154 106C138 124 138 156 154 174M154 106C170 124 170 156 154 174" stroke="var(--primary-foreground)" strokeWidth={2.5} delay={450} />
        <Pop d={200}><text x={154} y={214} textAnchor="middle" fontSize={15} fontWeight={800} letterSpacing={3} fill="var(--primary-foreground)" stroke="none">PASSPORT</text></Pop>
      </g>
      <g transform="rotate(7 280 210)">
        <L d="M186 160H362Q372 160 372 170V252Q372 262 362 262H186Q176 262 176 252V170Q176 160 186 160Z" fill="var(--card)" delay={200} />
        <Pop d={150}><path d="M318 164V258" strokeDasharray="5 7" fill="none" /></Pop>
        <Pop d={250}><path d="M196 186l24 4 14-14 6 2-8 16 18 3 6-6 5 1-4 10 4 10-5 1-6-6-18 3 8 16-6 2-14-14-24 4Z" fill="var(--brand)" stroke="none" transform="translate(4 0) scale(0.9)" /></Pop>
        <L d="M262 192H304M262 210H296" delay={500} />
        <Pop d={300}>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <path key={i} d={`M${200 + i * 7 + (i % 3)} 228V248`} strokeWidth={i % 2 ? 2 : 4} />)}</Pop>
        <Pop d={350}><path d={rect(328, 176, 34, 70, 4)} fill="var(--sun)" stroke="none" /></Pop>
      </g>
      <Pop d={500} className="wobble"><circle cx={112} cy={268} r={30} fill="none" stroke="var(--brand)" strokeDasharray="4 5" /><text x={112} y={273} textAnchor="middle" fontSize={13} fontWeight={800} fill="var(--brand)" stroke="none">OK</text></Pop>
      <Sparkle x={330} y={70} d={450} />
    </Frame>
  );
}

/** Offers: a luggage tag on a string and a calendar page with a date circled. */
export function ArtTag({ className }: { className?: string }) {
  return (
    <Frame label="A luggage tag with a percent sign beside a calendar page" className={className}>
      <Blob d="M50 190C40 110 120 46 210 54s160 40 150 126-80 116-170 108S60 270 50 190Z" />
      <L d={rect(70, 84, 160, 176, 14)} fill="var(--card)" />
      <Pop d={-100}><path d="M84 84H216Q230 84 230 98V122H70V98Q70 84 84 84Z" fill="var(--brand)" stroke="none" /></Pop>
      <L d="M110 70V96M190 70V96" delay={300} />
      <Pop d={200}>{[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => <circle key={`${r}${c}`} cx={98 + c * 34} cy={150 + r * 28} r={4.5} fill="var(--muted-foreground)" stroke="none" opacity={0.5} />))}</Pop>
      <L d={circle(166, 206, 17)} stroke="var(--brand)" strokeWidth={4} delay={600} />
      <g className="drift" style={{ transformOrigin: "300px 70px" }}>
        <L d="M300 40C290 70 300 90 296 120" delay={250} />
        <L d="M262 120H330L356 150V262Q356 274 344 274H262Q250 274 250 262V132Q250 120 262 120Z" fill="var(--sun)" delay={350} />
        <L d={circle(296, 140, 8)} fill="var(--card)" delay={500} />
        <Pop d={400}><text x={303} y={232} textAnchor="middle" fontSize={64} fontWeight={800} fill="currentColor" stroke="none" style={{ fontFamily: "var(--font-bricolage)" }}>%</text></Pop>
      </g>
      <Sparkle x={58} y={64} d={500} fill="var(--brand)" s={0.7} /><Sparkle x={372} y={110} d={550} />
    </Frame>
  );
}

/** How it works: a signpost pointing three ways. */
export function ArtSignpost({ className }: { className?: string }) {
  return (
    <Frame label="A signpost with boards reading Plan, Stay and Go" className={className}>
      <Blob />
      <L d="M60 282Q200 262 350 282" delay={0} />
      <L d="M196 282V70Q196 60 204 60Q212 60 212 70V282" fill="var(--card)" delay={100} />
      {[
        { y: 82, x: 216, w: 128, dir: 1, fill: "var(--brand)", t: "PLAN", tc: "var(--primary-foreground)" },
        { y: 138, x: 76, w: 116, dir: -1, fill: "var(--sun)", t: "STAY", tc: "currentColor" },
        { y: 194, x: 216, w: 110, dir: 1, fill: "var(--card)", t: "GO", tc: "currentColor" },
      ].map((b, i) => (
        <g key={b.t}>
          <L d={b.dir > 0 ? `M${b.x} ${b.y}H${b.x + b.w}L${b.x + b.w + 18} ${b.y + 20}L${b.x + b.w} ${b.y + 40}H${b.x}Z` : `M${b.x + b.w} ${b.y}H${b.x}L${b.x - 18} ${b.y + 20}L${b.x} ${b.y + 40}H${b.x + b.w}Z`} fill={b.fill} delay={250 + i * 150} />
          <Pop d={300 + i * 150}><text x={b.x + b.w / 2} y={b.y + 28} textAnchor="middle" fontSize={20} fontWeight={800} letterSpacing={2} fill={b.tc} stroke="none" style={{ fontFamily: "var(--font-bricolage)" }}>{b.t}</text></Pop>
        </g>
      ))}
      <Pop d={500}><path d="M110 282c0-14 6-22 6-22s6 8 6 22M290 282c0-18 8-28 8-28s8 10 8 28M300 282c2-10 8-14 8-14" fill="none" stroke="var(--brand)" /></Pop>
      <Sparkle x={70} y={80} d={500} /><Sparkle x={356} y={250} d={600} s={0.7} fill="var(--brand)" />
    </Frame>
  );
}

/** My trip: a suitcase with travel stickers and a name tag. */
export function ArtSuitcase({ className }: { className?: string }) {
  return (
    <Frame label="A suitcase with travel stickers and a name tag" className={className}>
      <Blob />
      <L d="M164 108V84Q164 72 176 72H224Q236 72 236 84V108" delay={300} />
      <L d={rect(104, 106, 192, 162, 20)} fill="var(--brand)" />
      <L d="M150 106V268M250 106V268" stroke="var(--brand-ink)" strokeWidth={6} delay={400} />
      <L d={circle(132, 284, 10)} fill="var(--card)" delay={500} /><L d={circle(268, 284, 10)} fill="var(--card)" delay={550} />
      <Pop d={100}><circle cx={202} cy={150} r={22} fill="var(--sun)" stroke="none" /><text x={202} y={157} textAnchor="middle" fontSize={17} fontWeight={800} fill="#070b24" stroke="none">TV</text></Pop>
      <Pop d={200}><path d="M194 214l10 18 20 3-14 14 3 20-19-9-18 9 3-20-14-14 20-3Z" fill="var(--card)" stroke="none" transform="rotate(12 204 240)" /></Pop>
      <Pop d={250}><path d={rect(112, 196, 30, 44, 4)} fill="var(--card)" stroke="none" transform="rotate(-10 127 218)" /></Pop>
      <g className="drift">
        <L d="M296 140C320 150 326 170 324 186" delay={450} />
        <L d="M306 186H344L350 196V252Q350 260 342 260H308Q300 260 300 252V196Z" fill="var(--card)" delay={550} />
        <L d="M310 222H338M310 238H330" strokeWidth={2.5} delay={700} />
      </g>
      <Sparkle x={80} y={86} d={500} /><Sparkle x={336} y={92} d={600} s={0.7} fill="var(--brand)" />
    </Frame>
  );
}

/** Destinations: a globe with a plane on a dotted orbit. */
export function ArtGlobe({ className }: { className?: string }) {
  return (
    <Frame label="A globe with a plane circling it on a dotted path" className={className}>
      <Blob d="M50 170C40 90 130 36 220 46s150 50 140 130-90 120-180 112S60 250 50 170Z" />
      <L d={circle(200, 168, 98)} fill="var(--brand-soft)" />
      <Pop d={0}><path d="M140 110c18-8 40 0 46 16s-10 30-6 46-18 26-34 20-22-32-20-50 0-26 14-32ZM232 92c22 2 44 18 50 40s-6 30-24 28-22-20-34-30-14-36 8-38ZM236 206c16-6 34 2 36 16s-14 30-30 30-22-12-20-24 4-18 14-22Z" fill="var(--brand)" stroke="none" opacity={0.85} /></Pop>
      <L d="M102 168H298M200 70C160 110 160 226 200 266M200 70C240 110 240 226 200 266" strokeWidth={2} opacity={0.5} delay={400} />
      <ellipse cx={200} cy={168} rx={168} ry={52} transform="rotate(-16 200 168)" fill="none" stroke="var(--brand)" strokeWidth={3} className="dash" />
      <g className="spin" style={{ transformOrigin: "200px 168px" }}>
        <Pop d={300}><path d="M352 118l-26 6-8-10-6 2 4 12-14 4-4-4-4 1 2 7-2 7 4 1 4-4 14 4-4 12 6 2 8-10 26 6Z" fill="var(--sun)" transform="rotate(-70 340 128)" strokeWidth={2.5} /></Pop>
      </g>
      <Sparkle x={66} y={70} d={400} /><Sparkle x={350} y={268} d={500} s={0.7} />
    </Frame>
  );
}

/** Footer: the Coromandel coast at the top of every page's footer. Drawn in white on the brand band. */
export function ArtCoast({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 150" aria-hidden data-sr className={cn("ill block h-auto w-full text-white", className)} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" preserveAspectRatio="xMidYMax meet">
      <L d="M0 138C120 132 220 140 340 136S560 128 700 136 940 142 1060 134 1160 136 1200 136" />
      <L d="M40 146C160 142 260 148 380 144S600 140 740 146" strokeWidth={1.5} opacity={0.5} delay={200} />
      {/* lighthouse */}
      <L d="M150 136L158 52H178L186 136Z" delay={100} />
      <L d="M152 104H184M155 78H181" delay={300} />
      <L d="M154 52H182L176 36H160Z" delay={400} />
      <Pop d={100}><path d="M168 44L240 26V62Z" fill="var(--sun)" stroke="none" opacity={0.55} /><circle cx={168} cy={44} r={4} fill="var(--sun)" stroke="none" /></Pop>
      {/* palms */}
      {[{ x: 70, s: 1 }, { x: 1080, s: 1.1 }, { x: 1130, s: 0.8 }].map((p, i) => (
        <g key={p.x} transform={`translate(${p.x} 136) scale(${p.s})`}>
          <L d="M0 0C4 -30 10 -54 22 -76" delay={200 + i * 100} />
          <L d="M22 -76C6 -84 -10 -80 -20 -68M22 -76C34 -88 50 -88 62 -78M22 -76C18 -94 26 -106 40 -110M22 -76C10 -92 -6 -94 -16 -88" delay={400 + i * 100} />
        </g>
      ))}
      {/* sailboat */}
      <g className="drift">
        <L d="M640 128H700L690 138H650Z" delay={300} />
        <L d="M668 128V80L696 124H668" delay={450} />
        <Pop d={200}><path d="M668 84L692 122H668Z" fill="var(--sun)" stroke="none" opacity={0.8} /></Pop>
      </g>
      {/* sun and gulls */}
      <Pop d={0}><path d="M900 136a46 46 0 0 1 92 0" fill="var(--sun)" stroke="none" opacity={0.9} /></Pop>
      <L d="M820 60q8 -8 16 0q8 -8 16 0M860 40q6 -6 12 0q6 -6 12 0" delay={500} />
      {/* plane with a dotted trail */}
      <path d="M260 92C340 40 440 30 520 46" strokeDasharray="2 10" opacity={0.7} />
      <Pop d={350} className="drift-2"><path d="M540 46l-26-6-8 8-6-2 4-8-14-4-4 3-4-1 2-5-2-5 4-1 4 3 14-4-4-8 6-2 8 8 26-6Z" fill="currentColor" stroke="none" transform="rotate(184 520 46)" /></Pop>
    </svg>
  );
}

/** Contact: a calm Puducherry travel concierge postcard with compass stamp and paper plane. */
export function ArtConciergeDesk({ className }: { className?: string }) {
  return (
    <Frame label="A travel postcard from Puducherry with a compass stamp and paper plane" className={className}>
      <Blob d="M44 198C36 122 108 58 214 54s152 46 146 130-74 114-168 112S52 272 44 198Z" />
      {/* Back boarding pass */}
      <g transform="rotate(-6 196 172)">
        <L d="M74 96H306Q318 96 318 108V230Q318 242 306 242H74Q62 242 62 230V108Q62 96 74 96Z" fill="var(--brand-soft)" delay={60} />
      </g>
      {/* Front postcard */}
      <L d="M84 112H324Q336 112 336 124V246Q336 258 324 258H84Q72 258 72 246V124Q72 112 84 112Z" fill="var(--card)" delay={140} />
      {/* Vertical divider */}
      <L d="M214 132V238" strokeWidth={2} opacity={0.35} delay={260} />
      {/* Left: warm message lines */}
      <L d="M98 150H186M98 172H172M98 194H188M98 216H150" strokeWidth={2.5} delay={340} />
      {/* Right: Puducherry postage stamp */}
      <L d="M266 132H312V178H266Z" fill="var(--sun)" delay={420} />
      <L d="M278 164Q289 144 300 164" strokeWidth={2.2} delay={520} />
      <Pop d={380}><circle cx={289} cy={146} r={5} fill="var(--brand)" stroke="none" /></Pop>
      {/* Postmark waves */}
      <L d="M234 148q8 -5 16 0t16 0M234 160q8 -5 16 0t16 0" strokeWidth={1.8} opacity={0.55} delay={580} />
      {/* Address lines */}
      <L d="M236 204H310M236 222H296" strokeWidth={2.2} opacity={0.7} delay={620} />
      {/* Paper plane taking off */}
      <path d="M54 96C116 56 206 46 292 78" stroke="var(--brand)" strokeWidth={2.5} className="dash" />
      <g className="drift">
        <Pop d={250}>
          <path d="M294 68L348 84L312 104L306 88L294 68Z" fill="var(--brand)" stroke="currentColor" strokeWidth={2.5} />
        </Pop>
      </g>
      <Sparkle x={56} y={248} d={450} />
      <Sparkle x={348} y={136} d={550} s={0.75} fill="var(--brand)" />
    </Frame>
  );
}
