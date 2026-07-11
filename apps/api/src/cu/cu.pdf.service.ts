import { Injectable } from '@nestjs/common';
import { createElement } from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { CuPdfDocument, type CuPdfData } from '../pdf-react/cu-pdf';

export type { CuPdfData };

@Injectable()
export class CuPdfService {
  async generateBuffer(data: CuPdfData, studioName: string): Promise<Buffer> {
    const element = createElement(CuPdfDocument, { data, studioName });
    return renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
  }
}
