# The personal forecast: how the data was chosen, and what was measured

| Field    | Value |
| -------- | ----- |
| Date     | 2026-12-28 |
| Diátaxis | Explanation |
| Status   | Background. What will be built is in WiseMoney, [`wise-learning-spec.md`](https://github.com/Y4NN777/wisemoney/blob/main/docs/designs/wise-learning-spec.md), which wins when the two disagree |
| Owner    | Y4NN |
| Builds on | WiseMoney: [`INTELLIGENCE.md`](https://github.com/Y4NN777/wisemoney/blob/main/docs/INTELLIGENCE.md) (guidance needs a layer without a provider key), [`CONTRACT.md`](https://github.com/Y4NN777/wisemoney/blob/main/docs/CONTRACT.md) INV-EVT-01/02, INV-EGR-01/02. The ADRs named here are WiseMoney's |

## Three kinds of money

Only the second one is learned. Mixing them is the first way to get this wrong: a model that sees the
rent as spending learns the rent, and the forecast then counts it twice.

| Kind | Where it is in the log | Treatment |
| --- | --- | --- |
| **Known** | `recurring_item_*`; transactions tagged `recurring`; `planned_expense_*` and the transaction it names; `debt_credit_*` with a due date | added on its date, never learned |
| **Everyday** | every other `transaction_created` with direction `expense` | the target |
| **Exceptional** | everyday spending the person marked exceptional | left out of the lessons, kept in the balance |

Left out: `transfer_created` between own accounts and `goal_contribution` (the money is still theirs).

Two gaps in today's data:

- the quick line can save a transfer or a deposit as an expense (ADR-0017, proposed). The model would
  learn that as spending, so **ADR-0017 comes first**;
- settling a debt does not name the transaction that paid it, so a repayment entered by hand looks like
  everyday spending.

## The daily table

Its columns are in `wise-learning-spec.md`, "The daily table". It is a projection, like the snapshot: rebuilt at unlock, held in
memory, never stored (INV-EVT-02). Two choices behind it need explaining.

### An empty day is not a zero

The log says what was spent, never "nothing today". An empty day is either a day without spending or a
forgotten one, and the two teach opposite things. Diary studies find that people note less as the weeks
pass [4], so this gets worse with time, not better.

- `unknown` days are left out of the lessons, of the exams and of the usual day.
- One question settles it: "Rien dépensé ?", one tap.
- Counting only the days with an entry would drop the true zeros and make the forecast too high. The
  question is therefore part of the model's data, not a detail of the interface.
- An entry forgotten on a day that has others cannot be seen. A balance correction
  (`account_opening_balance_corrected`) shows that money went unrecorded, and how much, but not when.

### Two clocks

A transaction has the date it happened (`occurredAt`) and the date it was written (the event's
`timestamp`). A forecast made on Monday may only use what was written by Monday; otherwise the exam is
graded with answers the model has already seen. This is point-in-time correctness [5], and the log gives
it for free: replay the events up to that moment.

- A day closes three days after it ends. Late entries are normal; before that the day is neither
  learned from nor graded. Three is a guess, to be set from real use.
- Edits and deletions arrive as later events, so they correct future lessons and leave past exams alone.
- A recurring payment confirmed for a past date takes that date as its `timestamp`, so its real entry
  time is lost. It is known money, so the model is not affected.

## The lesson of prediction 3

One lesson is one closed day: twelve numbers and one answer. This is the design. `forecast/` tries a simpler one: ten numbers, without the
two for the next pay, a usual day taken from the known days among the last 28, and no waiting for late entries.

| Numbers | What |
| --- | --- |
| 7 | the weekday |
| 2 | just after the pay (fades in a few days, fades in a week or so) |
| 2 | just before the next pay |
| 1 | position between the two pays |
| answer | `everyday` divided by the usual day, the mean of the last 28 known days |

- **Why divide.** The shape of the week is shared by someone who spends 1,000 a day and someone who
  spends 10,000. BBVA scales each customer's series the same way before learning [1].
- **Why the pay.** Studies of finance-app data report a sharp rise in spending on pay day [2]. They cover
  richer countries with regular pay; whether it holds here is to be checked.
- **Never given to any network:** notes, merchants, names, places, account names. Categories go to 1 and 2 only.
- **Later:** Ramadan, Tabaski, the return to school. They come once a year, so one person's history
  cannot teach them; only a shared starting point or a known date can.

## What was measured

### The seven predictions, against fair opponents

Measured again on 2026-12-31, after a review showed that the first exam favoured the networks. Invented people, 26 weeks, starting
from a shared point. Code and tests: `forecast/` (`node forecast/exam.mjs 200 --start shared`, then `--from 3001`). Share of people for
whom the network was ready **at least once**, in two groups of 200:

| # | Notes everything (17 a week) | Notes 60 % (10 a week) | Notes 25 % (4 a week) | No habits |
| --- | --- | --- | --- | --- |
| 1 next | 19 and 14 % | 16 and 12 % | 24 and 17 % | 0 and 0 % |
| 2 comes back | 12 and 8 % | 2 and 2 % | 2 and 1 % | 0 and 0 % |
| 3 until the pay | 0 and 0 % | 0 and 0 % | 0 and 0 % | 0 and 0 % |
| 4 budget | 8 and 12 % | 8 and 13 % | 10 and 10 % | 11 and 13 % |
| 5 money coming in | 0 and 1 % | 0 and 0 % | 0 and 0 % | 1 and 0 % |
| 6 unusual | 16 and 11 % | 5 and 4 % | 0 and 3 % | 10 and 7 % |
| 7 forgotten | 5 and 2 % | 1 and 1 % | 1 and 2 % | 1 and 1 % |

- **No network has proven itself.** The calculations answer the seven predictions.
- **3 loses to a mean by weekday.** Against the flat mean of the first exam, it seemed ready for half of the people.
- **1 is the closest.** Its first guess is right 79 % of the time, against 72 % for the slots of the first exam. A calculation that knows the near
  hours, and that a category is seldom bought twice a day, takes back most of its lead. Invented people never buy twice a day in
  the same category: real ones do, so this opponent may be too strong here. It also
  knows every purchase of the day so far, where the network knows only the last one.
- **2 is ready for few.** The first exam let it read the purchases of the week it was graded on.
- **Ready does not last.** At week 26, 1 is still ready for 11 and 9 % of those who note everything, 2 for 5 and 3 %.
- **4 and 6 are not dependable.** 4 passes as often for people without habits, and 6 does for 7 to 10 % of them.
- **7 almost never passes** since its calculation also knows whether the day before was written, as the network does.
- **From nothing,** 1, 2 and 3 are ready for nobody.
- **5 is a range.** The usual one held the real week 80 % of the time.
- This says which question a network answers better. It does not say which data helps the learning: the invented people spend
  without looking at their income or their budgets.

What changed in the exam:

| | First exam | Now |
| --- | --- | --- |
| Opponents of 1 | four slots of the day | also near hours, and near hours with repeats; it must beat all three |
| Opponents of 2 | share by weekday | also the overall share |
| Opponents of 3 | flat mean | also the mean by weekday |
| Opponents of 7 | one share for every day | also the share after a day like the day before |
| Answers of 2 | updated during the week | all given before the week starts |
| Lead asked for | 2.5 standard errors: 8.5 % of networks without merit passed in 26 weeks | 3.5: 2 %, both when weekly leads follow a bell curve |
| People | 40 | 200, twice |

### Prediction 3 alone: the starting point and the forgotten days

100 invented people of each kind, one year each, none used for tuning. "Ready" follows the first, looser rule, against
a flat mean only.

**The code of this table was not kept.** It cannot be made again from this repository: take it as an indication until it is measured
again.

| Starting point and data | Paid monthly: ready at 3 / 6 / 12 months | Paid weekly | No rhythm (should stay at 0) |
| --- | --- | --- | --- |
| From nothing | 3 / 15 / 64 % | 22 / 62 / 87 % | 0 / 0 / 1 % |
| **From a shared starting point** | **40 / 59 / 85 %** | **55 / 75 / 91 %** | 0 / 0 / 0 % |
| From nothing, 1 day in 5 forgotten and read as zero | 2 / 6 / 39 % | 11 / 45 / 79 % | 0 / 0 / 1 % |
| From nothing, the same days marked unknown | 2 / 8 / 57 % | 10 / 52 / 78 % | 0 / 0 / 1 % |

- Forgotten days read as zero make the forecast **20 to 25 % too low**. Marked unknown, the error of
  the total stays within 2 %.
- The starting point was learned from 240 other invented people, then adjusted by each person's days. It is
  frozen in the app; no user's data goes into it (ADR-0015 has the same rule).
- **Limit.** The same program invented the people who taught the starting point and those who tested it,
  and it was written with a pay effect in it. The real gain will be smaller. These numbers compare
  choices; they do not promise a result.

## Sources

Read in part: 1 (method and data sections), 3 (abstract and conclusion). The others were read as search
summaries or catalogue pages only, and must be read before the ADR relies on them.

1. Brando et al., BBVA, 2018, *Uncertainty Modelling in Deep Networks: Forecasting Short and Noisy Series*: https://arxiv.org/abs/1807.09011
2. Olafsson and Pagel, *The Liquid Hand-to-Mouth*, citing Gelman et al. 2014: https://files.consumerfinance.gov/f/documents/Panel_1_A_Michaela_Pagel.pdf
3. *Mean-Based Error Measures for Intermittent Demand Forecasting*: https://arxiv.org/abs/1310.5663
4. Payment diary study, Germany: https://surveyinsights.org/?p=4563
5. Microsoft, point-in-time joins: https://learn.microsoft.com/en-us/azure/machine-learning/offline-retrieval-point-in-time-join-concepts
