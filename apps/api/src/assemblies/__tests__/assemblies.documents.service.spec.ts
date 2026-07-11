jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

import { ConflictException } from '@nestjs/common';
import { AssembliesDocumentsService } from '../assemblies.documents.service';
import { AuthenticatedUser } from '../../auth/types';

jest.mock('../../email/templates/render', () => ({
  renderAssemblyConvocation: jest.fn(() => Promise.resolve('<html>convocation</html>')),
  renderAssemblyMinutes: jest.fn(() => Promise.resolve('<html>minutes</html>')),
}));

const ADMIN: AuthenticatedUser = { id: 'u1', role: 'admin', studioId: 'st1' } as AuthenticatedUser;

function makeAssembly(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'a1',
    title: 'Assemblea',
    type: 'ordinaria',
    status: 'convocata',
    date: new Date('2099-01-15'),
    time: '18:00',
    location: 'Sala',
    firstCall: null,
    secondCall: null,
    convocation: 'first',
    convocationDate: new Date(),
    totalMillesimi: 1000,
    presentMillesimi: 700,
    quorumRequired: 500,
    quorumReached: true,
    presidentId: null,
    secretaryId: null,
    annualReportId: null,
    buildingId: 'b1',
    createdAt: new Date(),
    building: { name: 'Aurora', studioId: 'st1' },
    agendaItems: [{ order: 1, title: 'Punto 1', description: null, id: 'ai1', assemblyId: 'a1', documentId: null }],
    participants: [
      {
        id: 'p1',
        condominoId: 'c1',
        millesimi: 500,
        present: true,
        delegateToId: null,
        rsvpStatus: 'confirmed',
        condomino: { user: { firstName: 'A', lastName: 'B' } },
      },
    ],
    resolutions: [
      {
        id: 'r1',
        assemblyId: 'a1',
        title: 'Del',
        description: null,
        majorityType: 'ordinaria',
        approved: true,
        votesFor: 600,
        votesAgainst: 0,
      },
    ],
    ...overrides,
  };
}

function createMocks(assembly = makeAssembly()) {
  return {
    prisma: {
      client: {
        assembly: {
          findUnique: jest.fn(() => Promise.resolve(assembly)),
          update: jest.fn(() => Promise.resolve({})),
        },
        condomino: {
          findUnique: jest.fn(() => Promise.resolve({ buildingId: 'b1', isActive: true })),
          findMany: jest.fn(() =>
            Promise.resolve([{ id: 'c1', user: { id: 'u1', email: 'a@b.it', firstName: 'A', lastName: 'B' } }]),
          ),
        },
        building: {
          findUnique: jest.fn(() =>
            Promise.resolve({
              name: 'Aurora',
              address: 'Via Roma',
              city: 'Roma',
              cap: '00100',
              studio: { name: 'Studio' },
            }),
          ),
        },
        emailJob: {
          findMany: jest.fn(() => Promise.resolve([])),
          findUnique: jest.fn(() => Promise.resolve(null)),
        },
        assemblyAttachment: {
          findMany: jest.fn(() => Promise.resolve([])),
        },
      },
    },
    transactionalEmail: { send: jest.fn(() => Promise.resolve('j1')) },
    pdfService: {
      generateConvocation: jest.fn(() => ({})),
      generateMinutes: jest.fn(() => ({})),
      generateMinutesBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))),
    },
    emailQueue: { retryJob: jest.fn(() => Promise.resolve()) },
  };
}

function makeService(m: ReturnType<typeof createMocks>): AssembliesDocumentsService {
  return new AssembliesDocumentsService(
    m.prisma as never,
    m.transactionalEmail as never,
    m.pdfService as never,
    m.emailQueue as never,
  );
}

