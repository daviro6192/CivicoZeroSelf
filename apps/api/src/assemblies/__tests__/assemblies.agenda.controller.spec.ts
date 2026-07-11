jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { AssembliesAgendaController } from '../assemblies.agenda.controller';

const mockAgendaService = {
  create: jest.fn(() => Promise.resolve({ id: 'ai1' })),
  update: jest.fn(() => Promise.resolve({ id: 'ai1' })),
  remove: jest.fn(() => Promise.resolve()),
  suggest: jest.fn(() => []),
};

const mockAssembliesService = {
  get: jest.fn(() => Promise.resolve({ type: 'ordinaria' })),
};

const req = { user: { id: 'u1', role: 'admin', studioId: 'st1' } } as never;

describe('AssembliesAgendaController', () => {
  const controller = new AssembliesAgendaController(mockAgendaService as never, mockAssembliesService as never);

  it('delegates create to agenda service', async () => {
    await controller.create(req, 'a1', {} as never);
    expect(mockAgendaService.create).toHaveBeenCalled();
  });

  it('delegates update to agenda service', async () => {
    await controller.update(req, 'a1', 'ai1', {} as never);
    expect(mockAgendaService.update).toHaveBeenCalled();
  });

  it('delegates remove to agenda service', async () => {
    await controller.remove(req, 'a1', 'ai1');
    expect(mockAgendaService.remove).toHaveBeenCalled();
  });

  it('loads assembly type for suggest', async () => {
    await controller.suggest(req, 'a1');
    expect(mockAssembliesService.get).toHaveBeenCalled();
    expect(mockAgendaService.suggest).toHaveBeenCalledWith('ordinaria');
  });
});
