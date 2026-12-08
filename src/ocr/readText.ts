import { extractTextFromImage, isSupported } from 'expo-text-extractor';

/** Whether this device can read text from photos (ML Kit on Android, Vision on iOS). */
export const canReadText: boolean = isSupported;

/**
 * Text blocks found in an image, top to bottom.
 *
 * The native module takes a `content://` URI or a plain file path: the camera's `file://`
 * URIs have to lose their scheme first.
 */
export async function readTextFromImage(uri: string): Promise<string[]> {
  const path = uri.startsWith('file://') ? decodeURI(uri.slice('file://'.length)) : uri;
  return extractTextFromImage(path);
}
