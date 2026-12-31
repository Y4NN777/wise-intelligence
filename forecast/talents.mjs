/** The seven talents: what each one reads, what it answers, and the simple calculations it must beat, all of them. */
import { newNet, predict, rng, startFrom, train } from "./net.mjs";
import { CATEGORIES } from "./people.mjs";
const K = CATEGORIES.length, index = new Map(CATEGORIES.map((c, i) => [c, i]));
const weekdayOf = (i) => i % 7, hot = (x, at) => { x[at] = 1; };
/** Day of the month matters through the pay: here it falls on the 28th. */
const dateOf = (i) => new Date(Date.UTC(2026, 0, 5) + i * 864e5).getUTCDate();
const sincePay = (i) => (dateOf(i) + 3) % 31;
const log = (p) => Math.log(Math.max(1e-6, p)), chanceLoss = (y, p) => -(y ? log(p) : log(1 - p)), levelLoss = (y, m) => 2 * ((y > 0 ? y * Math.log(y / m) : 0) - y + m);
const mean = (a) => a.reduce((t, v) => t + v, 0) / Math.max(1, a.length);
const known = (d) => d.status !== "unknown";

export function features(t) {
  const lastSeen = Array.from({ length: K }, () => []);
  t.purchases.forEach((p) => { const l = lastSeen[index.get(p.category)]; if (l.at(-1) !== p.day) l.push(p.day); });
  return { ...t, lastSeen };
}
/** 1. Next purchase: which category, knowing the moment and the one before. */
const momentX = (day, hour, before) => { const x = new Float64Array(7 + 6 + K + 2); hot(x, weekdayOf(day)); for (let b = 0; b < 6; b++) x[7 + b] = Math.exp(-(((hour - (7 + b * 3)) / 2) ** 2)); if (before != null) hot(x, 13 + before); x[13 + K] = Math.exp(-sincePay(day) / 5); x[14 + K] = weekdayOf(day) > 4 ? 1 : 0; return x; };
const nextRows = (t, a, b) => t.purchases.map((p, i) => ({ p, before: t.purchases[i - 1]?.day === p.day ? index.get(t.purchases[i - 1].category) : null })).filter(({ p }) => p.hour != null && p.day >= a && p.day < b).map(({ p, before }) => ({ x: momentX(p.day, p.hour, before), y: index.get(p.category), slot: Math.min(3, Math.floor((p.hour - 5) / 5)), hour: p.hour, weekend: weekdayOf(p.day) > 4, already: new Set(t.purchases.filter((o) => o.day === p.day && o.hour != null && o.hour < p.hour).map((o) => index.get(o.category))) }));
/** A closer calculation: past purchases weigh more when their hour is near, and when both fall on a weekend or both do not. */
function hourTable(rows) {
  const all = new Float64Array(K).fill(0.3); rows.forEach((r) => { all[r.y]++; }); const n = all.reduce((a, b) => a + b, 0);
  return (q) => { const by = new Float64Array(K); let sum = 0; for (const r of rows) { const w = Math.exp(-(((r.hour - q.hour) / 1.5) ** 2) / 2) * (r.weekend === q.weekend ? 1 : 0.25); by[r.y] += w; sum += w; } return CATEGORIES.map((_, k) => (by[k] + 4 * all[k] / n) / (sum + 4)); };
}
/** The same, knowing how often this person buys again what they already bought that day. */
function repeatTable(rows) {
  const near = hourTable(rows), share = new Float64Array(K); rows.forEach((r) => { share[r.y] += 1 / Math.max(1, rows.length); });
  let again = 0.5, expected = 0.5; for (const r of rows) { if (r.already.has(r.y)) again++; for (const k of r.already) expected += share[k]; }
  return (q) => { const p = near(q).map((v, k) => (q.already.has(k) ? v * Math.min(1, again / expected) : v)), sum = p.reduce((a, b) => a + b, 0); return p.map((v) => v / sum); };
}
function slotTable(rows) { const all = new Float64Array(K).fill(0.3), by = Array.from({ length: 4 }, () => new Float64Array(K)); rows.forEach((r) => { all[r.y]++; by[r.slot][r.y]++; }); const n = all.reduce((a, b) => a + b, 0); return (slot) => { const m = by[slot].reduce((a, b) => a + b, 0); return CATEGORIES.map((_, k) => (by[slot][k] + 4 * all[k] / n) / (m + 4)); }; }

