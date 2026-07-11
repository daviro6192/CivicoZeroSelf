jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { AssembliesController } from '../assemblies.controller';
import { AssembliesResolutionsController } from '../assemblies-participants.controller';

const mockService = {
  list: jest.fn(() => Promise.resolve({ data: [], meta: {} })),
  get: jest.fn(() => Promise.resolve({})),
  create: jest.fn(() => Promise.resolve({})),
  update: jest.fn(() => Promise.resolve({})),
  convoke: jest.fn(() => Promise.resolve({})),
  start: jest.fn(() => Promise.resolve({})),
  complete: jest.fn(() => Promise.resolve({})),
  cancel: jest.fn(() => Promise.resolve({ status: 'annullata' })),
  setPresidency: jest.fn(() => Promise.resolve({})),
  getAttendanceReport: jest.fn(() => Promise.resolve({})),
  getConstraints: jest.fn(() => ({
    minNoticeDays: 5,
    minDate: '2026-05-03',
    now: '2026-04-28T00:00:00.000Z',
    timezone: 'Europe/Rome',
  })),
};

const mockParticipantsService = {
  updateParticipant: jest.fn(() => Promise.resolve({})),
  bulkUpdatePresence: jest.fn(() => Promise.resolve({})),
  createResolution: jest.fn(() => Promise.resolve({})),
  updateResolution: jest.fn(() => Promise.resolve({})),
  deleteResolution: jest.fn(() => Promise.resolve()),
  rsvp: jest.fn(() => Promise.resolve({})),
};

const req = { user: { id: 'u1', role: 'admin', studioId: 'st1' } } as never;

describe('AssembliesController', () => {
  const mockArchiveService = { archiveMinutesOnComplete: jest.fn(() => Promise.resolve()) };
  const controller = new AssembliesController(
    mockService as never,
    mockParticipantsService as never,
    mockArchiveService as never,
  );

  it('delegates list to service', async () => {
    await controller.list(req, {} as never);
    expect(mockService.list).toHaveBeenCalled();
  });

  it('delegates create to service', async () => {
    await controller.create(req, {} as never);
    expect(mockService.create).toHaveBeenCalled();
  });

  it('delegates get to service', async () => {
    await controller.get(req, 'a1');
    expect(mockService.get).toHaveBeenCalledWith('a1', expect.anything());
  });

  it('delegates rsvp to participants service', async () => {
    const resCtrl = new AssembliesResolutionsController(mockParticipantsService as never);
    await resCtrl.rsvp(req, 'a1', {} as never);
    expect(mockParticipantsService.rsvp).toHaveBeenCalled();
  });

  it('delegates bulkPresence to participants service', async () => {
    await controller.bulkPresence(req, 'a1', { updates: [] } as never);
    expect(mockParticipantsService.bulkUpdatePresence).toHaveBeenCalledWith('a1', expect.anything(), { updates: [] });
  });

  it('delegates createResolution to participants service', async () => {
    const resCtrl = new AssembliesResolutionsController(mockParticipantsService as never);
    await resCtrl.createResolution(req, 'a1', {} as never);
    expect(mockParticipantsService.createResolution).toHaveBeenCalled();
  });

  it('delegates updateResolution to participants service', async () => {
    const resCtrl = new AssembliesResolutionsController(mockParticipantsService as never);
    await resCtrl.updateResolution(req, 'a1', 'res1', {} as never);
    expect(mockParticipantsService.updateResolution).toHaveBeenCalledWith('a1', 'res1', expect.anything(), {});
  });

  it('delegates deleteResolution to participants service', async () => {
    const resCtrl = new AssembliesResolutionsController(mockParticipantsService as never);
    await resCtrl.deleteResolution(req, 'a1', 'res1');
    expect(mockParticipantsService.deleteResolution).toHaveBeenCalledWith('a1', 'res1', expect.anything());
  });

  it('delegates getConstraints to service', () => {
    const result = controller.getConstraints();
    expect(mockService.getConstraints).toHaveBeenCalled();
    expect(result.minNoticeDays).toBe(5);
  });

  it('delegates cancel to service', async () => {
    await controller.cancel(req, 'a1');
    expect(mockService.cancel).toHaveBeenCalledWith('a1', expect.anything());
  });
});
