import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { classifyFile, UNSUPPORTED_DOC_MESSAGE } from './ai-mime';

export interface ExtractedFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
}

export interface ExtractResult {
  text: string;
  warnings: string[];
  images?: string[];
}

interface Pdf2PicResult {
  base64?: string;
  page?: number;
}
interface Pdf2PicConverter {
  bulk: (pages: number, options?: { responseType: 'base64' }) => Promise<Pdf2PicResult[]>;
}
interface Pdf2PicLib {
  fromBuffer: (
    buffer: Buffer,
    opts: { density?: number; format?: string; width?: number; height?: number; preserveAspectRatio?: boolean },
  ) => Pdf2PicConverter;
}

const PDF_OCR_MAX_PAGES = 8;
const PDF_OCR_DPI = 150;
const MIN_MEANINGFUL_TEXT_LENGTH = 10;

function hasMeaningfulText(text: string): boolean {
  // pdf-parse emits placeholders like "-- 1 of 9 --" for image-only pages; strip them
  const cleaned = text
    .replace(/--\s*\d+\s*of\s*\d+\s*--/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length >= MIN_MEANINGFUL_TEXT_LENGTH;
}

interface PdfTextResult {
  text: string;
}
interface PdfParseInstance {
  getText: () => Promise<PdfTextResult>;
  destroy: () => Promise<void>;
}
interface PdfParseLib {
  PDFParse: new (opts: { data: Buffer }) => PdfParseInstance;
}

interface MammothResult {
  value: string;
  messages: { message: string }[];
}
interface MammothLib {
  extractRawText: (input: { buffer: Buffer }) => Promise<MammothResult>;
}

interface XlsxLib {
  read: (data: Buffer, opts: { type: string }) => { SheetNames: string[]; Sheets: Record<string, unknown> };
  utils: { sheet_to_csv: (sheet: unknown) => string };
}

interface SharpInstance {
  metadata: () => Promise<{ orientation?: number }>;
  rotate: () => SharpInstance;
  toBuffer: () => Promise<Buffer>;
}
type SharpFactory = (input: Buffer) => SharpInstance;

@Injectable()
export class FileExtractorService {
  private readonly logger = new Logger(FileExtractorService.name);

  async extract(file: ExtractedFile): Promise<ExtractResult> {
    const kind = classifyFile(file.mimetype, file.originalname);
    if (kind === 'unsupported') {
      throw new BadRequestException({
        code: 'UNSUPPORTED_FILE_TYPE',
        message: UNSUPPORTED_DOC_MESSAGE,
      });
    }

    switch (kind) {
      case 'text':
        return { text: file.buffer.toString('utf8'), warnings: [] };
      case 'pdf':
        return this.extractPdf(file.buffer);
      case 'docx':
        return this.extractDocx(file.buffer);
      case 'xlsx':
        return this.extractXlsx(file.buffer);
      case 'image':
        return this.extractImage(file);
    }
  }

  private async extractPdf(buffer: Buffer): Promise<ExtractResult> {
    const lib = (await import('pdf-parse')) as unknown as PdfParseLib;
    const parser = new lib.PDFParse({ data: buffer });
    let text = '';
    try {
      const result = await parser.getText();
      text = result.text.trim();
    } finally {
      await parser.destroy();
    }
    if (hasMeaningfulText(text)) {
      return { text, warnings: [] };
    }
    return this.renderPdfPages(buffer);
  }

  private async renderPdfPages(buffer: Buffer): Promise<ExtractResult> {
    const warnings: string[] = [];
    try {
      const mod = (await import('pdf2pic')) as unknown as { default?: Pdf2PicLib } & Pdf2PicLib;
      const pdf2pic = mod.default ?? mod;
      const converter = pdf2pic.fromBuffer(buffer, {
        density: PDF_OCR_DPI,
        format: 'png',
        width: 1240,
        preserveAspectRatio: true,
      });
      const results = await converter.bulk(-1, { responseType: 'base64' });
      const slice = results.slice(0, PDF_OCR_MAX_PAGES);
      const images = slice
        .map((r) => (r.base64 ? `data:image/png;base64,${r.base64}` : null))
        .filter((s): s is string => s !== null);
      if (images.length === 0) {
        warnings.push('PDF senza testo estraibile e impossibile da renderizzare per analisi visiva.');
        return { text: '', warnings };
      }
      warnings.push(`PDF scannerizzato: ${String(images.length)} pagina/e inviata/e al modello AI per analisi visiva.`);
      if (results.length > PDF_OCR_MAX_PAGES) {
        warnings.push(
          `Documento troncato a ${String(PDF_OCR_MAX_PAGES)} pagine (originale: ${String(results.length)}).`,
        );
      }
      return { text: '', warnings, images };
    } catch (err) {
      this.logger.warn(`pdf2pic render failed: ${err instanceof Error ? err.message : 'unknown'}`);
      warnings.push('PDF non analizzabile: errore nel rendering delle pagine.');
      return { text: '', warnings };
    }
  }

  private async extractDocx(buffer: Buffer): Promise<ExtractResult> {
    const mammothModule = (await import('mammoth')) as unknown as { default?: MammothLib } & MammothLib;
    const mammoth = mammothModule.default ?? mammothModule;
    const result = await mammoth.extractRawText({ buffer });
    const warnings = result.messages.map((m) => m.message).filter((m) => m.length > 0);
    return { text: result.value, warnings };
  }

  private async extractXlsx(buffer: Buffer): Promise<ExtractResult> {
    const xlsxModule = (await import('xlsx')) as unknown as { default?: XlsxLib } & XlsxLib;
    const xlsx = xlsxModule.default ?? xlsxModule;
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    const parts = workbook.SheetNames.map((name) => {
      const sheet = workbook.Sheets[name];
      const csv = xlsx.utils.sheet_to_csv(sheet);
      return `# ${name}\n${csv}`;
    });
    return { text: parts.join('\n\n'), warnings: [] };
  }

  private async extractImage(file: ExtractedFile): Promise<ExtractResult> {
    const warnings: string[] = [];
    const buffer = await this.autoRotateIfNeeded(file, warnings);
    const mime = file.mimetype || 'image/jpeg';
    const dataUrl = `data:${mime};base64,${buffer.toString('base64')}`;
    warnings.push('Immagine inviata al modello AI per analisi visiva diretta.');
    return { text: '', warnings, images: [dataUrl] };
  }

  private async autoRotateIfNeeded(file: ExtractedFile, warnings: string[]): Promise<Buffer> {
    if (file.mimetype !== 'image/jpeg') {
      return file.buffer;
    }
    try {
      const sharpModule = (await import('sharp')) as unknown as { default: SharpFactory };
      const factory = sharpModule.default;
      const meta = await factory(file.buffer).metadata();
      if (meta.orientation && meta.orientation !== 1) {
        warnings.push(`Orientamento immagine corretto automaticamente (EXIF=${String(meta.orientation)}).`);
        return await factory(file.buffer).rotate().toBuffer();
      }
    } catch (err) {
      this.logger.warn(`sharp metadata failed: ${err instanceof Error ? err.message : 'unknown'}`);
    }
    return file.buffer;
  }
}
