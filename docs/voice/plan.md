# Voice: the plan

Reference · 2026-12-31

**Goal.** A person says « j'ai payé deux mille cinq cents d'essence » and the phone writes it down, offline, with very few errors.

What the app then does with the sentence is described in WiseMoney, `docs/designs/voice-capture-spec.md`.

## Decided by Y4NN

- Voice must work, with very few errors.
- The model to teach is TinyASR (2026-12-31). Whisper small stays as the comparison.
- The voice never leaves the phone.

## The model

[TinyASR](https://huggingface.co/TelegramMessenger/TinyASR), by Telegram, Apache 2.0.

| | Published by Telegram | To measure here |
| --- | --- | --- |
| Download, French and German pack | 31 MiB | |
| Memory | about 100 MiB | on a cheap phone |
| Wrong words in French | 8.8 % (FLEURS), 13.6 % (Common Voice 17) | on African voices |
| Speed | 39 times faster than the speech, on a Galaxy Z Fold7 | on a cheap phone |

## Steps

| # | Step | Done when |
| --- | --- | --- |
| 1 | **Listen and sort** the open voices | hours, speakers and countries counted; the judging set is fixed on the original of African Accented French. Counted; not fixed yet |
| 2 | **Measure** TinyASR and Whisper small as published | wrong words of both, and their errors on numbers, read one by one |
| 3 | **Try on phones**, a cheap Android and an iPhone | an answer 3 seconds at most after the sentence; otherwise the choice is discussed again |
| 4 | **Record** volunteers in Burkina Faso | a teaching set and a judging set, with no speaker in both |
| 5 | **Teach** TinyASR | it does better than in step 2, on the same judging set |
| 6 | **Shrink and deliver** to WiseMoney | the small file gives the same quality as the taught model |

## How it is judged

- **Wrong amounts:** the one that counts most. « Quinze mille » heard as « cinq mille » is a serious error even if every other word is right.
- **Wrong words:** to compare models.
- **By group:** country, women and men, quiet and noisy. An average can hide a group for whom it fails.

## Known difficulties

- **The French pack** is published only as weights rebuilt from the compressed file. The scripts accept them, but some training parts
  start from zero.
- **The card.** Training asks for an NVIDIA card with CUDA. The development machine has a laptop RTX 4050 whose driver does not answer
  today. The memory needed is to be measured; a rented card may be necessary.
- **Forgetting.** A model taught only on a few voices loses general French. General recordings are mixed in.
- **Mooré and Dioula** are not among its languages.
