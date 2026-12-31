// node --test "category/*.test.mjs"
// Runs the real command on a copy in a temporary folder: no key, no network.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { GUIDE_VERSION } from "./labelingGuide.mjs";
import { sha256 } from "./lib.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const jsonl = (rows) => rows.map((row) => `${JSON.stringify(row)}\n`).join("");
const TEXTS = ["taxi 500", "zem pour le marché 300", "bus de Bobo 7 500 F", "essence moto 2000 FCFA"];

function workshop(files) {
  const folder = mkdtempSync(join(tmpdir(), "category-"));
  cpSync(here, folder, { recursive: true, filter: (path) => !path.includes("/category/data") });
  mkdirSync(join(folder, "data/raw"), { recursive: true });
  for (const [name, content] of Object.entries(files)) writeFileSync(join(folder, "data", name), content);
  const env = { ...process.env, CATEGORIZE_GEMINI_API_KEY: "" };
  return { folder, run: (...args) => spawnSync(process.execPath, [join(folder, "generate.mjs"), ...args], { encoding: "utf8", env }) };
}
const sentences = jsonl(TEXTS.map((text) => ({ text, key: "transport", style: "terse", country: "BF", request: `${GUIDE_VERSION}|writer-1|lex|transport|terse|0`, model: "writer-1" })));
const labels = (model) => jsonl(TEXTS.map((text) => ({ text, label: "transport", model, guide: GUIDE_VERSION })));

test("a build without both labels stops, and leaves the dataset as it was", () => {
  const { folder, run } = workshop({ "raw/generated.jsonl": sentences, "raw/labels-a.jsonl": labels("judge-1"), "dataset.jsonl": "before\n" });
  const result = run("--stage", "build");
  assert.notEqual(result.status, 0);
  assert.equal(readFileSync(join(folder, "data/dataset.jsonl"), "utf8"), "before\n");
});

test("the manifest names the models that made the rows, not those of the command", () => {
  const { folder, run } = workshop({ "raw/generated.jsonl": sentences, "raw/labels-a.jsonl": labels("judge-1"), "raw/labels-b.jsonl": labels("judge-2") });
  const result = run("--stage", "build", "--generator", "someone-else");
  assert.equal(result.status, 0, result.stderr);
  const manifest = JSON.parse(readFileSync(join(folder, "data/manifest.json"), "utf8"));
  assert.deepEqual([manifest.generators, manifest.labelers], [["writer-1"], { a: ["judge-1"], b: ["judge-2"] }]);
  assert.equal(manifest.agreed, TEXTS.length);
});

test("a line cut by an interruption does not block the next run", () => {
  const cut = sentences + '{"text":"taxi 9';
  const { run } = workshop({ "raw/generated.jsonl": cut, "raw/labels-a.jsonl": labels("judge-1"), "raw/labels-b.jsonl": labels("judge-2") });
  assert.equal(run("--stage", "build").status, 0);
});

test("a dry run sends nothing and writes nothing, whatever the stage", () => {
  for (const stage of ["generate", "contrast", "label", "build"]) {
    const { folder, run } = workshop({ "raw/generated.jsonl": sentences });
    const result = run("--dry-run", "--stage", stage);
    assert.equal(result.status, 0, `${stage}: ${result.stderr}`);
    assert.doesNotMatch(result.stdout + result.stderr, /HTTP|fetch/);
    assert.ok(!existsSync(join(folder, "data/dataset.jsonl")));
  }
});

test("a request left half written is asked for again", () => {
  const first = workshop({}).run("--dry-run", "--stage", "generate", "--only", "transport").stdout;
  const hash = sha256(readFileSync(join(here, "context/west-africa-lexicon.json"), "utf8")).slice(0, 12);
  const shown = (of) => {
    const rows = [{ of, text: "taxi 500", key: "transport", style: "terse", request: `${GUIDE_VERSION}|gemini-3.8-flash|${hash}|transport|terse|0` }];
    return workshop({ "raw/generated.jsonl": jsonl(rows) }).run("--dry-run", "--stage", "generate", "--only", "transport").stdout;
  };
  assert.equal(shown(2), first);
  assert.notEqual(shown(1), first);
});

test("an unknown stage is refused", () => {
  assert.notEqual(workshop({}).run("--stage", "biuld").status, 0);
});
