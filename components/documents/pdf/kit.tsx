import type { ReactNode } from "react";
import { Font, Image, Link, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { DocumentCompany } from "@/lib/documents/contents";
import { Icon, type IconName } from "./icons";

/* react-pdf's Image has no alt text option. */
/* eslint-disable jsx-a11y/alt-text */

export const NAVY = "#0B1739";
/** Lines and shapes only: gold words on white are too faint to read. */
export const GOLD = "#C9A24B";
export const INK = "#262B38";
export const MUTED = "#5B6275";
export const LINE = "#DDE1EA";
export const TINT = "#F5F6FA";
export const MARGIN = 40;

/** `base` is the site's own address in a browser, or the public folder when making files on a computer. */
export function registerFonts(base = "") {
  const src = (name: string) => `${base}/fonts/pdf/${name}.ttf`;
  Font.register({ family: "Inter", fonts: [{ src: src("inter-400") }, { src: src("inter-500"), fontWeight: 500 }, { src: src("inter-700"), fontWeight: 700 }] });
  Font.register({ family: "Bricolage", src: src("bricolage-700") });
  // Whole words only, except a run of letters too long for any line, such as a web address.
  Font.registerHyphenationCallback((word) => (word.length > 32 ? word.match(/.{1,16}/g) ?? [word] : [word]));
}

export const styles = StyleSheet.create({
  // No line height here: react-pdf drops page numbers from any page that sets one. `body` sets it instead.
  page: { fontFamily: "Inter", fontSize: 9.5, color: INK, paddingTop: 72, paddingBottom: 52, paddingHorizontal: MARGIN },
  body: { fontSize: 9.5, lineHeight: 1.5 },
  display: { fontFamily: "Bricolage", color: NAVY, lineHeight: 1.15 },
  label: { fontSize: 8, color: MUTED, lineHeight: 1.35 },
  value: { fontSize: 10, fontWeight: 500, color: NAVY, lineHeight: 1.4 },
  link: { color: "#1E4BE6", textDecoration: "underline" },
});

export const rupees = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const guests = (adults: number, children = 0, ages = "") =>
  [plural(adults, "adult"), children > 0 && `${plural(children, "child", "children")}${ages ? ` (${ages})` : ""}`].filter(Boolean).join(", ");

export function PageHeader({ media, left, right }: { media: string; left: string; right: string }) {
  return (
    <View fixed style={{ position: "absolute", top: 24, left: MARGIN, right: MARGIN, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottom: `1 solid ${LINE}`, paddingBottom: 10 }}>
      <Image src={`${media}/logo-full.png`} style={{ width: 76 }} />
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ fontSize: 9.5, fontWeight: 700, color: NAVY, lineHeight: 1.35 }}>{left}</Text>
        {/* One line. A long title is in full on the first page. */}
        <Text style={styles.label}>{right.length > 88 ? `${right.slice(0, 87).trimEnd()}…` : right}</Text>
      </View>
    </View>
  );
}

/** The hills at the foot of the page. Goes first on a page, so everything else is drawn over it. */
export const PageGround = () => (
  <View fixed style={{ position: "absolute", bottom: 0, left: 0 }}>
    <Svg viewBox="0 0 595 70" style={{ width: 595, height: 70 }}>
      <Path d="M0 40Q70 12 140 32T290 24T430 34T595 14V70H0Z" fill="#F5F7FC" /><Path d="M0 54Q90 30 190 48T380 40T595 44V70H0Z" fill="#EBEFF8" />
    </Svg>
  </View>
);

