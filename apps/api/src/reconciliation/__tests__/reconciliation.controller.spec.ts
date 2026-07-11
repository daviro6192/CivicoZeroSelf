jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { ReconciliationController } from '../reconciliation.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('ReconciliationController', () => {
  let controller: ReconciliationController;
  let service: { getDashboard: jest.Mock; confirm: jest.Mock };

  beforeEach(() => {
    service = {
      getDashboard: jest.fn(() => Promise.resolve({ movements: [], unmatchedInvoices: [], openRates: [] })),
      confirm: jest.fn(() => Promise.resolve()),
    };
    controller = new ReconciliationController(service as never);
  });

  it('dashboard forwards studio and building', async () => {
    await controller.getDashboard(makeReq(), { buildingId: 'b1' });
    expect(service.getDashboard).toHaveBeenCalledWith('st1', 'b1');
  });

  it('confirm forwards dto', async () => {
    const dto = { movementId: 'm1', matches: [{ invoiceId: 'i1', amount: 100 }] };
    const result = await controller.confirm(makeReq(), dto);
    expect(service.confirm).toHaveBeenCalledWith('st1', dto);
    expect(result.message).toBe('Reconciliation confirmed');
  });

  it('throws when no studio associated', async () => {
    await expect(controller.getDashboard(makeReq(null), { buildingId: 'b1' })).rejects.toThrow('No studio associated');
  });
});
