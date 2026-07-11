import { fromBuffer } from 'file-type';

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png',
  'application/xml',
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export interface DetectedFile {
  mime: AllowedMimeType;
  ext: string;
}

const EXTENSION_BY_MIME: Record<AllowedMimeType, readonly string[]> = {
  'application/pdf': ['pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'application/xml': ['xml'],
};

// common non-standard aliases sent by browsers/devices, mapped to their canonical type
const MIME_ALIASES: Record<string, string> = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
  'text/xml': 'application/xml',
};

// normalize the client-declared mimetype before comparing it with the detected one:
// lowercase, drop parameters (e.g. "; charset=binary") and resolve common aliases
function normalizeDeclaredMime(mimetype: string): string {
  const base = (mimetype.split(';')[0] ?? '').trim().toLowerCase();
  return MIME_ALIASES[base] ?? base;
}

// file-type works on magic bytes and cannot detect plain-text formats like xml.
// Only files with an explicit xml declaration are accepted (html must not pass).
function sniffXml(buffer: Buffer): DetectedFile | undefined {
  const head = buffer.subarray(0, 256).toString('utf8').replace(/^﻿/, '').trimStart();
  if (head.startsWith('<?xml')) {
    return { mime: 'application/xml', ext: 'xml' };
  }
  return undefined;
}

export async function detectAndValidate(
  buffer: Buffer,
  declared?: { mimetype?: string; filename?: string },
): Promise<DetectedFile> {
  const detected = (await fromBuffer(buffer)) ?? sniffXml(buffer);
  if (!detected) {
    throw new Error('UNSUPPORTED_FILE_TYPE');
  }
  if (!isAllowed(detected.mime)) {
    throw new Error('UNSUPPORTED_FILE_TYPE');
  }
  if (declared?.mimetype && normalizeDeclaredMime(declared.mimetype) !== detected.mime) {
    throw new Error('MIME_MISMATCH');
  }
  if (declared?.filename && !extensionMatches(declared.filename, detected.mime)) {
    throw new Error('MIME_MISMATCH');
  }
  return { mime: detected.mime, ext: detected.ext };
}

function isAllowed(mime: string): mime is AllowedMimeType {
  return (ALLOWED_MIME_TYPES as readonly string[]).includes(mime);
}

function extensionMatches(filename: string, mime: AllowedMimeType): boolean {
  const dot = filename.lastIndexOf('.');
  if (dot < 0) {
    return true;
  }
  const ext = filename.slice(dot + 1).toLowerCase();
  return EXTENSION_BY_MIME[mime].includes(ext);
}
