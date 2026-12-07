import { Directory, File, Paths } from 'expo-file-system'
import * as ImageManipulator from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { Platform } from 'react-native'

// Photos and recordings are copied into the app's private documents folder so they
// survive the picker's temporary cache being cleared. Nothing here is uploaded.
export type MediaFolder = 'garments' | 'originals' | 'journal' | 'audio' | 'beauty' | 'progress' | 'hair' | 'docs' | 'items'

function folder(name: MediaFolder) {
  const dir = new Directory(Paths.document, name)
  if (!dir.exists) dir.create({ intermediates: true })
  return dir
}

export function keepFile(sourceUri: string, id: string, into: MediaFolder = 'garments') {
  if (Platform.OS === 'web') return sourceUri
  const ext = sourceUri.split('?')[0]?.split('.').pop()?.toLowerCase()
  const name = `${id}-${Date.now()}.${ext && ext.length <= 4 ? ext : 'jpg'}`
  const target = new File(folder(into), name)
  new File(sourceUri).copy(target)
  return target.uri
}

export const keepPhoto = keepFile

export function discardPhoto(uri: string) {
  if (!uri || Platform.OS === 'web') return
  try {
    const file = new File(uri)
    if (file.exists) file.delete()
  } catch {
    // A missing file needs no cleanup.
  }
}

export function discardAllMedia() {
  if (Platform.OS === 'web') return
  for (const name of ['garments', 'originals', 'journal', 'audio', 'beauty', 'progress', 'hair', 'docs', 'items'] as const) {
    try {
      const dir = new Directory(Paths.document, name)
      if (dir.exists) dir.delete()
    } catch {
      // Keep going; a folder that can't be removed is reported by the caller's count.
    }
  }
}

export type PickResult =
  | { state: 'picked'; uri: string; width: number; height: number }
  | { state: 'cancelled' }
  | { state: 'denied'; source: 'camera' | 'library' }

// Asks for camera or photo access only when someone taps the button that needs it.
export async function pickImage(source: 'camera' | 'library', square = false): Promise<PickResult> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) return { state: 'denied', source }
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: square,
    aspect: square ? [1, 1] : undefined,
    quality: 0.85,
    exif: false,
  }
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options)
  const asset = result.canceled ? undefined : result.assets[0]
  if (!asset) return { state: 'cancelled' }
  return { state: 'picked', uri: asset.uri, width: asset.width, height: asset.height }
}

export const deniedText = (source: 'camera' | 'library' | 'microphone') =>
  source === 'camera'
    ? 'Camera access is off. You can turn it on for Her Space in Settings, or choose a photo from your library instead.'
    : source === 'library'
      ? 'Photo access is off. You can turn it on for Her Space in Settings, or take a photo instead.'
      : 'Microphone access is off. You can turn it on for Her Space in Settings, or write your entry instead.'

export type Edit = { rotate: number; crop: 'original' | 'square' | 'portrait' }

// Re-encodes the photo with the chosen rotation and crop. Re-encoding drops the original
// file's metadata, including location.
export async function editPhoto(uri: string, edit: Edit) {
  const first = ImageManipulator.ImageManipulator.manipulate(uri)
  if (edit.rotate % 360) first.rotate(edit.rotate)
  const rotated = await first.renderAsync()
  let image = rotated
  if (edit.crop !== 'original') {
    const ratio = edit.crop === 'square' ? 1 : 3 / 4
    const { width, height } = rotated
    const cropWidth = Math.min(width, Math.round(height * ratio))
    const cropHeight = Math.min(height, Math.round(cropWidth / ratio))
    const second = ImageManipulator.ImageManipulator.manipulate(uri)
    if (edit.rotate % 360) second.rotate(edit.rotate)
    second.crop({
      originX: Math.round((width - cropWidth) / 2),
      originY: Math.round((height - cropHeight) / 2),
      width: cropWidth,
      height: cropHeight,
    })
    image = await second.renderAsync()
  }
  const saved = await image.saveAsync({ format: ImageManipulator.SaveFormat.JPEG, compress: 0.8 })
  return saved.uri
}
