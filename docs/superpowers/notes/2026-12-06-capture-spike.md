# Capture spike: on-device recognition (Task 6)

Date: 2026-12-07. Branch feature/capture-receipts-voice.

## Packages chosen

| Need | Package | Version | Engine |
| --- | --- | --- | --- |
| Receipt text | `expo-text-extractor` | 2.0.0 | Apple Vision `VNRecognizeTextRequest` on iOS, ML Kit on Android. Returns one string per observation (line). Exports `isSupported` and `extractTextFromImage(uri)`. |
| Voice note file to text | `expo-speech-recognition` | 58.2.0 | iOS `SFSpeechRecognizer` with `requiresOnDeviceRecognition: true` and `audioSource: { uri }`. On iOS an unavailable on-device locale emits `not-allowed` instead of falling back to the network. |

Why: both are Expo modules (peer deps `expo: *`, `react-native: *`, so no SDK 58 conflict), neither calls a cloud service, and together they cover photo OCR and audio-file transcription. `@react-native-ml-kit/text-recognition` was rejected: it is not an Expo module and its iOS side is Google ML Kit, not Vision. No Expo-native alternative for file transcription was found.

The iOS recogniser accepts 16 kHz 16-bit mono WAV or 16 kHz mono MP3 per the package README. The recording step (Task on voice capture) must produce one of those formats or convert; this is an open issue below.

Config: `expo-speech-recognition` config plugin added to `apps/mobile/app.json` (microphone and speech-recognition usage strings). `expo-text-extractor` needs no plugin. Both are native modules, so a new dev build is required; they will not load in Expo Go.

## Implementation

`apps/mobile/src/capture-native.ts` exports `recognizeReceiptText`, `transcribeVoiceNote` and `CaptureUnavailable`. Native modules are imported lazily, so a build without them throws `CaptureUnavailable` rather than crashing at import. Speech errors `not-allowed`, `language-not-supported`, `service-not-allowed` and `audio-capture` map to `CaptureUnavailable`; `no-speech` resolves to an empty string; others reject as a plain Error. Not imported by any screen yet.

## Checks

| Check | Result | Evidence or reason |
| --- | --- | --- |
| `cd apps/mobile && npx tsc --noEmit` | PASS | exit 0 |
| Module-missing path throws `CaptureUnavailable` (Node, native modules absent) | PASS | Ran the file under `node --experimental-strip-types`: both functions threw `CaptureUnavailable` with the "not available in this build" messages. This is a host check, not a device check. |
| Simulator: receipt text lines returned | NOT RUN | No iPhone 17 Pro simulator exists on this Mac (installed: iPhone 18 Pro, 18 Pro Max, 17, 17e, Air, others). Another session has the iPhone 18 Pro Max booted. The app has no `ios/` folder in this worktree, so the check needs `expo prebuild` plus a full native build and a temporary harness screen. Not forced while another session uses the simulators. |
| Simulator: transcript returned | NOT RUN | Same reason. Also needs a 16 kHz mono WAV made with the tools here and the on-device speech model installed in the simulator. |
| Simulator: unsupported path throws `CaptureUnavailable` on device | NOT RUN | Same reason. Only the Node module-missing path was exercised. |
| Real iPhone: both checks | NOT RUN | No device access from this session. |

## Environment

macOS (Darwin 27.2), Xcode.app present but `xcode-select` points at CommandLineTools, so `xcrun simctl` needs `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`. Expo `~58.1.1`, React Native 0.88.1, pnpm 10.34.9 (hoisted root `node_modules`).

## Open issues

1. Simulator and device checks still need running: prebuild or dev build, a temporary harness, a receipt image and a 16 kHz mono WAV.
2. `expo-audio` default recordings are not 16 kHz mono PCM; the voice task must record with matching options (`sampleRate: 16000`, `numberOfChannels: 1`, linear PCM) or the recogniser may reject the file.
3. `expo-text-extractor` iOS rejects with a generic `err` when the image cannot be decoded; callers should treat a rejection as "could not read" and let the user retry or type manually.
4. `expo-text-extractor` uses default Vision settings (accurate level, no language hints); receipt accuracy on real photos is unmeasured.
5. Simulators may lack the on-device speech model; `supportsOnDeviceRecognition()` may be false there, which would legitimately give `CaptureUnavailable`.
