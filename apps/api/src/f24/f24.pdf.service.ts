import { Injectable } from '@nestjs/common';
import { createElement } from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { F24PdfDocument, type F24PdfData } from '../pdf-react/f24-pdf';

export interface F24PdfBuilding {
  name: string;
  address: string;
  city: string;
  cap: string;
  cf?: string | null;
}

export type { F24PdfData };

@Injectable()
export class F24PdfService {
  async generateBuffer(building: F24PdfBuilding, data: F24PdfData, studioName: string): Promise<Buffer> {
    const element = createElement(F24PdfDocument, { building, data, studioName });
    return renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
  }
}
