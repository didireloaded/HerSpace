# Final whole-branch review: capture receipts and voice (327f36d..3c11d0b)

Reviewer checks run: `apps/mobile` `npx tsc --noEmit` exit 0. Code read: capture-native.ts, voice-drafts.tsx, receipt.tsx, record.tsx, entry.tsx, purchase.tsx, money/index.tsx, db.ts, model.ts, app.json, and the domain parsers (capture-voice.ts, capture-date.ts, capture-receipt.ts, money.ts). Nothing was run on a simulator or device (NOT RUN).

No Critical findings.

## Important

### 1. Voice: audio is thrown away when a note has no diary segment, or when the draft list is cancelled
- Where: apps/mobile/src/app/record.tsx:802-811 (`onDone` without diary calls `router.back()`; `onCancel` calls `router.back()`); record.tsx:681-684 is the only place audio is kept.
- Spec: design spec line 62, "The audio file is kept as today." Before this branch every recording was kept with an entry.
- Trigger: record "I bought bread for 30, remind me to call mom", Save the two drafts (or tap Cancel). The recording stays only in the cache and is never attached to anything. The Task 8 report states this as intended ("If there are no diary segments, the audio is not kept"), which contradicts the spec. Needs a ruling: change the code or amend the spec.

### 2. Voice: a relative date that the parser does not understand silently becomes today
- Where: packages/domain/src/capture-voice.ts:52-56 with EXPLICIT_DATE at :22; parseCaptureDate (capture-date.ts:56-78) only knows slash dates, "6 Dec", "today", "yesterday".
- Trigger: "I bought a dress last Friday for 450" or "I paid 200 on Monday". parseCaptureDate returns null, EXPLICIT_DATE does not match a weekday or "last week", so `date = today` with no 'date' flag. voice-drafts.tsx:26 prefills the date field with today and no "check this" line, and Save writes the purchase dated today. This is a silent guess from today when date text was spoken, which the Task 4 ruling ("today only when no date text is present") and the binding constraint forbid. Same for ISO or dotted dates spoken/transcribed as "2026-12-05" or "5.12.2026".

## Minor

3. record.tsx:68-75: the AppState listener captures the first render's `finish`, whose `speechOff` is always false. If speech permission was denied and the app goes inactive mid-recording, it calls `transcribe` instead of the speech-off path. It ends in CaptureUnavailable and saves the audio, so no data loss, but the user gets "Saved without transcript" instead of the speech-off message, and an 'inactive' event (Control Center pull) starts transcription in the background, where a generic recogniser error sends the screen to the error phase.
4. record.tsx:681-684: the audio is copied to permanent storage before the entry form's Save. Cancelling the entry form leaves an orphan file. Pre-existing behaviour, now also reached from the diary-draft path.
5. receipt.tsx:159: `keepFile` copies the photo before `save`; if `save` throws, the copy is orphaned. No record is written, so no constraint is broken.
6. record.tsx:752-763: the voice error phase has no Cancel action; leaving needs the back gesture.
7. Deferred plan-mandated behaviour still live: "I bought 3 apples" gives a 3.00 amount with no flag (Task 1 single-candidate rule, ledger Task 4). The amount is visible and editable before Save.

## Checked and clean
- (a) No write before Save: receipt.tsx writes only in FormSheet onSubmit; voice-drafts.tsx writes only in `confirm()`; Cancel on both writes nothing. Saved voice cards leave the list, so a retry cannot duplicate them.
- (b) Money: all amounts go through parseMoneyInput (integer minor units, 2 digits for all five currencies); minorText is string-based. `1 250,00` -> 125000 -> "1250.00" -> 125000. Receipt with no date leaves the field empty with a flag; Save is blocked until a date is entered.
- (c) No fetch or network call in capture code. Speech uses `requiresOnDeviceRecognition: true` and refuses when `supportsOnDeviceRecognition()` is false.
- (e) Android: transcribeVoiceNote throws CaptureUnavailable before loading the recogniser (capture-native.ts:55-57); record.tsx then saves the audio entry.
- (f) tsc exit 0. purchase.tsx keeps `existing?.source ?? 'manual'`; db.ts normalises a missing or bad source to 'manual'.
- (g) Review Focus 1 to 5: covered by the domain tests per the ledger (67/67) and by construction in the UI; runtime NOT RUN. Focus 5: a speech refusal sets speechOff, the audio entry form opens and saves as before; cancelling the draft list writes no records (but see finding 1 on audio).
