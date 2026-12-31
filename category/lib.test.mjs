// node --test "category/*.test.mjs"
import assert from "node:assert/strict";
import { test } from "node:test";
import { augment, dropNearDuplicates, firstJsonArray, guideOf, normalizeText, reformatAmount, seededRandom, similarity, splitOf, typo } from "./lib.mjs";

test("normalizeText folds case, accents and spaces", () => {
  assert.equal(normalizeText("  Électricité   SONABEL "), "electricite sonabel");
});

test("firstJsonArray reads an array inside a fence or a sentence", () => {
  assert.deepEqual(firstJsonArray('Voici :\n```json\n["taxi 500", "pain"]\n```'), ["taxi 500", "pain"]);
  assert.throws(() => firstJsonArray("no array here"));
});

test("seededRandom repeats for the same seed and differs for another", () => {
  const first = seededRandom("a");
  const again = seededRandom("a");
  const other = seededRandom("b");
  const run = (random) => [random(), random(), random()];
  assert.deepEqual(run(first), run(again));
  assert.notDeepEqual(run(seededRandom("a")), run(other));
});

test("splitOf is stable and ignores case and accents", () => {
  assert.equal(splitOf("Crédit Orange 1000"), splitOf("credit orange 1000"));
  const counts = { train: 0, validation: 0, test: 0 };
  for (let index = 0; index < 5000; index += 1) counts[splitOf(`phrase ${index}`)] += 1;
  assert.ok(counts.test > 350 && counts.test < 650, `test share ${counts.test}`);
  assert.ok(counts.validation > 350 && counts.validation < 650, `validation share ${counts.validation}`);
});

test("near duplicates are dropped within a class only", () => {
  assert.ok(similarity("taxi 500", "taxi 2000") > 0.85);
  const rows = [
    { text: "taxi 500", key: "transport" },
    { text: "taxi 2000", key: "transport" },
    { text: "taxi 2000", key: "travel" },
    { text: "loyer du mois", key: "housing" },
  ];
  assert.deepEqual(dropNearDuplicates(rows).map((row) => `${row.key}:${row.text}`), ["transport:taxi 500", "travel:taxi 2000", "housing:loyer du mois"]);
});

test("reformatAmount rewrites the amount and keeps its value", () => {
  const random = seededRandom("amount");
  for (let index = 0; index < 20; index += 1) {
    const text = reformatAmount("essence 2 500 F", random);
    assert.match(text, /^essence (2500|2 500|2\.500|2500 F|2500f|2500 FCFA)$/);
  }
  assert.equal(reformatAmount("pain", random), null);
  // A district, a year and a phone number are not prices.
  for (const text of ["taxi Ouaga 2000", "loyer janvier 2026", "recharge 70123456"]) assert.equal(reformatAmount(text, random), null, text);
  assert.match(reformatAmount("taxi 2000", random), /^taxi (2000|2 000|2\.000|2k|2000 F|2000f|2000 FCFA)$/);
  assert.match(reformatAmount("taxi Ouaga 2000 1500 F", random), /^taxi Ouaga 2000 1/);
});

test("typo changes one word of four letters or more", () => {
  const random = seededRandom("typo");
  for (let index = 0; index < 20; index += 1) {
    const text = typo("ticket de bus", random);
    if (text == null) continue;
    assert.equal(text.split(" ")[1], "de");
    assert.notEqual(text, "ticket de bus");
  }
});

test("augment is deterministic and never returns the original", () => {
  const row = { text: "Crédit Orange 1000", key: "utilities" };
  const first = augment(row, "seed");
  assert.deepEqual(first, augment(row, "seed"));
  assert.ok(first.length > 0 && first.every((variant) => variant.text !== row.text && variant.augmented && variant.key === "utilities"));
});

