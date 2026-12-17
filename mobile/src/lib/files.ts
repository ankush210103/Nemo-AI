import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

export interface PickedPdf {
  uri: string;
  name: string;
  size: number;
}

const MAX_BYTES = 10 * 1024 * 1024;

/** Opens the system picker for a single PDF. Returns null if cancelled. Throws on invalid files. */
export async function pickPdf(): Promise<PickedPdf | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const size = asset.size ?? new File(asset.uri).size ?? 0;
  if (asset.mimeType && asset.mimeType !== 'application/pdf' && !asset.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Please choose a PDF file.');
  }
  if (size > MAX_BYTES) throw new Error('That file is over 10 MB. Try exporting just the last month.');
  return { uri: asset.uri, name: asset.name, size };
}

export async function readBase64(uri: string) {
  return new File(uri).base64();
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
