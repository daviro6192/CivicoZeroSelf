jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('fake-pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { AnnualReportsController } from '../annual-reports.controller';
import { Request } from 'express';

function makeReq(studioId: string | null = 'st1'): Request {
  return { user: { id: 'u1', studioId } } as unknown as Request;
}

describe('AnnualReportsController', () => {
  let controller: AnnualReportsController;
  let service: {
    list: jest.Mock;
    get: jest.Mock;
    generate: jest.Mock;
    update: jest.Mock;
    approve: jest.Mock;
    delete: jest.Mock;
    getDistribution: jest.Mock;
  };

  beforeEach(() => {
    service = {
      list: jest.fn(() => Promise.resolve({ data: [], meta: { total: 0 } })),
      get: jest.fn(() => Promise.resolve({ id: 'ar1' })),
      generate: jest.fn(() => Promise.resolve({ id: 'ar1' })),
      update: jest.fn(() => Promise.resolve({ id: 'ar1' })),
      approve: jest.fn(() => Promise.resolve({ id: 'ar1' })),
      delete: jest.fn(() => Promise.resolve()),
      getDistribution: jest.fn(() => Promise.resolve([])),
    };
    const pdfService = { generate: jest.fn() };
    controller = new AnnualReportsController(service as never, pdfService as never);
  });

  it('list forwards studio id and query', async () => {
    await controller.list(makeReq(), { year: 2025 });
    expect(service.list).toHaveBeenCalledWith('st1', { year: 2025 });
  });

  it('get forwards id and studio', async () => {
    await controller.get(makeReq(), 'ar1');
    expect(service.get).toHaveBeenCalledWith('ar1', 'st1');
  });

  it('generate forwards dto', async () => {
    await controller.generate(makeReq(), { buildingId: 'b1', year: 2025 });
    expect(service.generate).toHaveBeenCalledWith('st1', { buildingId: 'b1', year: 2025 });
  });

  it('update forwards id and dto', async () => {
    await controller.update(makeReq(), 'ar1', { explanatoryNotes: 'x' });
    expect(service.update).toHaveBeenCalledWith('ar1', 'st1', { explanatoryNotes: 'x' });
  });

  it('approve forwards id and assembly', async () => {
    await controller.approve(makeReq(), 'ar1', { assemblyId: 'a1' });
    expect(service.approve).toHaveBeenCalledWith('ar1', 'st1', { assemblyId: 'a1' });
  });

  it('delete forwards id and studio', async () => {
    await controller.delete(makeReq(), 'ar1');
    expect(service.delete).toHaveBeenCalledWith('ar1', 'st1');
  });

  it('distribution forwards id and studio', async () => {
    await controller.distribution(makeReq(), 'ar1');
    expect(service.getDistribution).toHaveBeenCalledWith('ar1', 'st1');
  });

  it('throws when no studio associated', async () => {
    await expect(controller.list(makeReq(null), {})).rejects.toThrow('No studio associated');
  });
});
