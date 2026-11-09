/**
 * Small buzzes for the ticket flow. Android browsers use the Vibration API. iPhones have no such API;
 * Safari 18+ gives a light tap when a native switch toggles, so that is the fallback there.
 * Phones without either simply stay silent; every caller also has a visual change.
 */
export type HapticKind = "tick" | "select" | "success";

const patterns: Record<HapticKind, number | number[]> = { tick: 8, select: 18, success: [30, 60, 30, 60, 90] };

let iosSwitch: HTMLLabelElement | null = null;

function iosTap() {
  if (!iosSwitch) {
    const label = document.createElement("label");
    label.setAttribute("aria-hidden", "true");
    label.style.display = "none";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    label.appendChild(input);
    document.body.appendChild(label);
    iosSwitch = label;
  }
  iosSwitch.click();
}

export function haptic(kind: HapticKind = "tick") {
  if (typeof window === "undefined") return;
  try {
    if (typeof navigator.vibrate === "function") {
      navigator.vibrate(patterns[kind]);
      return;
    }
    iosTap();
    if (kind === "success") {
      window.setTimeout(iosTap, 110);
      window.setTimeout(iosTap, 220);
    }
  } catch {
    /* haptics are a nicety; never let them break the flow */
  }
}
