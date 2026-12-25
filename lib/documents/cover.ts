/** The photos a quotation's cover can use, each in /media/covers/<name>.jpg. Their sources are on the credits page. */
export const COVERS = {
  backwaters: "Kerala backwaters", hills: "Tea hills", beach: "Beach", island: "Island with palms", snow: "Snow mountains", kashmir: "Kashmir, Dal Lake", ladakh: "Ladakh, Pangong Lake",
  temple: "South Indian temple", palace: "Rajasthan palace", taj: "Taj Mahal", desert: "Desert", maldives: "Maldives", dubai: "Dubai", singapore: "Singapore", malaysia: "Kuala Lumpur", thailand: "Thailand", bali: "Bali", vietnam: "Vietnam, Ha Long Bay",
  travel: "Above the clouds",
} as const;
export type CoverName = keyof typeof COVERS;
/** One of the names above, or the address of a photo the team added. */
export type Cover = CoverName | (string & {});
export const isCoverName = (cover: string): cover is CoverName => Object.hasOwn(COVERS, cover);

const names = (words: string) => new RegExp(`\\b(${words})\\b`, "i");
// The first match wins, so named places come before general words. A photo shows a real place: a place that none of them suits is left out, and gets the clouds.
const PLACES: [CoverName, RegExp][] = [
  ["kashmir", names("kashmir|srinagar|gulmarg|pahalgam|sonamarg|sonmarg")],
  ["ladakh", names("ladakh|leh|pangong|nubra")],
  ["maldives", names("maldives")],
  ["dubai", names("dubai|abu dhabi|sharjah|uae")],
  ["singapore", names("singapore")],
  ["thailand", names("thailand|phuket|krabi|pattaya|bangkok|phi phi")],
  ["bali", names("bali|ubud|kuta|seminyak|nusa penida")],
  ["vietnam", names("vietnam|hanoi|ha ?long|da nang|hoi an|phu quoc|ho chi minh")],
  ["island", names("andamans?|havelock|port blair|neil island|lakshadweep|mauritius|seychelles|langkawi|boracay")],
  ["malaysia", names("malaysia|kuala lumpur|genting")],
  ["taj", names("agra|taj mahal|golden triangle")],
  ["desert", names("jaisalmer|bikaner")],
  ["palace", names("jaipur|udaipur|jodhpur|rajasthan")],
  ["temple", names("madurai|rameswaram|rameshwaram|tanjore|thanjavur|kanchipuram|mahabalipuram|mamallapuram|trichy|tiruchirappalli|kumbakonam|chidambaram|tiruvannamalai|tirupati|tirumala|tamil ?nadu")],
  ["backwaters", names("alleppey|alappuzha|backwaters?|kumarakom|kollam")],
  ["snow", names("manali|shimla|himachal|kullu|solang|spiti|auli|sikkim|gangtok|kedarnath|badrinath|uttarakhand|himalayas?|snow")],
  ["hills", names("munnar|ooty|udhagamandalam|kodaikanal|coorg|wayanad|yercaud|yelagiri|coonoor|thekkady|vagamon|valparai|darjeeling|araku|chik+a?magalu?ru?|nilgiris?|sri lanka|nuwara eliya|kandy|hills?|tea")],
  ["beach", names("goa|varkala|kovalam|gokarna|pondicherry|puducherry|beach(?:es)?")],
  ["desert", names("desert")],
  ["island", names("islands?")],
  ["backwaters", names("kerala|cochin|kochi")],
];

/** The photo that suits the places named, or the clouds when none is known. */
export const coverFor = (...places: (string | undefined)[]): CoverName => {
  for (const place of places) {
    const found = place && PLACES.find(([, words]) => words.test(place));
    if (found) return found[0];
  }
  return "travel";
};
