jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { AssembliesDocumentsController } from '../assemblies.documents.controller';

const mockPdfStream = { pipe: jest.fn() };

const mockService = {
  generateConvocationPdf: jest.fn(() => Promise.resolve(mockPdfStream)),
  sendConvocation: jest.fn(() => Promise.resolve()),
  generateMinutesPdf: jest.fn(() => Promise.resolve(mockPdfStream)),
  sendMinutes: jest.fn(() => Promise.resolve()),
  listEmailDeliveries: jest.fn(() => Promise.resolve([])),
  retryEmailDelivery: jest.fn(() => Promise.resolve({ message: 'Job requeued' })),
};

const req = { user: { id: 'u1', role: 'admin', studioId: 'st1' } } as never;
const res = { setHeader: jest.fn() } as never;

describe('AssembliesDocumentsController', () => {
  const controller = new AssembliesDocumentsController(mockService as never);

  it('delegates generateConvocation and pipes pdf', async () => {
    await controller.generateConvocation(req, res, 'a1', {} as never);
    expect(mockService.generateConvocationPdf).toHaveBeenCalled();
    expect(mockPdfStream.pipe).toHaveBeenCalled();
  });

  it('delegates sendConvocation', async () => {
    await controller.sendConvocation(req, 'a1', {} as never);
    expect(mockService.sendConvocation).toHaveBeenCalled();
  });

  it('delegates generateMinutes and pipes pdf', async () => {
    await controller.generateMinutes(req, res, 'a1', {} as never);
    expect(mockService.generateMinutesPdf).toHaveBeenCalled();
  });

  it('delegates sendMinutes', async () => {
    await controller.sendMinutes(req, 'a1', {} as never);
    expect(mockService.sendMinutes).toHaveBeenCalled();
  });

  it('delegates listEmailDeliveries', async () => {
    await controller.listEmailDeliveries(req, 'a1');
    expect(mockService.listEmailDeliveries).toHaveBeenCalledWith('a1', expect.anything());
  });

  it('delegates retryEmailDelivery', async () => {
    const result = await controller.retryEmailDelivery(req, 'a1', 'j1');
    expect(mockService.retryEmailDelivery).toHaveBeenCalledWith('a1', 'j1', expect.anything());
    expect(result.message).toBe('Job requeued');
  });
});
