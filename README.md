# wise-intelligence

Where the intelligence of [WiseMoney](https://github.com/Y4NN777/wisemoney) is made: training data, notebooks, models and the
knowledge base.

Started on 2026-12-31. No model has been trained yet.

## Two projects

| Project | Holds | Gives the other |
| --- | --- | --- |
| **WiseMoney** | the app, and all that runs on the phone | no user data is kept here or used to teach. A question typed in WiseLearn will pass through the knowledge base, unsaved |
| **wise-intelligence** | training data, notebooks, models, knowledge base | finished models with their measures, and an address to search the base |

Each person's habits are learned on their own phone, by WiseMoney. Here, that learning is only tried on invented people.

## Parts

| Part | What it makes | State |
| --- | --- | --- |
| **Voice** | a model that writes down French as it is spoken here | under way: [plan](docs/voice/plan.md), [voices](docs/voice/data.md), [notebooks](notebooks/voice/README.md) |
| **Extraction** | a small model that finds the amount, the thing, the person and the direction of the money in a sentence | after the voice |
| **Category** | a small model that suggests the category of an expense | [sentences being written](category/README.md), no model |
| **Forecast** | the choice of what Wise learns, tried on invented people | [measured](docs/forecast/data-and-measures.md): the calculations win today; [code](forecast/README.md) |
| **Knowledge base** | sourced facts on money, read by WiseLearn | [specified](docs/knowledge-base/spec.md), to be accepted, not started |

How the parts serve the app: [the overview](https://github.com/Y4NN777/wisemoney/blob/main/docs/designs/intelligence-overview.md), in WiseMoney.

## Folders

| Folder | Content | In Git |
| --- | --- | --- |
| `docs/` | plans, data sources, measures, rules | yes |
| `notebooks/voice/` | the voice work, in order | yes, without any voice in their outputs |
| `category/`, `forecast/` | their code and tests | yes, except `category/data/` |
| `data/`, `models/`, `vendor/` | datasets and recordings, models, code of others | **never** |

A folder appears when it has something in it.

## Start

```bash
uv sync
uv run jupyter lab                                              # notebooks
node --test "category/*.test.mjs" "forecast/*.test.mjs"         # tests, Node 24, nothing to install
```

The first run of a notebook loads its data; the next ones read the cache.

## Rules

1. **Nobody's data by surprise.** Voices come from open datasets or from volunteers who agreed in writing. See
   [data rules](docs/data-rules.md).
2. **Measure before teaching.** Each model is first measured as published, on the same test.
3. **Data comes from its source.** A notebook loads its dataset itself, at a fixed version; nothing is fetched by hand. A copy made by
   someone else is named as such, and compared with the original.
4. **The test stays apart.** No speaker is both in the teaching and the judging sets.
5. **A result can be made again.** It names its data, its code version and its settings.
6. **Only what is proven goes to the app.**

## Still to decide

- The licence of the project. It is public since 2026-12-31; without a licence, nobody may reuse it.
