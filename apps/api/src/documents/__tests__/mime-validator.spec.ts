import { detectAndValidate, ALLOWED_MIME_TYPES } from '../mime-validator';

const PDF_HEADER = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a]);
const PNG_HEADER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00,
  0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89,
]);
const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

describe('mime-validator', () => {
  it('whitelist contains exactly the expected mime types', () => {
    expect([...ALLOWED_MIME_TYPES]).toEqual([
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'image/jpeg',
      'image/png',
      'application/xml',
    ]);
  });

  it('accepts xml files with an xml declaration', async () => {
    const xml = Buffer.from('<?xml version="1.0" encoding="UTF-8"?><FatturaElettronica/>');
    const result = await detectAndValidate(xml, { mimetype: 'text/xml', filename: 'fattura.xml' });
    expect(result.mime).toBe('application/xml');
    expect(result.ext).toBe('xml');
  });

  it('rejects markup without an xml declaration', async () => {
    await expect(detectAndValidate(Buffer.from('<FatturaElettronica/>'))).rejects.toThrow('UNSUPPORTED_FILE_TYPE');
  });

  it('detects pdf magic bytes', async () => {
    const result = await detectAndValidate(PDF_HEADER);
    expect(result.mime).toBe('application/pdf');
    expect(result.ext).toBe('pdf');
  });

  it('detects png magic bytes', async () => {
    const result = await detectAndValidate(PNG_HEADER);
    expect(result.mime).toBe('image/png');
  });

  it('detects jpeg magic bytes', async () => {
    const result = await detectAndValidate(JPEG_HEADER);
    expect(result.mime).toBe('image/jpeg');
  });

  it('rejects buffer with no recognizable magic bytes', async () => {
    await expect(detectAndValidate(Buffer.from('hello world'))).rejects.toThrow('UNSUPPORTED_FILE_TYPE');
  });

  it('rejects an html file pretending to be a pdf', async () => {
    const html = Buffer.from('<!DOCTYPE html><html></html>');
    await expect(detectAndValidate(html)).rejects.toThrow('UNSUPPORTED_FILE_TYPE');
  });

  it('rejects a gif (not in whitelist)', async () => {
    const gif = Buffer.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00]);
    await expect(detectAndValidate(gif)).rejects.toThrow('UNSUPPORTED_FILE_TYPE');
  });

  it('rejects mimetype mismatch declared vs detected', async () => {
    await expect(detectAndValidate(PDF_HEADER, { mimetype: 'image/png' })).rejects.toThrow('MIME_MISMATCH');
  });

  it('rejects filename extension mismatch with detected mime', async () => {
    await expect(detectAndValidate(PDF_HEADER, { filename: 'doc.png' })).rejects.toThrow('MIME_MISMATCH');
  });

  it('accepts coherent declared mimetype and filename', async () => {
    const result = await detectAndValidate(PDF_HEADER, { mimetype: 'application/pdf', filename: 'doc.pdf' });
    expect(result.mime).toBe('application/pdf');
  });

  it('accepts jpg/jpeg as valid jpeg extension', async () => {
    const result = await detectAndValidate(JPEG_HEADER, { filename: 'photo.jpeg' });
    expect(result.mime).toBe('image/jpeg');
  });

  it('accepts the image/jpg alias declared for a real jpeg', async () => {
    const result = await detectAndValidate(JPEG_HEADER, { mimetype: 'image/jpg', filename: 'photo.jpg' });
    expect(result.mime).toBe('image/jpeg');
  });

  it('accepts a declared mimetype with different case', async () => {
    const result = await detectAndValidate(PNG_HEADER, { mimetype: 'IMAGE/PNG' });
    expect(result.mime).toBe('image/png');
  });

  it('accepts a declared mimetype carrying parameters', async () => {
    const result = await detectAndValidate(JPEG_HEADER, { mimetype: 'image/jpeg; charset=binary' });
    expect(result.mime).toBe('image/jpeg');
  });

  it('still rejects a genuinely wrong declared mimetype', async () => {
    await expect(detectAndValidate(JPEG_HEADER, { mimetype: 'application/pdf' })).rejects.toThrow('MIME_MISMATCH');
  });
});
