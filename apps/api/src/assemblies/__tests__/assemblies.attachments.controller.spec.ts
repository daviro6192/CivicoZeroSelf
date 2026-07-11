import { AssembliesAttachmentsController } from '../assemblies.attachments.controller';

const mockService = {
  list: jest.fn(() => Promise.resolve([])),
  attachExisting: jest.fn(() => Promise.resolve({ id: 'att1' })),
  upload: jest.fn(() => Promise.resolve({ id: 'att2' })),
  update: jest.fn(() => Promise.resolve({ id: 'att1', kind: 'pre' })),
  remove: jest.fn(() => Promise.resolve()),
};

const req = { user: { id: 'u1', role: 'admin', studioId: 'st1' } } as never;

describe('AssembliesAttachmentsController', () => {
  const controller = new AssembliesAttachmentsController(mockService as never);

  it('delegates list to service', async () => {
    await controller.list(req, 'a1', {});
    expect(mockService.list).toHaveBeenCalledWith('a1', expect.anything(), {});
  });

  it('delegates attach to service', async () => {
    await controller.attach(req, 'a1', { documentId: 'd1' });
    expect(mockService.attachExisting).toHaveBeenCalledWith('a1', expect.anything(), { documentId: 'd1' });
  });

  it('delegates upload to service with file', async () => {
    const file = { buffer: Buffer.from('x'), originalname: 'x.pdf', size: 1, mimetype: 'application/pdf' };
    await controller.upload(req, 'a1', file, { documentId: '', name: 'x.pdf', category: 'altro' } as never);
    expect(mockService.upload).toHaveBeenCalled();
  });

  it('delegates update to service', async () => {
    await controller.update(req, 'a1', 'att1', { kind: 'pre' });
    expect(mockService.update).toHaveBeenCalledWith('a1', 'att1', expect.anything(), { kind: 'pre' });
  });

  it('delegates remove to service and returns confirmation', async () => {
    const result = await controller.remove(req, 'a1', 'att1');
    expect(mockService.remove).toHaveBeenCalledWith('a1', 'att1', expect.anything());
    expect(result.message).toBe('Attachment removed');
  });
});
