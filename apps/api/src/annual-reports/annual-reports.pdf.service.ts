import { Injectable } from '@nestjs/common';
import { createElement } from 'react';
import { Readable } from 'node:stream';
import { renderToBuffer } from '@react-pdf/renderer';
import { AnnualReportPdfDocument, type AnnualReportData } from '../pdf-react/annual-report-pdf';

interface BuildingData {
  name: string;
  address: string;
  city: string;
  cap: string;
}

@Injectable()
export class AnnualReportPdfService {
  async generate(building: BuildingData, report: AnnualReportData, studioName: string): Promise<Readable> {
    const element = createElement(AnnualReportPdfDocument, { building, report, studioName });
    const buffer = await renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
    return Readable.from(buffer);
  }
}