test("pickWeighted follows the weights", async () => {
  const { pickWeighted } = await import("./lib.mjs");
  const random = seededRandom("weights");
  const counts = { a: 0, b: 0 };
  for (let index = 0; index < 4000; index += 1) counts[pickWeighted(random, [{ id: "a", weight: 3 }, { id: "b", weight: 1 }]).id] += 1;
  assert.ok(counts.a > 2700 && counts.a < 3300, `a drawn ${counts.a} times`);
});

test("contextFor uses only the country's terms for the class and is empty without a lexicon", async () => {
  const { contextFor } = await import("./lib.mjs");
  const lexicon = {
    countries: { BF: [{ term: "zoom-koom", category: "foodDining", meaning: "millet drink" }, { term: "SONABEL", category: "utilities", meaning: "electricity company" }], CI: [{ term: "garba", category: "foodDining", meaning: "attiéké with fish" }] },
    scenarios: [{ scenario: "rentrée scolaire", categories: ["education"] }],
    people: [{ term: "tantie", meaning: "older woman" }],
    paymentChannels: [{ term: "Orange Money", country: "BF" }],
  };
  const context = contextFor(lexicon, seededRandom("ctx"), { country: "BF", key: "foodDining" });
  assert.deepEqual(context.used, ["zoom-koom"]);
  assert.match(context.block, /zoom-koom/);
  assert.doesNotMatch(context.block, /SONABEL|garba|rentrée/);
  assert.match(context.block, /Orange Money/);
  assert.deepEqual(contextFor(null, seededRandom("ctx"), { country: "BF", key: "foodDining" }), { block: "", used: [] });
});

test("an amount is rewritten whole, and nothing else is touched", () => {
  const every = (text) => Array.from({ length: 60 }, (_, index) => reformatAmount(text, seededRandom(`amount-${index}`)));
  for (const [text, before, value] of [
    ["taxi 2000 FCFA", "taxi ", 2000],
    ["pain 700 francs", "pain ", 700],
    ["seau 2 250 F CFA", "seau ", 2250],
    ["riz 1.5k", "riz ", 1500],
    ["riz 2 500 F", "riz ", 2500],
    ["loyer 25k F", "loyer ", 25000],
    ["peinture chambre 6000 F", "peinture chambre ", 6000],
    ["cadenas chambre 2000", "cadenas chambre ", 2000],
    ["2 femmes 500", "2 femmes ", 500],
    ["taxi 500 frs", "taxi ", 500],
    ["dolo secteur 30, 1 500 F", "dolo secteur 30, ", 1500],
  ]) {
    for (const out of every(text)) {
      const amount = /^(\d[\d\s.]*?)(k?)(?:\s?(?:FCFA|F))?$/i.exec(out.slice(before.length));
      assert.ok(out.startsWith(before) && amount != null, `${text} -> ${out}`);
      assert.equal(Number(amount[1].replace(/\D/g, "")) * (amount[2] ? 1000 : 1), value, `${text} -> ${out}`);
    }
  }
  for (const text of ["gaz 6kg", "gaz 16kg", "don 50 mille", "2 femmes", "riz 50 kg", "remise 50%", "deux calebasses dolo au secteur 2 400f", "sortie au secteur 30",
    "loyer janvier 2026 500", "recharge 70123456 500"]) assert.equal(reformatAmount(text, seededRandom("x")), null, text);
});

test("a price before a length of time keeps its unit whole", () => {
  for (let index = 0; index < 60; index += 1) assert.doesNotMatch(reformatAmount("forfait 1 000 F semaine", seededRandom(`t${index}`)), /(F|FCFA|f|k) F semaine/);
});

test("a row says under which guide it was made", () => {
  assert.equal(guideOf({ text: "a", guide: "2027-01-02.1" }), "2027-01-02.1");
  assert.equal(guideOf({ text: "a", request: "2026-11-01.1|gemini|x" }), "2026-11-01.1");
  assert.equal(guideOf({ text: "a", label: "foodDining" }), "2026-10-16.1");
});
