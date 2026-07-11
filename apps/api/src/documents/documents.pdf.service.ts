import { Injectable } from '@nestjs/common';
import { createElement } from 'react';
import { Readable } from 'node:stream';
import { renderToBuffer } from '@react-pdf/renderer';
import { type RegistroType } from '@civicozero/shared';
import { RegistroPdfDocument, type RegistroEntry } from '../pdf-react/registro-pdf';

interface BuildingData {
  name: string;
  address: string;
  city: string;
  cap: string;
}

export type { RegistroEntry };

@Injectable()
export class DocumentsPdfService {
  async generate(
    type: RegistroType,
    building: BuildingData,
    rows: RegistroEntry[],
    studioName: string,
  ): Promise<Readable> {
    const element = createElement(RegistroPdfDocument, { type, building, rows, studioName });
    const buffer = await renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
    return Readable.from(buffer);
  }
}
