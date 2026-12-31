# Voices to teach the French model

Reference · 2026-12-31

What exists to teach TinyASR the French spoken in West Africa. Read from the publishers' pages, then measured in
`notebooks/voice/01-listen-and-sort.ipynb` for the three marked "measured".

## Usable

| Set | What it holds | Licence | Use |
| --- | --- | --- | --- |
| [African Accented French](https://www.openslr.org/57/), measured | 22 h announced; the copy we load has 13.4 h. Cameroon, Chad, Congo, Gabon, Niger. Proverbs and military phrases | Apache 2.0 | teach, and judge with our own set: its test part repeats people and sentences of its training part |
| [Common Voice, French](https://commonvoice.mozilla.org), version 22 measured, in a [copy made by someone else](https://huggingface.co/datasets/fsicoli/common_voice_22_0) | 762,418 validated clips, accent declared by the speaker | CC0 | the few African voices, and general French so that the model does not forget it |
| [MInDS-14, French](https://huggingface.co/datasets/PolyAI/minds14), measured | 539 calls to a bank, telephone sound, accents not stated | CC BY 4.0 | sentences on money, to judge rather than to teach |

**The copy of African Accented French** (`gigant/african_accented_french`) was made by someone else. Its script skips the files named
"answers"; 341 clips of conversation, 0.7 h, are still in it. 44 recordings are there twice. The original must be loaded before the judging set is fixed.

In Common Voice 22, 1,352 clips out of 762,418 declare a West African accent, from 43 people. 1,009 of them come from 6 people in Benin. Burkina
Faso has 5 clips, from one person. The page of version 27 was removed from Mozilla's site (seen on 2026-12-31).

## To settle first

[West African Virtual Assistant](https://openslr.org/106/): 10,083 short recordings, 49 speakers, in French, Maninka, Pular and Susu; 243 MiB. Its licence, CC BY-SA 4.0, asks
that what is made from it be shared the same way. Whether a model taught on it must be is not settled, so it is not used for now.

## To ask for

| Set | What it holds | Obstacle |
| --- | --- | --- |
| [Eyaa-Tom, Umbaji](https://huggingface.co/datasets/Umbaji/Eyaa-Tom) | Togolese languages and Togolese-accented French, finance among its subjects | CC BY-NC, full access on request |
| [PFC](https://www.projet-pfc.net/) | surveys of spoken French in many countries | no new account during its renovation; its West African part was not confirmed |
| Ouagadougou corpus, in the [inventory of oral corpora](https://shs.hal.science/halshs-01668212) | 8 recordings, 8 h, transcribed | access not stated |
| [Dioula digits, Burkina Faso](https://huggingface.co/datasets/madoss/faso-speech-dioula-digits) | numbers said in Dioula, CC BY 4.0. Not French: for a later Dioula model | access on request |
| [Le français à Abidjan](https://cocoon.huma-num.fr/exist/crdo/meta/cocoon-dfa4add0-6a0c-4c62-a4ad-d06a0c4c622d) | 110 recordings of 1997, 2 h with ordinary spelling | page did not answer; terms to read |

## Not kept

- WorldSpeech, `fr_ci` (11.9 h) and `fr_cd` (28 h): the first holds hearings of the International Criminal Court, the second mostly so. The
  country names the case, not the speaker. Commercial use is forbidden.
- `Alwaly/wolof_french_asr` and `Alwaly/multilingual-wolof-french-asr`: no licence and no source stated.
- Kunkado, RobotsMali (160 h of Malian radio): in Bambara, with some French words. Useful for a later Bambara model.
- Youplo (3,466 h, Lingala and French): not licensed for redistribution, no transcripts.
- Spirelight (1,071 h): sold, machine transcripts, mostly Algeria, Madagascar, Morocco, Rwanda and Benin.
- Silencio: non-commercial samples of a few dozen clips.
- `GuyPatrick/Dataset_francais_ivoirien`: empty.
- CFPR: 5 sub-Saharan speakers out of 186.

## What is missing everywhere

- Voices from Burkina Faso, in a set that is open today.
- Sentences with amounts of money, mobile money and market words. This is what the app hears most.

Only our own recordings fill these two gaps.

## What teaching needs

- Linux, an NVIDIA card with CUDA, PyTorch, k2 and icefall. The scripts advise starting at 600 seconds of sound per batch, without
  stating the card's memory.
- Sound in mono at 16 kHz, with its exact text. General French is mixed in, so that the model does not forget it.
- No speaker is both in the teaching and the judging sets.

## Credits owed

A published result names its sets: African Accented French (Apache 2.0) and MInDS-14 (PolyAI, CC BY 4.0). The TinyASR licence, Apache 2.0, travels with any
model made from it.
