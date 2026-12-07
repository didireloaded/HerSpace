// On-device reading for receipt photos and voice notes. Nothing here uses the network:
// text comes from Apple Vision (expo-text-extractor), speech from the system recognizer
// with requiresOnDeviceRecognition set (expo-speech-recognition).

export class CaptureUnavailable extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CaptureUnavailable";
  }
}

import { Platform } from "react-native";

// The native modules are loaded lazily so a build without them (Expo Go, web)
// raises CaptureUnavailable instead of crashing when this file is imported.
async function loadTextExtractor(): Promise<typeof import("expo-text-extractor")> {
  try {
    return await import("expo-text-extractor");
  } catch {
    throw new CaptureUnavailable("Text recognition is not available in this build.");
  }
}

async function loadSpeech(): Promise<typeof import("expo-speech-recognition")> {
  try {
    return await import("expo-speech-recognition");
  } catch {
    throw new CaptureUnavailable("Speech recognition is not available in this build.");
  }
}

// Asks for speech recognition permission (the module also asks for the microphone on iOS).
// "unavailable" means this build has no recogniser, which is not a refusal by the user.
export async function requestSpeechPermission(): Promise<"granted" | "denied" | "unavailable"> {
  try {
    const { ExpoSpeechRecognitionModule } = await loadSpeech();
    const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    return result.granted ? "granted" : "denied";
  } catch {
    return "unavailable";
  }
}

export async function recognizeReceiptText(imageUri: string): Promise<string[]> {
  const extractor = await loadTextExtractor();
  if (!extractor.isSupported) {
    throw new CaptureUnavailable("This device cannot read text from images.");
  }
  const lines = await extractor.extractTextFromImage(imageUri);
  return lines.map((line) => line.trim()).filter((line) => line.length > 0);
}

export async function transcribeVoiceNote(audioUri: string, locale: string): Promise<string> {
  // Only the iOS recorder writes the 16 kHz mono WAV this path expects. Android records AAC.
  if (Platform.OS !== "ios") {
    throw new CaptureUnavailable("Voice transcription is only available on iPhone for now.");
  }
  const { ExpoSpeechRecognitionModule } = await loadSpeech();
  let supported = false;
  try {
    supported =
      ExpoSpeechRecognitionModule.isRecognitionAvailable() &&
      ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
  } catch {
    throw new CaptureUnavailable("Speech recognition is not available in this build.");
  }
  if (!supported) {
    throw new CaptureUnavailable("On-device speech recognition is not supported on this device.");
  }

  return new Promise<string>((resolve, reject) => {
    const finals: string[] = [];
    let latest = "";
    const subscriptions: { remove(): void }[] = [];
    const finish = (done: () => void) => {
      for (const sub of subscriptions) sub.remove();
      done();
    };

    subscriptions.push(
      ExpoSpeechRecognitionModule.addListener("result", (event) => {
        const transcript = event.results[0]?.transcript ?? "";
        if (event.isFinal) finals.push(transcript);
        else latest = transcript;
      }),
      ExpoSpeechRecognitionModule.addListener("error", (event) => {
        finish(() => {
          if (event.error === "no-speech") {
            resolve(finals.join(" ").trim());
          } else if (
            event.error === "not-allowed" ||
            event.error === "language-not-supported" ||
            event.error === "service-not-allowed" ||
            event.error === "audio-capture"
          ) {
            reject(new CaptureUnavailable(event.message || event.error));
          } else {
            reject(new Error(event.message || event.error));
          }
        });
      }),
      ExpoSpeechRecognitionModule.addListener("end", () => {
        finish(() => resolve((finals.length > 0 ? finals.join(" ") : latest).trim()));
      }),
    );

    try {
      ExpoSpeechRecognitionModule.start({
        lang: locale,
        interimResults: true,
        requiresOnDeviceRecognition: true,
        audioSource: { uri: audioUri },
      });
    } catch (error) {
      finish(() =>
        reject(new CaptureUnavailable(error instanceof Error ? error.message : "Speech recognition failed to start.")),
      );
    }
  });
}
