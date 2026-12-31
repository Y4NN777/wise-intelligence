# Category

Reference · 2026-12-31

Sentences to teach a small model that suggests the category of an expense, on the phone. Decided in WiseMoney,
[ADR-0015](https://github.com/Y4NN777/wisemoney/blob/main/docs/adr/0015-category-suggestion-by-a-distilled-on-device-model.md). The model is not built.

| File | Role |
| --- | --- |
| `generate.mjs` | asks large models to write sentences, has two others label them blindly, keeps those on which all three agree |
| `labelingGuide.mjs` | what each category covers. **To be confirmed by Y4NN** before the full run |
| `context/west-africa-lexicon.json` | local words, brands and dishes, with their sources |
| `data/` | what the models answered. Never in Git |

**State:** 1,072 sentences written by `gemini-3.8-flash`, 80 labelled once. They cover 6 classes out of 19; the other 13 have none. No dataset
built yet.

**Before going on, to be decided by Y4NN.** The [Gemini API terms](https://ai.google.dev/gemini-api/terms) (effective 2026-03-23) forbid using the service to
develop models that compete with it, and the [Google APIs terms](https://developers.google.com/terms) forbid permanent copies of what it returns unless the owner or the
law allows it. A small category model does not look like a competitor, but this is our reading. A model run on our own machine avoids
the question.

```bash
node category/generate.mjs --dry-run     # shows a request, sends and writes nothing
node --test "category/*.test.mjs"
```

- A run needs `CATEGORIZE_GEMINI_API_KEY` in the environment. It is never written to a file. A run that stops is started again
  with the same command, and goes on from there.
- Each sentence keeps its model, date, seed and guide version. Those of 2026-10 have no date nor seed. A new version of the guide
  starts from zero: earlier sentences and labels stay in the files, unused.
- The test part of the dataset is drawn from generated sentences. It is a synthetic test: ADR-0015 also asks for one written by people.
- **Do not reformat the lexicon.** Its fingerprint is part of the name of each request: one changed byte, and the sentences are asked for again.
  WiseMoney keeps a copy for the test sentences of its quick line.
