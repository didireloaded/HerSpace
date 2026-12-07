# Task 8 report: voice draft list

Status: DONE_WITH_CONCERNS

Files: apps/mobile/src/app/record.tsx, apps/mobile/src/voice-drafts.tsx (new), apps/mobile/src/capture-native.ts (added requestSpeechPermission), apps/mobile/src/app/entry.tsx (accepts a `body` param so diary text reaches the entry form).

Exit codes: `npx tsc --noEmit` 0. Domain tests 0 (67 pass, 0 fail).

## Recording format

iOS: 16 kHz, mono, linear PCM 16-bit, `.wav`, set through expo-audio's `sampleRate`, `numberOfChannels`, `ios.outputFormat: IOSOutputFormat.LINEARPCM`. Android: MediaRecorder cannot write WAV, so it records AAC `.m4a` at 16 kHz mono. The Android file is not in the format the spike README lists, but Android is not a supported transcription target in this app (Apple Vision, SFSpeechRecognizer). Device check of the produced file: NOT RUN.

## States

| State | Result | Evidence |
| --- | --- | --- |
| Loading ("Listening back to your note…") | NOT RUN | Implemented; typecheck only |
| Empty (no segments, fall back to audio entry) | NOT RUN | Implemented; typecheck only |
| Error (audio kept, retry, or keep audio and write) | NOT RUN | Implemented; typecheck only |
| Unsupported (CaptureUnavailable, "Saved without transcript") | NOT RUN | Implemented; web preview not started, needs mic and a running dev server |
| Success (notify) | NOT RUN | Implemented; typecheck only |
| Speech permission denied (Notice, typed diary path) | NOT RUN | Implemented; typecheck only |
| Draft cards: edit, remove, date "check this" | NOT RUN | Implemented; typecheck only |
| Cancel writes nothing | NOT RUN | By construction: no write before Save |

## Behaviour

- Purchases and tasks are written only on Save. Purchases require amount and date or Save is blocked with a message. Saved cards leave the list so a retry cannot duplicate them.
- Diary segments are joined and passed to the existing entry form with the audio, which saves as it does today. If there are no diary segments, the audio is not kept.
- Audio is copied to permanent storage only when it goes into a diary entry.

## Concerns

1. Nothing was run on a simulator or device; all states are unverified at runtime.
2. Currency (NAD) and locale (en-US) are constants; the app has no profile currency or locale setting.
3. The default-quality WAV is about 1.9 MB per minute.
4. `requestSpeechPermission` returns "unavailable" on any error, including a build without the module; the record screen treats that as no refusal.
5. Saving a task from voice uses category "", priority normal, no reminder.
