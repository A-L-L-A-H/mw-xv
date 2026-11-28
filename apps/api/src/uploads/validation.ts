export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const ALLOWED_UPLOAD_TYPES = new Set([
  'application/octet-stream', 'application/pdf', 'application/json', 'application/zip',
  'text/plain', 'text/csv', 'image/gif', 'image/jpeg', 'image/png', 'image/webp',
]);

export interface UploadMetadata {
  readonly mimetype?: string;
  readonly filename?: string;
  readonly size: number;
}

export function validateUploadMetadata(metadata: UploadMetadata): string | null {
  if (!Number.isSafeInteger(metadata.size) || metadata.size < 0) return 'Upload size must be a non-negative integer';
  if (metadata.size > MAX_UPLOAD_BYTES) return `Upload exceeds ${MAX_UPLOAD_BYTES} bytes`;
  const mimeType = metadata.mimetype?.split(';')[0]?.trim().toLowerCase();
  if (mimeType && !ALLOWED_UPLOAD_TYPES.has(mimeType)) return `Unsupported upload type: ${mimeType}`;
  if (metadata.filename && metadata.filename.split(/[\\/]/u).length > 1) return 'Upload filename must not contain path separators';
  return null;
}
