# wise-intelligence

Where the intelligence of [WiseMoney](https://github.com/Y4NN777/wisemoney) is made: training data, notebooks, models and the
knowledge base.

Started on 2026-12-31. No model has been trained yet.

## Two projects

| Project | Holds | Gives the other |
| --- | --- | --- |
| **WiseMoney** | the app, and all that runs on the phone | nothing: no user data comes here |
| **wise-intelligence** | training data, notebooks, models, knowledge base | finished models with their measures, and an address to search the base |

The model that learns each person's habits is not here: it is trained on their own phone, by WiseMoney.

## Parts

| Part | What it makes | State |
| --- | --- | --- |
| **Voice** | a model that writes down French as it is spoken here | first part: [plan](docs/voice/plan.md), [voices](docs/voice/data.md) |
| **Extraction** | a small model that finds the amount, the thing, the person and the direction of the money in a sentence | after the voice |
| **Knowledge base** | sourced facts on money, read by WiseLearn | [specified in WiseMoney](https://github.com/Y4NN777/wisemoney/blob/main/docs/designs/knowledge-base-spec.md), not started |

## Folders

| Folder | Content | In Git |
| --- | --- | --- |
| `docs/` | plans, data sources, rules | yes |
| `notebooks/voice/` | the voice work, in order | yes, without any voice in their outputs |
| `data/` | datasets and recordings | **never** |
| `models/` | downloaded and trained models | **never** |
| `vendor/` | code of others, such as TinyASR | **never** |

A folder appears when it has something in it.

## Start

```bash
uv sync
uv run jupyter lab
```

The first run of a notebook loads its data from the publisher; the next ones read the cache.

## Rules

1. **Nobody's data by surprise.** Voices come from open datasets or from volunteers who agreed in writing. See
   [data rules](docs/data-rules.md).
2. **Measure before teaching.** Each model is first measured as published, on the same test.
3. **Data comes from its source.** A notebook loads its dataset from the publisher's address; nothing is fetched by hand.
4. **The test stays apart.** No speaker is both in the teaching and the judging sets.
5. **A result can be made again.** It names its data, its code version and its settings.
6. **Only what is proven goes to the app.**

## Still to decide

- The licence of the project. It is public since 2026-12-31; without a licence, nobody may reuse it.
- Whether the category model and the invented people of `tools/forecast/` move here from WiseMoney.
