import { Injectable } from '@nestjs/common';
import { createElement } from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { IncomeLetterPdfDocument, type IncomeLetterData } from '../pdf-react/income-letter-pdf';

export type { IncomeLetterData };

@Injectable()
export class CondominialIncomePdfService {
  async generateBuffer(data: IncomeLetterData, studioName: string): Promise<Buffer> {
    const element = createElement(IncomeLetterPdfDocument, { data, studioName });
    return renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
  }
}
