/**
 * node forecast/exam.mjs [people] [--start shared|blank] [--group "notes all"] [--from 1]
 * Teaches a shared start, then examines each talent on people it has never met. --from picks other people.
 */
import { parseArgs } from "node:util";
import { person, START } from "./people.mjs";
import { DAY, route } from "./route.mjs";
import { examine, features, lessons, newNets, ready, startFrom, TALENTS, teach } from "./talents.mjs";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { start: { type: "string" }, group: { type: "string" }, from: { type: "string", default: "1" } } });
const people = Number(positionals[0] ?? 40), from = Number(values.from), WEEKS = 26, FIRST = 2, TAUGHT_BY = 60, GAINS_FROM = 8;
/** What each lead is measured against, in the order of the marks. */
const AGAINST = { next: ["slots of 5 h", "near hours", "near hours, repeats"], back: ["by weekday", "overall"], until: ["flat", "by weekday"], forgot: ["overall", "by the day before"] };
const groups = { "notes all": { noted: 0.97 }, "notes 60%": { noted: 0.6 }, "notes 25%": { noted: 0.25 }, "no habits": { noted: 0.97, habit: 0 } };
if (values.group != null && groups[values.group] == null) throw new Error(`unknown group, use one of: ${Object.keys(groups).join(", ")}`);
if (from + people > 9000) throw new Error("people 9000 and above teach the shared start: they cannot be examined");

const at = (events, week) => features(route(events, { start: START, asOf: START + week * 7 * DAY }));
const forEach = (make) => Object.fromEntries(TALENTS.map((id) => [id, make(id)]));
const shared = newNets(3);
for (let round = 0; round < 3; round++) for (let s = 0; s < TAUGHT_BY; s++) teach(shared, lessons(at(person(9000 + s, { habit: s % 6 ? 1 : 0 }).events, WEEKS), WEEKS * 7), { epochs: 1, rate: 0.002, decay: 0.002, seed: s });

/** 95 % interval of a share (Wilson). */
function share(count, n) {
  const z = 1.96, p = count / n, middle = (p + z * z / (2 * n)) / (1 + z * z / n), half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n);
  return `${Math.round(100 * p)}% (${Math.round(100 * Math.max(0, middle - half))}-${Math.round(100 * Math.min(1, middle + half))})`;
}

for (const start of values.start ? [values.start] : ["shared", "blank"]) for (const [name, options] of Object.entries(groups)) {
  if (values.group != null && values.group !== name) continue;
  const once = forEach(() => 0), still = forEach(() => 0), marksOf = forEach(() => []); let entries = 0;
  for (let p = from; p < from + people; p++) {
    const { events } = person(p, options), nets = start === "shared" ? Object.fromEntries(Object.entries(shared).map(([id, net]) => [id, startFrom(net)])) : newNets(p), book = forEach(() => []), passed = new Set(), full = at(events, WEEKS); entries += events.length / WEEKS;
    for (let w = FIRST; w < WEEKS; w++) {
      const before = at(events, w), after = { ...at(events, w + 1), full };
      teach(nets, lessons(before, w * 7), { epochs: 2, rate: start === "shared" ? 0.001 : 0.003, decay: start === "shared" ? 0 : 0.05, seed: p });
      const marks = examine(nets, before, after, w, p);
      for (const id of TALENTS) { book[id].push(marks[id]); if (w >= GAINS_FROM) marksOf[id].push(...marks[id]); if (ready(book[id])) passed.add(id); }
    }
    for (const id of TALENTS) { if (passed.has(id)) once[id]++; if (ready(book[id])) still[id]++; }
  }
  console.log(`${start} | ${name} | ${people} people | ${(entries / people).toFixed(0)} entries a week`);
  for (const id of TALENTS) {
    const all = marksOf[id], lead = (all[0]?.gain ?? []).map((_, c) => `${(all.reduce((t, e) => t + e.gain[c], 0) / all.length).toFixed(3)}${AGAINST[id] ? ` vs ${AGAINST[id][c]}` : ""}`).join(", ");
    console.log(`  ${id.padEnd(8)} ready at least once ${share(once[id], people)}, at week 26 ${share(still[id], people)}, lead ${lead}`);
  }
  const inside = marksOf.income.filter((e) => e.inside != null), hit = (key) => share(marksOf.next.filter((e) => e[key]).length, marksOf.next.length);
  console.log(`  next, right first time: network ${hit("hit")}, slots of 5 h ${hit("simple")}; income inside the usual range: ${share(inside.filter((e) => e.inside).length, inside.length)}`);
}