/** 2. What comes back: will this category be bought on this day, knowing how long ago it last was. */
function rhythm(t, k, day) { const l = t.lastSeen[k].filter((d) => d < day), gaps = l.slice(-9).map((d, i, a) => (i ? d - a[i - 1] : 0)).slice(1); return { last: l.at(-1), gap: gaps.length > 1 ? mean(gaps) : null }; }
const backX = (k, day, since, gap, rate) => { const x = new Float64Array(7 + K + 6); hot(x, weekdayOf(day)); hot(x, 7 + k); const q = gap ? Math.min(3, since / gap) : 1; x[7 + K] = q - 1; x[8 + K] = q > 0.9 ? 1 : 0; x[9 + K] = Math.min(1, 1 / (gap ?? 10)); x[10 + K] = Math.log(rate / (1 - rate)) / 3; x[11 + K] = Math.exp(-sincePay(day) / 5); x[12 + K] = since === 1 ? 1 : 0; return x; };
/** Share of the last 56 known days with a purchase; by weekday too, pulled towards the overall share. */
function rates(t, k, end) { let n = 0, y = 0; const by = Array.from({ length: 7 }, () => [0, 0]); for (let i = Math.max(0, end - 56); i < end; i++) if (known(t.days[i])) { const b = t.days[i].by[CATEGORIES[k]] ? 1 : 0; n++; y += b; by[weekdayOf(i)][0]++; by[weekdayOf(i)][1] += b; } const all = (y + 0.5) / (n + 2); return { all, on: (d) => (by[d][1] + 4 * all) / (by[d][0] + 4) }; }
function backRows(t, a, b, rateAt) { const rows = []; for (let i = a; i < b; i++) if (known(t.days[i])) for (let k = 0; k < K; k++) { const { last, gap } = rhythm(t, k, i); if (last == null) continue; const s = rateAt(k, i); rows.push({ x: backX(k, i, i - last, gap, s.all), y: t.days[i].by[CATEGORIES[k]] ? 1 : 0, simple: s.on(weekdayOf(i)), k }); } return rows; }

/** The chance of a purchase on each day of the coming week, answered before it starts: days since the last one are carried forward. */
export function weekAhead(net, { last, gap }, k, at, rate) {
  let since = new Map([[at - last, 1]]); const chances = [];
  for (let i = at; i < at + 7; i++) {
    let p = 0; const next = new Map();
    for (const [days, weight] of since) { const c = predict(net, backX(k, i, days, gap, rate))[0]; p += weight * c; next.set(days + 1, (next.get(days + 1) ?? 0) + weight * (1 - c)); next.set(1, (next.get(1) ?? 0) + weight * c); }
    chances.push(p); since = next;
  }
  return chances;
}

/** 3. Everyday spending of a day, as a multiple of the usual day. */
const usual = (t, end) => { const a = []; for (let i = Math.max(0, end - 28); i < end; i++) if (known(t.days[i])) a.push(t.days[i].spent); return mean(a); };
/** The usual day of each weekday over 56 days, pulled towards 1. */
function weekdayLevel(t, end, u) { const by = Array.from({ length: 7 }, () => [0, 0]); for (let i = Math.max(0, end - 56); i < end; i++) if (known(t.days[i])) { by[weekdayOf(i)][0] += Math.min(4, t.days[i].spent / u); by[weekdayOf(i)][1]++; } return (d) => Math.max(0.05, (by[d][0] + 4) / (by[d][1] + 4)); }
const dayX = (day) => { const x = new Float64Array(10); hot(x, weekdayOf(day)); const s = sincePay(day); x[7] = Math.exp(-s / 2.5); x[8] = Math.exp(-s / 8); x[9] = s / 30 - 0.5; return x; };
const dayRows = (t, a, b, u) => { const rows = []; for (let i = Math.max(a, 7); i < b; i++) { const s = u ?? usual(t, i); if (known(t.days[i]) && s > 0) rows.push({ x: dayX(i), y: Math.min(4, t.days[i].spent / s), weekday: weekdayOf(i) }); } return rows; };

