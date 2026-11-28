import { describe, expect, it } from 'vitest';
import { MAX_UPLOAD_BYTES, validateUploadMetadata } from '../src/uploads/validation.js';

describe('upload validation', () => {
  it('accepts allowed metadata', () => {
    expect(validateUploadMetadata({ mimetype: 'image/png', filename: 'photo.png', size: 128 })).toBeNull();
  });

  it('rejects oversized and unsupported uploads', () => {
    expect(validateUploadMetadata({ mimetype: 'image/png', size: MAX_UPLOAD_BYTES + 1 })).toContain('exceeds');
    expect(validateUploadMetadata({ mimetype: 'text/html', size: 128 })).toContain('Unsupported');
  });

  it('rejects path traversal filenames', () => {
    expect(validateUploadMetadata({ mimetype: 'text/plain', filename: '../secret.txt', size: 1 })).toContain('path');
  });
});
