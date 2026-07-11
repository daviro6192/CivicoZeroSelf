import { Injectable } from '@nestjs/common';
import { createElement } from 'react';
import { Readable } from 'node:stream';
import { renderToBuffer } from '@react-pdf/renderer';
import { CondominiPdfDocument, type CondominoExportRow } from '../pdf-react/condomini-pdf';

interface BuildingData {
  name: string;
  address: string;
  city: string;
  cap: string;
  cf?: string | null;
}

@Injectable()
export class CondominiPdfService {
  async generate(building: BuildingData, rows: CondominoExportRow[], studioName: string): Promise<Readable> {
    const element = createElement(CondominiPdfDocument, { building, rows, studioName });
    const buffer = await renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
    return Readable.from(buffer);
  }
}
