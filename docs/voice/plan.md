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

What could stop everything comes first: nobody is recorded before steps 3 and 4 have passed.

| # | Step | Done when |
| --- | --- | --- |
| 1 | **Listen and sort** the open voices | hours, speakers and countries counted; the judging set is fixed on the original of African Accented French. Counted; not fixed yet |
| 2 | **Measure** TinyASR and Whisper small as published | wrong words of both, on the same rules of comparison |
| 3 | **Try one short training** of TinyASR, on open voices | the published weights go through the tools and come back with the same quality; the log says how many weights were loaded; about a hundred steps lower the error on the lessons; the card's memory is known |
| 4 | **Try on phones**, a cheap Android and an iPhone | an answer 3 seconds at most after the sentence; otherwise the choice is discussed again |
| 5 | **Record** volunteers in Burkina Faso, a few first, then more | the [rules for voices](../data-rules.md) are settled; a teaching set and a judging set, with no speaker in both |
| 6 | **Measure again** both published models, on the Burkina judging set | their wrong amounts and wrong words are known before any teaching |
| 7 | **Teach** TinyASR | fewer wrong amounts than in step 6, by more than chance explains, and general French not worse |
| 8 | **Shrink and deliver** to WiseMoney | the small file gives the same quality as the taught model |

## How it is judged

- **Wrong amounts:** the one that counts most. « Quinze mille » heard as « cinq mille » is a serious error even if every other word is right.
  Only the Burkina recordings can measure it: the open voices hold almost no amount.
- **Amounts are compared by value.** « 2500 », « 2 500 » and « deux mille cinq cents » are the same answer.
- **Wrong words:** to compare models, without case, accents or punctuation.
- **By group:** country, women and men, read and free speech, quiet and noisy. An average can hide a group for whom it fails.
- **With its margin,** counted by speaker: ten sentences of one person are not ten people.

**To decide with Y4NN before step 5:** the number of wrong amounts we accept, and how many people and sentences we record.

## Known difficulties

- **The French pack does not train as it is.** Read in Telegram's code on 2026-12-31, not run yet:
  - it is a Zipformer, while `finetune.sh` takes the Zapformer recipe unless told otherwise. A wrong recipe leaves weights out and only
    says so in the log;
  - the Zipformer trainer always asks for English, which the French and German pack does not have, and stops. A small change is needed,
    already present in their other trainer;
  - its French tokenizer folder is named `tok_fr_from_frde`, where the trainer looks for `fr`;
  - the ready-made shrinking script is for Zapformer; Zipformer goes through `export_tzf2.py`;
  - its weights are rebuilt from the compressed file, so some training parts start from zero.
- **The texts we have are not written as it asks.** It wants capitals and punctuation; African Accented French has almost none. Taught as it is,
  the model could lose them.
- **The card.** Training asks for an NVIDIA card with CUDA. The development machine has a laptop RTX 4050 whose driver does not answer
  today. The memory needed is to be measured; a rented card may be necessary.
- **Forgetting.** A model taught only on a few voices loses general French. General recordings are mixed in.
- **Mooré and Dioula** are not among its languages.
