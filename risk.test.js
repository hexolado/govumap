// Run with: node --test tests/risk.test.js
const test = require("node:test");
const assert = require("node:assert");
const risk = require("../js/risk.js");

const cfg = { clusterRadius: 50, highFrom: 65, mediumFrom: 40,
  weights: { foodInPlastic: 30, cattleSeen: 25, repeatReports: 20, waiting: 15, pileSize: 10 } };
const HOUR = 3600000, now = 1800000000000;
const report = (o) => ({ id: "a", lat: 12.89, lng: 77.547, createdAt: now, cattle: false, foodInPlastic: false, size: "small", status: "open", ...o });

test("a new small pile with no risk signs scores 0", () => assert.equal(risk.score([report()], now, cfg), 0));
test("the worst case scores 100", () => {
  const five = Array(5).fill(report({ cattle: true, foodInPlastic: true, size: "large", createdAt: now - 72 * HOUR }));
  assert.equal(risk.score(five, now, cfg), 100);
});
test("nearby reports join, distant ones do not", () => {
  const spots = risk.hotspots([report(), report({ id: "b", lat: 12.8902 }), report({ id: "c", lat: 12.895 })], now, cfg);
  assert.deepEqual(spots.map((s) => s.reports.length).sort(), [1, 2]);
});
test("riskiest hotspot comes first and cleared reports are left out", () => {
  const spots = risk.hotspots([report(), report({ id: "b", lat: 12.9, cattle: true }), report({ id: "c", lat: 12.95, status: "cleared" })], now, cfg);
  assert.deepEqual(spots.map((s) => s.id), ["b", "a"]);
});
test("pilot figures", () => {
  const p = risk.pilot([
    report({ status: "cleared", createdAt: now - 50 * HOUR, clearedAt: now - 40 * HOUR, foodInPlastic: true }),
    report({ status: "cleared", createdAt: now - 50 * HOUR, clearedAt: now - 20 * HOUR }),
    report({ foodInPlastic: true })], now, 14);
  assert.equal(p.medianHours, 20);
  assert.equal(p.within24, 50);
  assert.equal(p.daily.at(-1).open, 1);
});
