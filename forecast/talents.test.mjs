// node --test "forecast/*.test.mjs"
import assert from "node:assert/strict";
import { test } from "node:test";
import { gauss, rng } from "./net.mjs";
import { person, START } from "./people.mjs";
import { DAY, route } from "./route.mjs";
import { examine, features, newNets, ready, weekAhead } from "./talents.mjs";

const week = (...gain) => [{ gain }];

test("a network without merit rarely passes, though it is examined every week", () => {
  const r = rng(11), PEOPLE = 4000; let passed = 0;
  for (let p = 0; p < PEOPLE; p++) { const weeks = []; for (let w = 0; w < 24; w++) { weeks.push(week(gauss(r))); if (ready(weeks)) { passed++; break; } } }
  assert.ok(passed / PEOPLE < 0.05, `${(100 * passed / PEOPLE).toFixed(1)} % passed`);
});
test("beating one calculation is not enough when another does better", () => {
  const lead = Array.from({ length: 12 }, (_, i) => 1 + (i % 2) / 10);
  assert.equal(ready(lead.map((v) => week(v))), true);
  assert.equal(ready(lead.map((v) => week(v, -v))), false);
});
test("the answers for a week do not change with what is bought during that week", () => {
  const { events } = person(1), at = 10 * 7, nets = newNets(3), know = (list, w) => features(route(list, { start: START, asOf: START + w * 7 * DAY }));
  const before = know(events, 10), airtime = events.filter((e) => e.payload.categoryId === "airtime" && e.timestamp < START + at * DAY).length;
  assert.ok(airtime > 2);
  const marks = (list) => { const after = { ...know(list, 11), full: know(list, 26) }; return examine(nets, before, after, 10, 1).back; };
  // The last day keeps its purchases, the six before lose theirs: the marks of the last day must be the same.
  const emptied = events.map((e) => (e.type === "transaction_created" && e.timestamp >= START + at * DAY && e.timestamp < START + (at + 6) * DAY ? { ...e, payload: { ...e.payload, tags: [], categoryId: "other" } } : e));
  assert.equal(marks(events).length % 7, 0);
  const lastDay = (list) => list.filter((_, i) => i % 7 === 6).map((m) => m.gain);
  assert.deepEqual(lastDay(marks(emptied)), lastDay(marks(events)));
});
test("each talent faces all its opponents, and those of 3 do not move with the graded week", () => {
  const { events } = person(1), at = 10 * 7, nets = newNets(3), know = (list, w) => features(route(list, { start: START, asOf: START + w * 7 * DAY }));
  const marks = (list) => { const after = { ...know(list, 11), full: know(list, 26) }; return examine(nets, know(events, 10), after, 10, 1); };
  const first = marks(events), leads = (id) => new Set(first[id].map((m) => m.gain.length));
  assert.deepEqual([leads("next"), leads("back"), leads("until"), leads("forgot")], [new Set([3]), new Set([2]), new Set([2]), new Set([2])]);
  assert.ok(first.next.some(({ gain: [a, b, c] }) => a !== b && b !== c));
  assert.ok(first.until.some(({ gain: [flat, weekday] }) => flat !== weekday));
  const doubled = events.map((e) => (e.type === "transaction_created" && e.payload.direction === "expense" && e.timestamp >= START + at * DAY && e.timestamp < START + (at + 6) * DAY ? { ...e, payload: { ...e.payload, amount: { ...e.payload.amount, minorUnits: e.payload.amount.minorUnits * 2 } } } : e));
  assert.equal(first.until.length, 7);
  assert.deepEqual(marks(doubled).until[6].gain, first.until[6].gain);
});
test("a week ahead gives a chance for each day", () => {
  const chances = weekAhead(newNets(3).back, { last: 65, gap: 4 }, 0, 70, 0.3);
  assert.equal(chances.length, 7);
  assert.ok(chances.every((p) => p > 0 && p < 1));
});
