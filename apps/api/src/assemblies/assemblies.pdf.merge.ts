import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface AttachmentInput {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg']);
const PAGE_MARGIN = 40;
const PAGE_TITLE_FONT_SIZE = 14;

async function appendCoverPage(merged: PDFDocument, title: string): Promise<void> {
  const page = merged.addPage();
  const font = await merged.embedFont(StandardFonts.HelveticaBold);
  const { width, height } = page.getSize();
  page.drawText(title, {
    x: PAGE_MARGIN,
    y: height - PAGE_MARGIN - PAGE_TITLE_FONT_SIZE,
    size: PAGE_TITLE_FONT_SIZE,
    font,
    color: rgb(0.1, 0.1, 0.1),
    maxWidth: width - PAGE_MARGIN * 2,
  });
}

async function appendPdf(merged: PDFDocument, attachment: AttachmentInput): Promise<void> {
  const source = await PDFDocument.load(attachment.buffer, { ignoreEncryption: true });
  const pages = await merged.copyPages(source, source.getPageIndices());
  for (const p of pages) {
    merged.addPage(p);
  }
}

async function appendImage(merged: PDFDocument, attachment: AttachmentInput): Promise<void> {
  const image =
    attachment.mimeType === 'image/png'
      ? await merged.embedPng(attachment.buffer)
      : await merged.embedJpg(attachment.buffer);
  const page = merged.addPage();
  const { width, height } = page.getSize();
  const maxWidth = width - PAGE_MARGIN * 2;
  const maxHeight = height - PAGE_MARGIN * 2;
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  page.drawImage(image, {
    x: (width - drawWidth) / 2,
    y: (height - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight,
  });
}

async function appendAttachment(merged: PDFDocument, attachment: AttachmentInput): Promise<boolean> {
  if (attachment.mimeType === 'application/pdf') {
    await appendPdf(merged, attachment);
    return true;
  }
  if (IMAGE_MIMES.has(attachment.mimeType)) {
    await appendImage(merged, attachment);
    return true;
  }
  return false;
}

export async function mergePdfWithAttachments(basePdf: Buffer, attachments: AttachmentInput[]): Promise<Buffer> {
  if (attachments.length === 0) {
    return basePdf;
  }
  const merged = await PDFDocument.load(basePdf);
  for (const attachment of attachments) {
    try {
      await appendCoverPage(merged, `Allegato: ${attachment.name}`);
      const appended = await appendAttachment(merged, attachment);
      if (!appended) {
        merged.removePage(merged.getPageCount() - 1);
      }
    } catch {
      const lastIndex = merged.getPageCount() - 1;
      if (lastIndex >= 0) {
        merged.removePage(lastIndex);
      }
    }
  }
  const bytes = await merged.save();
  return Buffer.from(bytes);
}
