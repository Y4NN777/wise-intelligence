# Forecast

Reference · 2026-12-31

Which predictions deserve a small network, and which are better answered by a simple calculation? Tested on invented people.
**Answer today:** the calculations. No network has proven itself. Results: [data and measures](../docs/forecast/data-and-measures.md).

The training on a real person's data is not here. It happens on their phone, in WiseMoney.

| File | Role |
| --- | --- |
| `people.mjs` | invents people and their expenses |
| `route.mjs` | turns a log of events into the data of each prediction |
| `net.mjs` | the small network |
| `talents.mjs` | the seven predictions, each with the calculations it must beat |
| `exam.mjs` | teaches, then examines on people never met |

```bash
node forecast/exam.mjs 40                # a few minutes; the same figures each time
node forecast/exam.mjs 200 --start shared --group "no habits"   # one group, to run several side by side
node --test "forecast/*.test.mjs"
```
