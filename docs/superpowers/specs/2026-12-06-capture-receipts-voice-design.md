# Capture receipts and voice notes on the phone: design

Status: approved 2026-12-06 (on-device approach, approach A). Nothing is built or committed.

## Intent

People should not have to type a purchase, a task or a diary line by hand when they have already done it in the moment. A photo of a receipt or a spoken note should become a ready-to-save draft in the right place in Her Space. The user stays in control: nothing is saved without a confirm step.

Why now: money entries are the most tedious part of the app, and the registry already has planned features (SHOP-06, SHOP-07, LIFE-05, WELL-08) that depend on them.

## Goals

- Turn a receipt photo into a purchase draft with shop, date, total, currency and category filled in where readable.
- Turn a voice note into one or more drafts: purchase, task, or diary entry.
- Keep all of it on the phone, working offline.
- Make every draft editable before it is saved.

## Non-goals

- No server model, no cloud OCR, no cloud speech. These are a separate phase 4 decision.
- No automatic saving. No draft reaches the database without a tap.
- No bank or card import.
- No chat assistant in this phase. The chat box described in the request is out of scope here.

## Anti-goals

- Guessing. An amount or date that the parser is not sure of must show as empty or flagged, never as a plausible number.
- Silent edits to existing records.
- Sending photos or audio anywhere.

## Constraints

- Local SQLite (`apps/mobile/src/db.ts`), money as integer minor units with an ISO currency, dates as date keys.
- A purchase without a valid date, amount or currency is skipped, not repaired (existing rule in `db.ts`). Drafts follow the same rule at save time.
- Photos are kept on the phone (`apps/mobile/src/media.ts`). The Documents folder is excluded from iCloud backup by the untracked config plugin `apps/mobile/plugins/withExcludeDocumentsFromBackup.js`, which is not yet committed.
- Microphone is requested only when the user taps record (existing J04 behaviour in `apps/mobile/src/app/record.tsx`).
- Every screen needs loading, empty, error, offline and success states.

## Approaches considered

**A. On-device capture with a rules parser and a confirm step (chosen).** The phone's built-in text recognition reads the receipt. The phone's built-in speech recognition transcribes the note. A parser turns the text into drafts. The user confirms each draft. Works offline, no new data processor, fits the current privacy promise. Cost: messy receipts and loose speech need correcting more often.

**B. Hosted model reads receipts and notes.** Better accuracy on messy input. Rejected for this phase: photos and money data leave the phone, which breaks the current promise, and the decision is listed as phase 4.

**C. Keep manual entry only.** Zero risk, zero help. Rejected: it is the problem the user asked us to solve.

Chosen: A. This is my recommendation. The user has not yet confirmed it.

## Design

### Receipt flow

1. User taps "Scan receipt" on Money & Shopping, or takes a photo from Add.
2. The phone reads the text in the image on device.
3. The parser proposes: shop name, date, total, currency, and a category guess. Each field carries a confidence flag.
4. A confirm screen shows the photo beside the filled form. Low-confidence fields are empty or marked "check this".
5. Save creates one `purchase` record and attaches the photo (SHOP-07). Cancel keeps nothing.

### Voice flow

1. User taps record on the voice journal (J04) and speaks.
2. The phone transcribes the audio on device. The audio file is kept as today.
3. The parser splits the transcript into segments and classifies each as purchase, task, or diary.
4. A draft list shows each segment with its type and parsed fields. The user edits, removes or confirms each one.
5. Confirmed purchases go to Money & Shopping, confirmed tasks to Tasks, and the diary text is saved to the diary entry with its audio.

### Parser rules

- Amounts: a number followed or preceded by a currency word or symbol. Only the first clear amount per segment is used.
- Dates: "today", "yesterday", or a day and month. Otherwise the current day, flagged.
- Purchase verbs: "bought", "spent", "paid", "got". Without one, a segment is a diary line, not a purchase.
- Task verbs: "remind me", "need to", "have to". Otherwise no task.
- Anything the rules do not match goes to the diary, unchanged.

The parser is deterministic and has its own unit tests in `packages/domain`. It never calls a network.

### Data

- Drafts are not stored until confirmed. A draft list may be held in memory and discarded on cancel.
- A confirmed draft writes through the existing `purchase`, task and diary writers. No new table in this phase.
- Each saved purchase records its source (`receipt` or `voice`) so the user can see where it came from. This is a new optional field. Records are stored as JSON rows, so there is no SQL migration; the purchase normaliser defaults old rows to `manual`.

### States

- Loading: "Reading your receipt…" with the photo visible.
- Empty: "Nothing readable in this photo. Enter it yourself or try a closer photo."
- Error: the photo and the typed fields are kept; the user can retry.
- Offline: not an error here, since everything runs on the phone. Only the speech model download, if needed, can fail offline.
- Success: the saved item appears in its list with a short confirmation.

### Permissions

- Camera and photo library: already requested for clothing photos. Copy must say what receipts are used for.
- Microphone and speech recognition: requested only on the first tap of record. If denied, the typed diary still works.

## What is left to the builder

- Which Expo-compatible packages expose the phone's text recognition and on-device speech. This needs a spike on the simulator and a real phone before committing to a package.
- Which languages the on-device speech supports for the target users. Unverified.
- Exact parser patterns, beyond the rules above, and their tests.
- Layout of the confirm and draft screens, to be designed under the unslop UI process before any screen is built.

## My calls (not yet confirmed by you)

- Approach A (on-device, confirm before save) over B and C.
- Drafts are never stored until confirmed.
- The source field (`receipt` or `voice`) is added to purchases.
- The chat assistant is out of scope for this doc.
- No subagent review of this doc was run.

## Open question for you

Approve approach A, or choose B for the hard cases. Until you approve, nothing is built.