export function PageFooter({ company }: { company: DocumentCompany }) {
  return (
    <View fixed style={{ position: "absolute", bottom: 20, left: MARGIN, right: MARGIN, borderTop: `1 solid ${GOLD}`, paddingTop: 8, flexDirection: "row", justifyContent: "space-between" }}>
      <View style={{ flexDirection: "row", gap: 14 }}>
        {[[`tel:${company.phone.replace(/\s/g, "")}`, company.phone], [`mailto:${company.email}`, company.email], [`https://${company.website}`, company.website]].map(([href, text]) => (
          <Link key={href} src={href} style={{ textDecoration: "none" }}><Text style={styles.label}>{text}</Text></Link>
        ))}
      </View>
      <Text style={{ fontSize: 8, color: MUTED }} render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
    </View>
  );
}

/** Kept small: react-pdf counts space under a piece when it decides whether the piece fits, so most of it goes above headings. */
export const SECTION_GAP = 6;

export function Heading({ children, icon }: { children: string; icon?: IconName }) {
  if (!icon) {
    return (
      <View style={{ marginTop: 12, marginBottom: 12 }}>
        <Text style={{ ...styles.display, fontSize: 18 }}>{children}</Text>
        <View style={{ width: 28, height: 2, backgroundColor: GOLD, marginTop: 6 }} />
      </View>
    );
  }
  return (
    <View style={{ marginTop: 14, marginBottom: 12, flexDirection: "row", alignItems: "center", gap: 9 }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: NAVY, alignItems: "center", justifyContent: "center" }}><Icon name={icon} size={14} color="#F6CE7C" /></View>
      <Text style={{ ...styles.display, fontSize: 19 }}>{children}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: LINE, marginLeft: 4 }} />
    </View>
  );
}

export type Piece = { node: ReactNode; /** Space under it. */ gap?: number };

/**
 * A heading and its contents, as pieces that each stay whole and sit directly on the page. Don't put a list that
 * must break across pages inside another box: react-pdf squashes it when the break falls at the box's start, and
 * starts new pages too early.
 */
export function Section({ title, icon, pieces }: { title: string; icon?: IconName; pieces: Piece[] }) {
  return pieces.map(({ node, gap = 0 }, i) => (
    <View key={i} wrap={false} style={{ ...styles.body, flexShrink: 0, marginBottom: i === pieces.length - 1 ? SECTION_GAP : gap }}>
      {i === 0 && <Heading icon={icon}>{title}</Heading>}
      {node}
    </View>
  ));
}

export const linePieces = (lines: string[], mark: Mark): Piece[] => lines.map((line, i) => ({ node: <Bullets lines={[line]} mark={mark} from={i + 1} />, gap: 3.5 }));

export function Facts({ items, columns = 3, large = false }: { items: [string, string | number | undefined | false][]; columns?: number; large?: boolean }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: large ? 13 : 9 }}>
      {items.filter(([, value]) => value !== undefined && value !== false && value !== "").map(([label, value]) => (
        <View key={label} style={{ width: `${100 / columns}%`, paddingRight: 10 }}>
          <Text style={styles.label}>{label}</Text>
          <Text style={large ? { ...styles.value, fontSize: 11 } : styles.value}>{String(value)}</Text>
        </View>
      ))}
    </View>
  );
}

const STAR = "M5 0.4 L6.4 3.5 L9.8 3.9 L7.3 6.2 L8 9.6 L5 7.9 L2 9.6 L2.7 6.2 L0.2 3.9 L3.6 3.5 Z";

export function Category({ value }: { value?: number | "Resort" }) {
  if (!value) return null;
  if (value === "Resort") return <Text style={{ ...styles.label, color: INK }}>Resort</Text>;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
      {Array.from({ length: value }, (_, i) => <Svg key={i} viewBox="0 0 10 10" style={{ width: 8, height: 8 }}><Path d={STAR} fill={GOLD} /></Svg>)}
      <Text style={{ ...styles.label, color: INK, marginLeft: 3 }}>{value} star</Text>
    </View>
  );
}