/** 6. A forgotten day: would this person normally have written something? */
const wroteRows = (t, a, b) => { const rows = []; for (let i = Math.max(a, 1); i < b; i++) if (known(t.days[i])) { const x = new Float64Array(10); hot(x, weekdayOf(i)); x[7] = Math.exp(-sincePay(i) / 5); x[8] = t.days[i - 1].status === "noted" ? 1 : 0; x[9] = t.days[i - 1].status === "nothing" ? 1 : 0; rows.push({ x, y: t.days[i].status === "noted" ? 1 : 0 }); } return rows; };

/** 7. Income of the coming week, as a multiple of the usual week. */
const weekIncome = (t, w) => { let s = 0, n = 0; for (let i = w * 7; i < w * 7 + 7; i++) if (known(t.days[i])) { s += t.days[i].income; n++; } return n > 0 ? s * 7 / n : null; };
const incomeRows = (t, a, b) => { const rows = [], all = []; for (let w = 0; w < b; w++) { const y = weekIncome(t, w), past = all.slice(-8).filter((v) => v != null), u = mean(past); if (w >= Math.max(a, 3) && y != null && u > 0) { const x = new Float64Array(4); x[0] = Math.min(3, (all.at(-1) ?? u) / u) - 1; x[1] = Math.min(3, mean(past.slice(-3)) / u) - 1; x[2] = Math.exp(-sincePay(w * 7 + 6) / 7); x[3] = sincePay(w * 7) / 30 - 0.5; rows.push({ x, y: Math.min(4, y / u), past: past.map((v) => v / u) }); } all.push(y); } return rows; };

/** 4 and 5 use talent 2: play the coming days many times, category by category. */
function play(t, k, from, to, net, simple, r, runs = 60) {
  const amounts = t.purchases.filter((p) => p.category === CATEGORIES[k]).slice(-30).map((p) => p.amount), { last, gap } = rhythm(t, k, from); if (amounts.length < 4 || last == null) return null;
  const totals = []; for (let n = 0; n < runs; n++) { let since = from - last, sum = 0; for (let i = from; i < to; i++, since++) { const p = net ? predict(net, backX(k, i, since, gap, simple.all))[0] : simple.on(weekdayOf(i)); if (r() < p) { sum += amounts[Math.floor(r() * amounts.length)]; since = 0; } } totals.push(sum); } return totals.sort((a, b) => a - b);
}
export const TALENTS = ["next", "back", "until", "budget", "unusual", "forgot", "income"];
export const newNets = (seed = 1) => ({ next: newNet("choice", 15 + K, K, 14, seed), back: newNet("chance", 13 + K, 1, 12, seed), until: newNet("level", 10, 1, 10, seed), forgot: newNet("chance", 10, 1, 8, seed), income: newNet("level", 4, 1, 6, seed) });
export const lessons = (t, end) => { const cache = new Map(), rateAt = (k, i) => { const key = k + ":" + Math.floor(i / 7); if (!cache.has(key)) cache.set(key, rates(t, k, Math.floor(i / 7) * 7)); return cache.get(key); }; return { next: nextRows(t, 0, end), back: backRows(t, 7, end, rateAt), until: dayRows(t, 7, end), forgot: wroteRows(t, 0, end), income: incomeRows(t, 0, Math.floor(end / 7)) }; };
export const teach = (nets, rows, options) => { for (const id of Object.keys(nets)) if (rows[id].length > 5) train(nets[id], rows[id], options); };

/**
 * One week of exams. `before` is what the app knew when it answered, `after` what it knew once the week was over.
 * Each mark holds the lead over every calculation the talent must beat.
 */
