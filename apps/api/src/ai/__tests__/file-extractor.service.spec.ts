import { BadRequestException } from '@nestjs/common';

const mockPdfGetText = jest.fn(() => Promise.resolve({ text: 'pdf testo estratto' }));
const mockPdfDestroy = jest.fn(() => Promise.resolve());
const mockMammothExtract = jest.fn((_i?: { buffer: Buffer }) =>
  Promise.resolve({ value: 'docx testo', messages: [] as { message: string }[] }),
);
const mockXlsxRead = jest.fn((_b?: Buffer) => ({ SheetNames: ['Foglio1'], Sheets: { Foglio1: {} } }));
const mockXlsxToCsv = jest.fn((_s?: unknown) => 'col1,col2\n1,2');
const mockSharpMetadata = jest.fn(() => Promise.resolve<{ orientation?: number }>({ orientation: 1 }));
const mockSharpToBuffer = jest.fn(() => Promise.resolve(Buffer.from('rotated')));
const mockPdf2PicBulk = jest.fn(() =>
  Promise.resolve([
    { base64: 'aGVsbG8=', page: 1 },
    { base64: 'd29ybGQ=', page: 2 },
  ]),
);
const mockPdf2PicFromBuffer = jest.fn(() => ({ bulk: mockPdf2PicBulk }));

jest.mock('pdf-parse', () => {
  class PDFParse {
    getText = mockPdfGetText;
    destroy = mockPdfDestroy;
  }
  return { __esModule: true, PDFParse };
});
jest.mock('mammoth', () => ({
  __esModule: true,
  default: { extractRawText: (i: { buffer: Buffer }) => mockMammothExtract(i) },
  extractRawText: (i: { buffer: Buffer }) => mockMammothExtract(i),
}));
jest.mock('xlsx', () => ({
  __esModule: true,
  default: { read: mockXlsxRead, utils: { sheet_to_csv: mockXlsxToCsv } },
  read: mockXlsxRead,
  utils: { sheet_to_csv: mockXlsxToCsv },
}));
jest.mock('sharp', () => {
  const factory = jest.fn(() => ({
    metadata: mockSharpMetadata,
    rotate: () => ({ toBuffer: mockSharpToBuffer }),
    toBuffer: mockSharpToBuffer,
  }));
  return { __esModule: true, default: factory };
});
jest.mock('pdf2pic', () => ({
  __esModule: true,
  default: { fromBuffer: mockPdf2PicFromBuffer },
  fromBuffer: mockPdf2PicFromBuffer,
}));

import { FileExtractorService } from '../file-extractor.service';

describe('FileExtractorService', () => {
  const service = new FileExtractorService();

  beforeEach(() => {
    jest.clearAllMocks();
    mockSharpMetadata.mockResolvedValue({ orientation: 1 });
    mockPdfGetText.mockResolvedValue({ text: 'pdf testo estratto' });
  });

  it('reads plain text directly', async () => {
    const result = await service.extract({
      buffer: Buffer.from('hello world'),
      mimetype: 'text/plain',
      originalname: 'a.txt',
    });
    expect(result).toEqual({ text: 'hello world', warnings: [] });
  });

  it('rejects .doc with UNSUPPORTED_FILE_TYPE', async () => {
    await expect(
      service.extract({
        buffer: Buffer.from(''),
        mimetype: 'application/msword',
        originalname: 'old.doc',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('extracts text from pdf', async () => {
    const result = await service.extract({
      buffer: Buffer.from('%PDF'),
      mimetype: 'application/pdf',
      originalname: 'doc.pdf',
    });
    expect(result.text).toBe('pdf testo estratto');
    expect(result.warnings).toEqual([]);
  });

  it('renders scanned pdf pages as images for ai vision fallback', async () => {
    mockPdfGetText.mockResolvedValueOnce({ text: '   ' });
    const result = await service.extract({
      buffer: Buffer.from('%PDF'),
      mimetype: 'application/pdf',
      originalname: 'scan.pdf',
    });
    expect(result.text).toBe('');
    expect(result.images).toEqual(['data:image/png;base64,aGVsbG8=', 'data:image/png;base64,d29ybGQ=']);
    expect(result.warnings[0]).toMatch(/scannerizzato/);
  });

  it('extracts text from docx via mammoth', async () => {
    const result = await service.extract({
      buffer: Buffer.from('PK'),
      mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      originalname: 'doc.docx',
    });
    expect(result.text).toBe('docx testo');
    expect(mockMammothExtract).toHaveBeenCalled();
  });

  it('extracts xlsx as csv text', async () => {
    const result = await service.extract({
      buffer: Buffer.from('PK'),
      mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      originalname: 'sheet.xlsx',
    });
    expect(result.text).toContain('Foglio1');
    expect(result.text).toContain('col1,col2');
  });

  it('forwards png as data url to ai (no ocr)', async () => {
    const result = await service.extract({
      buffer: Buffer.from('abc'),
      mimetype: 'image/png',
      originalname: 'photo.png',
    });
    expect(result.text).toBe('');
    expect(result.images?.[0]).toMatch(/^data:image\/png;base64,/);
    expect(result.warnings[0]).toMatch(/analisi visiva/);
  });

  it('auto-rotates jpeg with exif orientation and emits warning', async () => {
    mockSharpMetadata.mockResolvedValueOnce({ orientation: 6 });
    const result = await service.extract({
      buffer: Buffer.from(''),
      mimetype: 'image/jpeg',
      originalname: 'rotated.jpg',
    });
    expect(result.warnings.some((w) => /Orientamento immagine corretto/.test(w))).toBe(true);
    expect(mockSharpToBuffer).toHaveBeenCalled();
  });
});
