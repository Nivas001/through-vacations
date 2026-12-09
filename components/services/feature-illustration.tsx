export type FeatureScene =
  | "hotel" | "transfer" | "guide" | "dining" | "desk"
  | "verification" | "application" | "appointment" | "renewal"
  | "domestic" | "international" | "family-fares" | "multi-city" | "baggage"
  | "offsite" | "students" | "reunion" | "custom";

const paper = "#fffdf6";
const gold = "#efc66f";
const mint = "#97c6b4";
const blue = "#a9cddd";
const lilac = "#c3b1d5";

function Person({ x, y, color = mint, scale = 1 }: { x: number; y: number; color?: string; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M-17 52V26q17-17 34 0v26" fill={color} />
    <circle cy="8" r="12" fill="#efc4a5" />
    <path d="M-11 3q2-19 22 0" fill="currentColor" />
    <path d="m-9 52-3 21m21-21 3 21M-17 31l-12 20m46-20 12 20" />
  </g>;
}
function Pin({ x, y, color = gold }: { x: number; y: number; color?: string }) {
  return <g transform={`translate(${x} ${y})`}><path d="M0 20s-16-17-16-28a16 16 0 0 1 32 0C16 3 0 20 0 20Z" fill={color} /><circle cy="-8" r="5" fill={paper} /></g>;
}
function Booklet({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${rotate})`}><rect width="66" height="96" rx="6" fill={lilac} /><rect x="6" y="6" width="54" height="84" rx="3" /><circle cx="33" cy="40" r="18" /><ellipse cx="33" cy="40" rx="8" ry="18" /><path d="M15 40h36M20 69h26m-20 9h14" /></g>;
}
function Plane({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${rotate})`}><path d="m-48 0 35-7 15-28h10L9-9l31-3q20 0 20 8t-20 9L9 8-5 36h-10l4-26-30 1-13-10Z" fill={paper} /><path d="m23-4 5-1m-17 2 5-1" strokeWidth="3" /></g>;
}
function Scene({ scene }: { scene: FeatureScene }) {
  switch (scene) {
    case "hotel": return <>
      <path d="M78 148V66l70-29 69 29v82" fill={paper} /><path d="M65 66h165M130 148v-39h35v39" fill={mint} />
      {[92,130,169].map(x=><g key={x}><rect x={x} y="75" width="18" height="21" rx="2" fill={blue} /></g>)}
      <path d="M231 149V94m-18 17q18-30 36 0m-34-7q-3-27 19-20" fill={mint} /><path d="m133 53 4 7 8 1-6 5 1 8-7-4-7 4 1-8-6-5 8-1Z" fill={gold} />
      <rect x="48" y="119" width="46" height="30" rx="4" fill={gold} /><path d="M56 119v-8h29v8m-37 20h46" />
    </>;
    case "transfer": return <>
      <path d="M36 147h249M56 158h25m20 0h25m20 0h25m20 0h25" opacity=".4" />
      <path d="M59 123V80q0-10 11-10h132l38 39v28H59Z" fill={paper} /><path d="M73 81h90v33H73Zm103 0h22l28 33h-50Z" fill={blue} />
      <circle cx="93" cy="137" r="16" fill={mint} /><circle cx="209" cy="137" r="16" fill={mint} /><circle cx="93" cy="137" r="6" fill={paper} /><circle cx="209" cy="137" r="6" fill={paper} />
      <Pin x={260} y={61} /><path d="M249 84h-22" strokeDasharray="3 5" />
    </>;
    case "guide": return <>
      <g transform="rotate(-9 148 105)"><path d="m59 64 66-15 62 19 62-16v87l-62 16-62-19-66 15Z" fill={paper} /><path d="M125 49v87m62-68v87" /><path d="m76 122 23-27 38 13 21-24 44 18 27-23" strokeDasharray="4 6" /><path d="m78 82 13-9 14 7m55 51 11-12 13 12" stroke={mint} /></g>
      <Pin x={204} y={62} color={mint} /><circle cx="259" cy="138" r="25" fill={gold} /><path d="m249 147 6-20 14-7-6 20Z" fill={paper} />
    </>;
    case "dining": return <>
      <ellipse cx="159" cy="101" rx="76" ry="51" fill={paper} /><ellipse cx="159" cy="101" rx="59" ry="37" />
      <path d="M132 112q28-48 55 0Z" fill={gold} /><path d="M143 110h32m-26-8h21" /><circle cx="190" cy="88" r="11" fill={mint} /><circle cx="124" cy="91" r="9" fill="#dc9e87" />
      <path d="M62 65v39m-9-39v20q9 16 18 0V65m-9 39v44m193-83q-20 21-8 44h8V65Zm0 44v39" strokeWidth="3" /><path d="M128 39q-8-12 0-21m29 21q-8-12 0-21" opacity=".4" />
    </>;
    case "desk": return <>
      <path d="M48 137h230m-215 0v21m199-21v21" /><rect x="63" y="67" width="114" height="69" rx="5" fill={paper} /><path d="m73 125 8-47h87l-8 47Z" fill={blue} /><path d="M110 136h76" />
      <Person x={227} y={59} color={mint} /><path d="M211 65q-1-31 30-20m-32 10-5 15h9m28-15 5 15h-9m7 0v12h-15" strokeWidth="3" /><rect x="178" y="127" width="57" height="10" rx="3" fill={gold} />
      <path d="M72 34h57q8 0 8 8v12h-38l-13 10V54H72Z" fill={gold} /><path d="M83 44h36" />
    </>;
    case "verification": return <>
      <g transform="rotate(-7 143 91)"><rect x="80" y="37" width="125" height="110" rx="7" fill={paper} /><rect x="92" y="52" width="39" height="45" rx="4" fill={lilac} /><circle cx="111" cy="66" r="7" /><path d="M99 88q12-22 24 0m22-31h43m-43 14h30m-83 43h88m-88 16h64" /></g>
      <circle cx="220" cy="108" r="31" fill={blue} fillOpacity=".65" /><circle cx="220" cy="108" r="23" fill={paper} /><path d="m208 108 9 9 16-19m11 17 24 26" strokeWidth="4" />
    </>;
    case "application": return <>
      <rect x="90" y="36" width="119" height="120" rx="7" fill={paper} /><rect x="122" y="28" width="54" height="16" rx="5" fill={lilac} />
      {[65,92,119].map(y=><g key={y}><rect x="104" y={y} width="14" height="14" rx="2" fill={mint} /><path d={`m107 ${y+6} 3 4 5-7m14 1h56m-56 9h39`} /></g>)}
      <g transform="rotate(32 233 102)"><path d="M225 51h16v91l-8 16-8-16Z" fill={gold} /><path d="M225 65h16m-16 77h16" /></g>
    </>;
    case "appointment": return <>
      <rect x="69" y="47" width="155" height="106" rx="8" fill={paper} /><path d="M69 76h155" /><path d="M101 36v22m89-22v22" strokeWidth="5" />
      {[92,121,150,179].map(x=><g key={x}>{[91,116].map(y=><rect key={y} x={x} y={y} width="15" height="13" rx="3" fill={lilac} stroke="none" />)}</g>)}
      <circle cx="229" cy="130" r="33" fill={gold} /><path d="M229 110v21l14 9" strokeWidth="3" />
    </>;
    case "renewal": return <>
      <Booklet x={99} y={47} rotate={-12} /><Booklet x={177} y={42} rotate={10} />
      <path d="M82 70q-13-35 31-41m-4-8 12 8-12 7M247 120q13 34-31 41m4 8-12-8 12-7" strokeWidth="3" /><circle cx="168" cy="137" r="21" fill={gold} /><path d="m158 137 7 7 13-16" strokeWidth="3" />
    </>;
    case "domestic": return <>
      <path d="m110 33 35 11 12 19 29 7 7-14 24 9-16 30-21 11-13 45-15 10-16-34-18-20-6-26-20-13Z" fill={mint} stroke="none" />
      <path d="M120 114q35-65 86-33" strokeDasharray="4 5" /><circle cx="120" cy="114" r="5" fill={gold} /><circle cx="206" cy="81" r="5" fill={gold} /><Plane x={166} y={74} rotate={-24} />
      <path d="M57 137h39m135-94h30" opacity=".4" />
    </>;
    case "international": return <>
      <circle cx="154" cy="99" r="60" fill={blue} /><ellipse cx="154" cy="99" rx="27" ry="60" /><path d="M94 99h120m-109-33h98m-98 66h98" />
      <ellipse cx="154" cy="99" rx="94" ry="24" transform="rotate(-27 154 99)" strokeDasharray="4 6" /><Plane x={230} y={60} rotate={-30} />
    </>;
    case "family-fares": return <>
      <g transform="rotate(-9 158 78)"><rect x="72" y="40" width="182" height="72" rx="8" fill={paper} /><path d="M205 40v72" strokeDasharray="3 5" /><Plane x={111} y={72} /><path d="M170 60h21m-21 14h17m-17 14h26m26-29v32m7-32v32m7-32v32" /></g>
      <Person x={109} y={111} scale={.65} color={blue} /><Person x={156} y={125} scale={.45} color={gold} /><Person x={201} y={111} scale={.65} color={mint} />
    </>;
    case "multi-city": return <>
      <path d="M72 127q40-106 93-35t90-41" strokeDasharray="5 6" strokeWidth="3" />
      <Pin x={72} y={113} color={mint} /><Pin x={168} y={93} /><Pin x={255} y={47} color={blue} />
      <path d="M58 149h28m68-14h28m57-52h28" opacity=".4" /><Plane x={216} y={111} rotate={-31} />
    </>;
    case "baggage": return <>
      <rect x="103" y="62" width="83" height="88" rx="12" fill={blue} /><path d="M126 62V38h38v24m-43 18v51m24-51v51m24-51v51" /><circle cx="119" cy="155" r="5" fill="currentColor" /><circle cx="171" cy="155" r="5" fill="currentColor" />
      <rect x="189" y="96" width="63" height="54" rx="8" fill={gold} /><path d="M204 96V85h31v11m-32 18h35" /><path d="m93 78-14 26 15 9 14-26Z" fill={paper} /><circle cx="234" cy="60" r="22" fill={paper} /><path d="m224 60 7 7 13-15" strokeWidth="3" />
    </>;
    case "offsite": return <>
      <path d="m62 96 40-44 40 44m-66-11v47h54V85" fill={paper} /><path d="M91 132v-27h23v27" fill={gold} />
      <rect x="193" y="37" width="66" height="53" rx="3" fill={paper} /><path d="M202 74h46m-38-6 10-12 11 7 13-17m-20 44-12 33m12-33 12 33" />
      <Person x={157} y={94} scale={.8} color={blue} /><Person x={215} y={113} scale={.6} color={mint} /><path d="M57 145h84" />
    </>;
    case "students": return <>
      <path d="m68 65 84-33 84 33-84 33Z" fill={blue} /><path d="M103 80v24q49 29 98 0V80m35-15v49" fill={paper} /><circle cx="236" cy="116" r="5" fill={gold} />
      <g transform="rotate(-9 141 135)"><rect x="79" y="124" width="137" height="17" rx="3" fill={gold} /><rect x="91" y="142" width="137" height="17" rx="3" fill={mint} /><path d="M96 130h107m-94 18h106" /></g>
    </>;
    case "reunion": return <>
      <path d="M62 54q92 26 192 0m-172 7 9 17 12-12m35 6 12 17 13-17m34-5 14 15 10-20" fill={gold} />
      <Person x={85} y={93} scale={.8} color={mint} /><Person x={132} y={115} scale={.5} color={gold} /><Person x={178} y={93} scale={.8} color={blue} /><Person x={227} y={103} scale={.7} color={lilac} />
      <path d="M55 157h203" opacity=".35" />
    </>;
    case "custom": return <>
      <g transform="rotate(-8 142 100)"><rect x="74" y="42" width="131" height="114" rx="8" fill={paper} /><path d="M89 58h45m-45 10h26" /><path d="m91 139 26-32 25 15 29-42 18 18" strokeDasharray="4 5" /><circle cx="171" cy="80" r="8" fill={gold} /><path d="m91 98 13-16 13 16" fill={mint} /></g>
      <circle cx="232" cy="116" r="29" fill={gold} /><path d="m218 131 8-25 20-6-8 25Z" fill={paper} /><path d="M251 47v22m-11-11h22" />
    </>;
  }
}

/** Each card selects a specific subject, rather than repeating its section artwork. */
export function FeatureIllustration({ scene }: { scene: FeatureScene }) {
  return <svg className="svc-cardScene" data-scene={scene} aria-hidden="true" viewBox="0 0 320 180" fill="none">
    <ellipse cx="160" cy="158" rx="114" ry="9" fill="currentColor" opacity=".07" />
    <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><Scene scene={scene} /></g>
    <g className="xmas-ill-overlay" aria-hidden="true">
      <path d="M276 16 Q277.5 22 283.5 23.5 Q277.5 25 276 31 Q274.5 25 268.5 23.5 Q274.5 22 276 16 Z" fill="#f5b82e" className="xmas-twinkle" />
      <circle cx="44" cy="24" r="2.2" fill="#bae6fd" opacity=".85" />
      <circle cx="294" cy="54" r="2" fill="#e0f2fe" opacity=".85" />
      <circle cx="32" cy="64" r="1.8" fill="#ffd86b" className="xmas-bulb-b" />
      <circle cx="282" cy="144" r="2.2" fill="#ff5464" className="xmas-bulb-a" />
      <circle cx="294" cy="148" r="2" fill="#34d399" className="xmas-bulb-c" />
    </g>
  </svg>;
}
