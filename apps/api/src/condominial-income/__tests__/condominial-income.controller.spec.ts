jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { NotFoundException } from '@nestjs/common';
import { CondominialIncomeController } from '../condominial-income.controller';
import { Request } from 'express';

const CONTEXT = {
  building: { id: 'b1', name: 'QA Olimpo', cf: null, studioName: 'Studio Rossi' },
  totalIncome: 1200,
  rows: [
    {
      unitId: 'u1',
      unitNumber: 'A1',
      condominoName: 'Mario Rossi',
      hasEmail: true,
      email: 'mario@example.com',
      millesimi: 600,
      quota: 720,
      taxable: true,
    },
    { unitId: 'u2', unitNumber: 'A2', condominoName: '', hasEmail: false, millesimi: 400, quota: 480, taxable: true },
  ],
};

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('CondominialIncomeController', () => {
  let controller: CondominialIncomeController;
  let incomeService: Record<string, jest.Mock>;
  let sendService: Record<string, jest.Mock>;

  beforeEach(() => {
    incomeService = {
      getSummary: jest.fn(() => Promise.resolve({ buildingId: 'b1' })),
      getLetterContext: jest.fn(() => Promise.resolve(CONTEXT)),
    };
    sendService = { sendAll: jest.fn(() => Promise.resolve({ sent: 1, skipped: 0 })) };
    const pdfService = { generateBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))) };
    controller = new CondominialIncomeController(incomeService as never, pdfService as never, sendService as never);
  });

  it('summary and send forward the studio id', async () => {
    await controller.summary(makeReq(), { buildingId: 'b1', year: 2026 });
    expect(incomeService.getSummary).toHaveBeenCalledWith('st1', { buildingId: 'b1', year: 2026 });
    await controller.send(makeReq(), { buildingId: 'b1', year: 2026 });
    expect(sendService.sendAll).toHaveBeenCalledWith('st1', { buildingId: 'b1', year: 2026 });
  });

  it('streams the letter pdf as attachment', async () => {
    const res = {
      setHeader: jest.fn(),
      on: jest.fn(),
      once: jest.fn(),
      emit: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };
    await controller.letter(makeReq(), { buildingId: 'b1', year: 2026, unitId: 'u1' }, res as never);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'application/pdf');
    expect(res.setHeader).toHaveBeenCalledWith('Content-Disposition', 'attachment; filename="redditi-2026-A1.pdf"');
  });

  it('rejects letters for units without a main condomino', async () => {
    const res = { setHeader: jest.fn() };
    await expect(
      controller.letter(makeReq(), { buildingId: 'b1', year: 2026, unitId: 'u2' }, res as never),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws when no studio associated', async () => {
    await expect(controller.summary(makeReq(null), { buildingId: 'b1', year: 2026 })).rejects.toThrow(
      'No studio associated',
    );
  });
});