export function examine(nets, before, after, week, seed) {
  const at = week * 7, end = at + 7, r = rng(seed * 101 + week), out = Object.fromEntries(TALENTS.map((id) => [id, []])), past = nextRows(before, 0, at), table = slotTable(past), near = hourTable(past), again = repeatTable(past);
  for (const q of nextRows(after, at, end)) { const p = predict(nets.next, q.x), s = table(q.slot), top = (a) => a.indexOf(Math.max(...a)); out.next.push({ gain: [s, near(q), again(q)].map((other) => log(p[q.y]) - log(other[q.y])), hit: top([...p]) === q.y, simple: top(s) === q.y }); }
  const now = CATEGORIES.map((_, k) => rates(before, k, at));
  for (let k = 0; k < K; k++) { const seen = rhythm(before, k, at); if (seen.last == null) continue; weekAhead(nets.back, seen, k, at, now[k].all).forEach((p, d) => { const day = after.days[at + d]; if (!known(day)) return; const y = day.by[CATEGORIES[k]] ? 1 : 0; out.back.push({ gain: [now[k].on(weekdayOf(at + d)), now[k].all].map((other) => chanceLoss(y, other) - chanceLoss(y, p)) }); }); }
  const u = usual(before, at); if (u > 0) { const level = weekdayLevel(before, at, u); for (const q of dayRows(after, at, end, u)) { const mine = levelLoss(q.y, predict(nets.until, q.x)[0]); out.until.push({ gain: [1, level(q.weekday)].map((other) => levelLoss(q.y, other) - mine) }); } }
  for (let k = 0; k < K; k++) {
    let monthEnd = at; while (dateOf(monthEnd + 1) !== 1 && monthEnd - at < 31) monthEnd++; monthEnd++;
    const spent = (t, a, b) => { let s = 0; for (let i = Math.max(0, a); i < b; i++) s += t.days[i]?.by[CATEGORIES[k]]?.sum ?? 0; return s; }, first = at - dateOf(at) + 1;
    if (monthEnd - at >= 5 && monthEnd <= after.full.days.length && first >= 0) {
      const mine = play(before, k, at, monthEnd, nets.back, now[k], r), simple = play(before, k, at, monthEnd, null, now[k], r), so = spent(before, first, at), limit = 1.05 * mean(before.purchases.filter((p) => p.category === CATEGORIES[k]).map((p) => p.amount)) * now[k].all * 30;
      if (mine && so < limit) { const over = (a) => (a.filter((v) => so + v > limit).length + 1) / (a.length + 2), y = so + spent(after.full, at, monthEnd) > limit ? 1 : 0; out.budget.push({ gain: [chanceLoss(y, over(simple)) - chanceLoss(y, over(mine))] }); }
    }
    const mine = play(before, k, at, end, nets.back, now[k], r), simple = play(before, k, at, end, null, now[k], r);
    if (mine) { const real = spent(after, at, end); if (real > 0) { const rank = (a, v) => a.filter((z) => z < v).length / a.length; out.unusual.push({ mine: [rank(mine, real), rank(mine, 2 * real)], simple: [rank(simple, real), rank(simple, 2 * real)], gain: [(rank(mine, 2 * real) - rank(mine, real)) - (rank(simple, 2 * real) - rank(simple, real))] }); } }
  }
  const w0 = wroteRows(before, 0, at), shareOf = (rows, pull) => (rows.reduce((s, q) => s + q.y, 0) + 4 * pull) / (rows.length + 4), base = shareOf(w0, 0.5), asYesterday = (q) => shareOf(w0.filter((o) => o.x[8] === q.x[8] && o.x[9] === q.x[9]), base);
  // The network reads whether something was written the day before, so one calculation does too.
  for (const q of wroteRows(after, at, end)) out.forgot.push({ gain: [base, asYesterday(q)].map((other) => chanceLoss(q.y, other) - chanceLoss(q.y, predict(nets.forgot, q.x)[0])) });
  for (const q of incomeRows(after, week, week + 1)) { const s = [...q.past].sort((a, b) => a - b); out.income.push({ gain: [levelLoss(q.y, 1) - levelLoss(q.y, predict(nets.income, q.x)[0])], inside: s.length >= 6 ? q.y >= s[0] && q.y <= s.at(-1) : null }); }
  return out;
}
/**
 * Ready when the weekly lead is clearly not luck, over each calculation. The exam is looked at every week, so luck has many
 * chances: at 3.5, 2 % of networks without any merit pass within 26 weeks; at 2.5 it was 8.5 % (weekly leads drawn from a bell curve).
 */
export function ready(weeks, { least = 6, sure = 3.5, span = 16 } = {}) {
  const graded = weeks.slice(-span).filter((w) => w.length > 0); if (graded.length < least) return false;
  return graded[0][0].gain.every((_, c) => { const g = graded.map((w) => w.reduce((t, e) => t + e.gain[c], 0)), m = mean(g), sd = Math.sqrt(g.reduce((t, v) => t + (v - m) ** 2, 0) / (g.length - 1)); return sd > 0 && m / (sd / Math.sqrt(g.length)) >= sure; });
}
export { startFrom };
