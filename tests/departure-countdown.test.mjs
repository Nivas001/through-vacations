import test from "node:test";
import assert from "node:assert/strict";
import { getDepartureCountdown } from "../lib/departure-countdown.ts";

const departure = "2026-12-26";
const target = Date.parse("2026-12-26T00:00:00+05:30");

test("counts down to midnight in India, independent of the viewer's timezone", () => {
  assert.deepEqual(getDepartureCountdown(departure, target - (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000), {
    days: 2, hours: 3, minutes: 4, seconds: 5, state: "counting",
  });
});
test("rolls minutes and hours correctly", () => {
  assert.deepEqual(getDepartureCountdown(departure, target - 3600000), {
    days: 0, hours: 1, minutes: 0, seconds: 0, state: "counting",
  });
  assert.deepEqual(getDepartureCountdown(departure, target - 3599000), {
    days: 0, hours: 0, minutes: 59, seconds: 59, state: "counting",
  });
});
test("does not show all zeroes before departure", () => {
  assert.equal(getDepartureCountdown(departure, target - 1).seconds, 1);
});
test("shows departure day from midnight through the end of the Indian day", () => {
  assert.equal(getDepartureCountdown(departure, target).state, "today");
  assert.equal(getDepartureCountdown(departure, target + 86399999).state, "today");
  assert.equal(getDepartureCountdown(departure, target + 86400000).state, "departed");
});
test("invalid dates do not render NaN digits", () => {
  assert.equal(getDepartureCountdown("unknown", target).state, "unavailable");
});
