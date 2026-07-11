import { Injectable } from '@nestjs/common';
import { createElement } from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { QuadroAcResponseDto } from '@civicozero/shared';
import { QuadroAcPdfDocument, type QuadroAcPdfData } from '../pdf-react/quadro-ac-pdf';

export function toPdfData(report: QuadroAcResponseDto): QuadroAcPdfData {
  return {
    year: report.year,
    threshold: report.threshold,
    buildings: report.buildings.map((building) => ({
      buildingName: building.buildingName,
      rows: building.rows.map((row) => ({
        supplierName: row.supplierName,
        fiscalId: row.supplierCf ?? row.supplierPiva ?? '',
        total: row.total,
      })),
    })),
  };
}

@Injectable()
export class QuadroAcPdfService {
  async generateBuffer(report: QuadroAcResponseDto, studioName: string): Promise<Buffer> {
    const element = createElement(QuadroAcPdfDocument, { data: toPdfData(report), studioName });
    return renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
  }
}