describe('AssembliesDocumentsService', () => {
  it('resolves delegation name in minutes data', async () => {
    const m = createMocks();
    const svc = makeService(m);
    const assembly = makeAssembly({
      participants: [
        {
          id: 'p1',
          condominoId: 'c1',
          millesimi: 500,
          present: true,
          delegateToId: null,
          rsvpStatus: 'confirmed',
          condomino: { user: { firstName: 'Anna', lastName: 'Verdi' } },
        },
        {
          id: 'p2',
          condominoId: 'c2',
          millesimi: 300,
          present: false,
          delegateToId: 'c1',
          rsvpStatus: 'no_response',
          condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
        },
      ],
    });
    const data = await svc.buildMinutesDataPublic(assembly as never);
    expect(data.participants[0]?.delegation).toBeUndefined();
    expect(data.participants[1]?.delegation).toBe('Anna Verdi');
  });

  it('generates convocation pdf', async () => {
    const m = createMocks();
    const svc = makeService(m);
    const result = await svc.generateConvocationPdf('a1', ADMIN, {});
    expect(m.pdfService.generateConvocation).toHaveBeenCalled();
    expect(result).toBeDefined();
  });

  it('rejects convocation send when not convocata', async () => {
    const m = createMocks(makeAssembly({ status: 'bozza' }));
    const svc = makeService(m);
    await expect(svc.sendConvocation('a1', ADMIN, {})).rejects.toThrow(ConflictException);
  });

  it('sends convocation emails with assembly tracking metadata', async () => {
    const m = createMocks();
    const svc = makeService(m);
    await svc.sendConvocation('a1', ADMIN, {});
    expect(m.transactionalEmail.send).toHaveBeenCalledWith(
      expect.objectContaining({
        notificationType: 'assembly',
        templateSlug: 'assembly_convocation',
        entityType: 'assembly',
        entityId: 'a1',
      }),
    );
  });

  it('rejects minutes generation when not conclusa', async () => {
    const m = createMocks(makeAssembly({ status: 'convocata' }));
    const svc = makeService(m);
    await expect(svc.generateMinutesPdf('a1', ADMIN, {})).rejects.toThrow(ConflictException);
  });

  it('sendMinutes returns sent and skipped counts', async () => {
    const m = createMocks(makeAssembly({ status: 'conclusa' }));
    (m.prisma.client.condomino.findMany as jest.Mock).mockResolvedValueOnce([
      { id: 'c1', user: { id: 'u1', email: 'a@b.it', firstName: 'A', lastName: 'B' } },
      { id: 'c2', user: { id: 'u2', email: null, firstName: 'C', lastName: 'D' } },
    ]);
    const svc = makeService(m);
    const result = await svc.sendMinutes('a1', ADMIN, {});
    expect(result).toEqual({ sent: 1, skipped: 1 });
    expect(m.transactionalEmail.send).toHaveBeenCalledTimes(1);
  });

  it('sendMinutes records minutesSentAt after sending', async () => {
    const m = createMocks(makeAssembly({ status: 'conclusa' }));
    const svc = makeService(m);
    await svc.sendMinutes('a1', ADMIN, {});
    expect(m.prisma.client.assembly.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'a1' }, data: { minutesSentAt: expect.any(Date) } }),
    );
  });

  it('sendMinutes does not lock minutes when every recipient is opted out', async () => {
    const m = createMocks(makeAssembly({ status: 'conclusa' }));
    (m.transactionalEmail.send as jest.Mock).mockResolvedValue(null);
    const svc = makeService(m);
    await expect(svc.sendMinutes('a1', ADMIN, {})).rejects.toThrow('ASSEMBLY_NO_EMAIL_RECIPIENTS');
    expect(m.prisma.client.assembly.update).not.toHaveBeenCalled();
  });

  it('sendMinutes blocks a second send once minutes were already sent', async () => {
    const m = createMocks(makeAssembly({ status: 'conclusa', minutesSentAt: new Date('2026-07-02') }));
    const svc = makeService(m);
    await expect(svc.sendMinutes('a1', ADMIN, {})).rejects.toThrow('MINUTES_ALREADY_SENT');
    expect(m.transactionalEmail.send).not.toHaveBeenCalled();
  });

  it('builds minutes data with president, secretary and agenda discussion', async () => {
    const m = createMocks();
    const svc = makeService(m);
    const assembly = makeAssembly({
      presidentId: 'c1',
      secretaryId: 'c2',
      agendaItems: [
        {
          order: 1,
          title: 'Punto 1',
          description: 'desc',
          discussion: 'discusso',
          id: 'ai1',
          assemblyId: 'a1',
          documentId: null,
        },
      ],
      participants: [
        {
          id: 'p1',
          condominoId: 'c1',
          millesimi: 500,
          present: true,
          delegateToId: null,
          rsvpStatus: 'confirmed',
          condomino: { user: { firstName: 'Anna', lastName: 'Verdi' } },
        },
        {
          id: 'p2',
          condominoId: 'c2',
          millesimi: 300,
          present: true,
          delegateToId: null,
          rsvpStatus: 'confirmed',
          condomino: { user: { firstName: 'Mario', lastName: 'Rossi' } },
        },
      ],
    });
    const data = await svc.buildMinutesDataPublic(assembly as never);
    expect(data.president).toBe('Anna Verdi');
    expect(data.secretary).toBe('Mario Rossi');
    expect(data.agendaItems[0]?.discussion).toBe('discusso');
  });

  it('generates minutes pdf for concluded assembly', async () => {
    const m = createMocks(makeAssembly({ status: 'conclusa' }));
    const svc = makeService(m);
    const result = await svc.generateMinutesPdf('a1', ADMIN, {});
    expect(m.pdfService.generateMinutes).toHaveBeenCalled();
    expect(result).toBeDefined();
  });

  describe('listEmailDeliveries', () => {
    it('returns email jobs filtered by assembly entity', async () => {
      const m = createMocks();
      (m.prisma.client.emailJob.findMany as jest.Mock).mockResolvedValueOnce([
        {
          id: 'j1',
          recipientEmail: 'a@b.it',
          templateSlug: 'assembly_convocation',
          status: 'sent',
          attempts: 1,
          sentAt: new Date('2026-04-28T10:00:00Z'),
          lastError: null,
          createdAt: new Date('2026-04-28T09:59:00Z'),
        },
      ]);
      const svc = makeService(m);
      const result = await svc.listEmailDeliveries('a1', ADMIN);
      expect(m.prisma.client.emailJob.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { entityType: 'assembly', entityId: 'a1' } }),
      );
      expect(result).toHaveLength(1);
      const first = result[0];
      if (!first) {
        throw new Error('expected first delivery');
      }
      expect(first.recipientEmail).toBe('a@b.it');
    });
  });

  describe('retryEmailDelivery', () => {
    it('rejects when job belongs to a different assembly', async () => {
      const m = createMocks();
      (m.prisma.client.emailJob.findUnique as jest.Mock).mockResolvedValueOnce({
        id: 'j1',
        entityType: 'assembly',
        entityId: 'other',
        status: 'failed',
      });
      const svc = makeService(m);
      await expect(svc.retryEmailDelivery('a1', 'j1', ADMIN)).rejects.toThrow();
    });

    it('rejects when job is already sent', async () => {
      const m = createMocks();
      (m.prisma.client.emailJob.findUnique as jest.Mock).mockResolvedValueOnce({
        id: 'j1',
        entityType: 'assembly',
        entityId: 'a1',
        status: 'sent',
      });
      const svc = makeService(m);
      await expect(svc.retryEmailDelivery('a1', 'j1', ADMIN)).rejects.toThrow();
    });

    it('requeues a failed job', async () => {
      const m = createMocks();
      (m.prisma.client.emailJob.findUnique as jest.Mock).mockResolvedValueOnce({
        id: 'j1',
        entityType: 'assembly',
        entityId: 'a1',
        status: 'failed',
      });
      const svc = makeService(m);
      const result = await svc.retryEmailDelivery('a1', 'j1', ADMIN);
      expect(m.emailQueue.retryJob).toHaveBeenCalledWith('j1');
      expect(result.message).toBe('Job requeued');
    });
  });
});