export function MapLink({ url }: { url?: string }) {
  if (!url) return null;
  return (
    <Link src={url} style={{ textDecoration: "none" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Svg viewBox="0 0 10 12" style={{ width: 8, height: 9.6, marginBottom: 1.5 }}><Path d="M5 0 C2.2 0 0.4 2 0.4 4.5 C0.4 7.7 5 12 5 12 C5 12 9.6 7.7 9.6 4.5 C9.6 2 7.8 0 5 0 Z M5 6.3 A1.8 1.8 0 1 1 5 2.7 A1.8 1.8 0 0 1 5 6.3 Z" fill="#1E4BE6" fillRule="evenodd" /></Svg>
        <Text style={{ ...styles.link, fontSize: 9, fontWeight: 500, lineHeight: 1.3 }}>View on Google Maps</Text>
      </View>
    </Link>
  );
}

/** Facts with a small picture each, for the ones a customer looks for first. */
export function IconFacts({ items, columns = 3 }: { items: [IconName, string, string | number | undefined | false][]; columns?: number }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 11 }}>
      {items.filter(([, , value]) => value !== undefined && value !== false && value !== "").map(([icon, label, value]) => (
        <View key={label} style={{ width: `${100 / columns}%`, paddingRight: 10, flexDirection: "row", gap: 7 }}>
          <View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: "#EDF0F9", alignItems: "center", justifyContent: "center", marginTop: 1 }}><Icon name={icon} size={12} /></View>
          <View style={{ flex: 1 }}><Text style={styles.label}>{label}</Text><Text style={styles.value}>{String(value)}</Text></View>
        </View>
      ))}
    </View>
  );
}

/** One photo fills the width, two share it, and three make one large with two beside it. */
export function PhotoWall({ photos = [], height = 138 }: { photos?: string[]; height?: number }) {
  const [first, second, third] = photos;
  if (!first) return null;
  const photo = (src: string, style: object) => <Image src={src} style={{ objectFit: "cover", borderRadius: 7, ...style }} />;
  return (
    <View style={{ flexDirection: "row", gap: 6, height }}>
      {photo(first, { flex: third ? 1.9 : 1, height })}
      {third ? <View style={{ flex: 1, gap: 6 }}>{photo(second, { height: (height - 6) / 2 })}{photo(third, { height: (height - 6) / 2 })}</View> : second ? photo(second, { flex: 1, height }) : null}
    </View>
  );
}

export function Photos({ photos, height = 92 }: { photos?: string[]; height?: number }) {
  if (!photos?.length) return null;
  return (
    <View style={{ flexDirection: "row", gap: 6, marginTop: 10 }}>
      {photos.slice(0, 3).map((src) => <Image key={src} src={src} style={{ flex: 1, height, objectFit: "cover", borderRadius: 4 }} />)}
    </View>
  );
}

type Mark = "dot" | "yes" | "no" | "number";

export function Bullets({ lines, mark = "dot", from = 1 }: { lines: string[]; mark?: Mark; from?: number }) {
  return (
    <View style={{ rowGap: 3.5 }}>
      {lines.map((line, i) => (
        <View key={i} style={{ flexDirection: "row", flexShrink: 0 }}>
          <View style={{ width: mark === "number" ? 17 : 13, paddingTop: mark === "number" ? 0 : mark === "dot" ? 5 : 3 }}>
            {mark === "number" && <Text style={{ fontWeight: 700, color: NAVY }}>{i + from}</Text>}
            {mark === "dot" && <View style={{ width: 3, height: 3, borderRadius: 1.5, backgroundColor: NAVY }} />}
            {(mark === "yes" || mark === "no") && (
              <Svg viewBox="0 0 10 10" style={{ width: 7.5, height: 7.5 }}>
                <Path d={mark === "yes" ? "M1 5.4 L3.9 8.2 L9 2" : "M1.8 1.8 L8.2 8.2 M8.2 1.8 L1.8 8.2"} stroke={mark === "yes" ? "#1F7A4D" : "#A33A3A"} strokeWidth={1.6} fill="none" />
              </Svg>
            )}
          </View>
          <Text style={{ flex: 1 }}>{line}</Text>
        </View>
      ))}
    </View>
  );
}
