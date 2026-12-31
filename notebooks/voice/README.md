# Voice notebooks

Reference · 2026-12-31

One notebook per step of the [plan](../../docs/voice/plan.md), read in order. The first is written.

| Notebook | Question it answers |
| --- | --- |
| [`01-listen-and-sort`](01-listen-and-sort.ipynb) | Which voices do we have, and which are kept for judging? |
| `02-measure-as-published` | How well do TinyASR and Whisper small do today on African voices? |
| `03-recordings` | Are our own recordings clean, balanced and complete? |
| `04-teach` | Does teaching TinyASR lower its errors? |
| `05-shrink-and-check` | Is the small file as good as the taught model? |

Speed on phones is measured on the phones, not in a notebook.

## Rules for a notebook

- It starts with its question and ends with its answer, in figures.
- It loads its data itself, from the publisher's address, and checks that it received the right file. `data/` is only its cache.
- It runs from top to bottom without a hand on it.
- Outputs hold tables and charts. Never a voice, never a volunteer's name.
- Code used twice leaves the notebook for a module, with a test.
