jest.mock('../../email/templates/render', () => ({
  renderCommunicationWrapper: jest.fn(() => Promise.resolve('<html>communication</html>')),
}));

import { NotFoundException, BadRequestException } from '@nestjs/common';
import { CommunicationsService } from '../communications.service';

const STUDIO_ID = 'st1';
const BUILDING_ID = 'b1';
const COMM_ID = 'comm1';
const CONDOMINO_ID = 'c1';
const RECIPIENT_ID = 'r1';

const mockRecipient = {
  id: RECIPIENT_ID,
  condominoId: CONDOMINO_ID,
  status: 'pending',
  condomino: {
    user: { id: 'u-cond', firstName: 'Mario', lastName: 'Rossi', email: 'mario@test.it' },
  },
};

const mockCommunication = {
  id: COMM_ID,
  subject: 'Avviso lavori',
  body: '<p>Gentili condomini...</p>',
  status: 'draft',
  buildingId: BUILDING_ID,
  sentDate: null,
  attachmentIds: [],
  createdAt: new Date('2026-04-01'),
  updatedAt: new Date('2026-04-01'),
  building: { name: 'Aurora', studioId: STUDIO_ID },
  recipients: [mockRecipient],
};

function createMocks() {
  return {
    prisma: {
      client: {
        communication: {
          findMany: jest.fn(() => Promise.resolve([mockCommunication])),
          findUnique: jest.fn(() => Promise.resolve(mockCommunication)),
          create: jest.fn(() => Promise.resolve(mockCommunication)),
          update: jest.fn((args: any) =>
            Promise.resolve({ ...mockCommunication, ...args.data, sentDate: args.data.sentDate ?? null }),
          ),
          delete: jest.fn(() => Promise.resolve(mockCommunication)),
          count: jest.fn(() => Promise.resolve(1)),
        },
        communicationRecipient: {
          update: jest.fn(() => Promise.resolve({})),
          deleteMany: jest.fn(() => Promise.resolve({ count: 1 })),
          createMany: jest.fn(() => Promise.resolve({ count: 1 })),
          create: jest.fn(() => Promise.resolve({})),
        },
        building: {
          findUnique: jest.fn(() => Promise.resolve({ id: BUILDING_ID, studioId: STUDIO_ID })),
        },
        condomino: {
          findMany: jest.fn(() => Promise.resolve([{ id: CONDOMINO_ID }])),
          findUnique: jest.fn(() => Promise.resolve({ id: CONDOMINO_ID, userId: 'u-cond', buildingId: BUILDING_ID })),
        },
      },
    },
    transactionalEmail: {
      send: jest.fn(() => Promise.resolve('job1')),
    },
    documents: {
      downloadForStudio: jest.fn(() =>
        Promise.resolve({ buffer: Buffer.from(''), mimeType: 'application/pdf', name: 'doc.pdf' }),
      ),
    },
  };
}

describe('CommunicationsService', () => {
  let service: CommunicationsService;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    service = new CommunicationsService(
      mocks.prisma as never,
      mocks.transactionalEmail as never,
      mocks.documents as never,
      { assertLimit: jest.fn(() => Promise.resolve()) } as never,
    );
  });

  describe('create', () => {
    const dto = {
      subject: 'Avviso lavori',
      body: '<p>Gentili condomini...</p>',
      buildingId: BUILDING_ID,
      recipientIds: [CONDOMINO_ID],
    };

    it('creates a draft communication with recipients', async () => {
      const result = await service.create(STUDIO_ID, dto);
      expect(result.id).toBe(COMM_ID);
      expect(result.status).toBe('draft');
      expect(result.recipientCount).toBe(1);
      expect(mocks.prisma.client.communication.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            subject: dto.subject,
            body: dto.body,
            buildingId: BUILDING_ID,
          }),
        }),
      );
    });

    it('resolves all condomini when sendToAll is true', async () => {
      await service.create(STUDIO_ID, { ...dto, sendToAll: true });
      expect(mocks.prisma.client.condomino.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { buildingId: BUILDING_ID, isActive: true },
        }),
      );
    });

    it('rejects when building not owned by studio', async () => {
      (mocks.prisma.client.building.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.create(STUDIO_ID, dto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('list', () => {
    it('returns communications scoped to studio', async () => {
      const result = await service.list(STUDIO_ID, {});
      expect(result.data).toHaveLength(1);
      expect(result.data[0]?.subject).toBe('Avviso lavori');
      expect(mocks.prisma.client.communication.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ building: { studioId: STUDIO_ID } }),
        }),
      );
    });

    it('applies building filter', async () => {
      await service.list(STUDIO_ID, { buildingId: BUILDING_ID });
      expect(mocks.prisma.client.communication.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ buildingId: BUILDING_ID }),
        }),
      );
    });
  });

  describe('get', () => {
    it('returns communication detail', async () => {
      const result = await service.get(COMM_ID, STUDIO_ID);
      expect(result.id).toBe(COMM_ID);
      expect(result.buildingName).toBe('Aurora');
    });

    it('throws when not found', async () => {
      (mocks.prisma.client.communication.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.get('missing', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });

    it('throws when studio mismatch', async () => {
      await expect(service.get(COMM_ID, 'other-studio')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const updateDto = { subject: 'Avviso aggiornato', body: '<p>Nuovo testo</p>' };

    it('updates a draft communication', async () => {
      const result = await service.update(COMM_ID, STUDIO_ID, updateDto);
      expect(result).toBeDefined();
      expect(mocks.prisma.client.communication.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: COMM_ID },
          data: expect.objectContaining({ subject: 'Avviso aggiornato' }),
        }),
      );
    });

    it('throws when communication is not draft', async () => {
      (mocks.prisma.client.communication.findUnique as jest.Mock).mockResolvedValue({
        ...mockCommunication,
        status: 'sent',
      });
      await expect(service.update(COMM_ID, STUDIO_ID, updateDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('deletes a draft communication', async () => {
      await service.remove(COMM_ID, STUDIO_ID);
      expect(mocks.prisma.client.communication.delete).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: COMM_ID } }),
      );
    });

    it('throws when communication is not draft', async () => {
      (mocks.prisma.client.communication.findUnique as jest.Mock).mockResolvedValue({
        ...mockCommunication,
        status: 'sent',
      });
      await expect(service.remove(COMM_ID, STUDIO_ID)).rejects.toThrow(BadRequestException);
    });

    it('throws when communication not found', async () => {
      (mocks.prisma.client.communication.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.remove('missing', STUDIO_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('approve', () => {
    it('changes status to approved', async () => {
      const result = await service.approve(COMM_ID, STUDIO_ID);
      expect(result).toBeDefined();
      expect(mocks.prisma.client.communication.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: COMM_ID },
          data: expect.objectContaining({ status: 'approved' }),
        }),
      );
    });

    it('throws when communication is not draft', async () => {
      (mocks.prisma.client.communication.findUnique as jest.Mock).mockResolvedValue({
        ...mockCommunication,
        status: 'sent',
      });
      await expect(service.approve(COMM_ID, STUDIO_ID)).rejects.toThrow(BadRequestException);
    });
  });

  describe('sendApproved', () => {
    it('sends emails for an approved communication', async () => {
      (mocks.prisma.client.communication.findUnique as jest.Mock).mockResolvedValue({
        ...mockCommunication,
        status: 'approved',
      });
      const result = await service.sendApproved(COMM_ID, STUDIO_ID);
      expect(result).toBeDefined();
      expect(mocks.transactionalEmail.send).toHaveBeenCalled();
    });

    it('throws when communication is not approved', async () => {
      await expect(service.sendApproved(COMM_ID, STUDIO_ID)).rejects.toThrow(BadRequestException);
    });

    it('throws when communication is already sent', async () => {
      (mocks.prisma.client.communication.findUnique as jest.Mock).mockResolvedValue({
        ...mockCommunication,
        status: 'sent',
      });
      await expect(service.sendApproved(COMM_ID, STUDIO_ID)).rejects.toThrow(BadRequestException);
    });
  });

  describe('cancel', () => {
    it('cancels a draft communication', async () => {
      const result = await service.cancel(COMM_ID, STUDIO_ID);
      expect(result).toBeDefined();
      expect(mocks.prisma.client.communication.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: COMM_ID },
          data: expect.objectContaining({ status: 'cancelled' }),
        }),
      );
    });

    it('cancels an approved communication', async () => {
      (mocks.prisma.client.communication.findUnique as jest.Mock).mockResolvedValue({
        ...mockCommunication,
        status: 'approved',
      });
      const result = await service.cancel(COMM_ID, STUDIO_ID);
      expect(result).toBeDefined();
      expect(mocks.prisma.client.communication.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'cancelled' }),
        }),
      );
    });

    it('throws when communication is already sent', async () => {
      (mocks.prisma.client.communication.findUnique as jest.Mock).mockResolvedValue({
        ...mockCommunication,
        status: 'sent',
      });
      await expect(service.cancel(COMM_ID, STUDIO_ID)).rejects.toThrow(BadRequestException);
    });
  });

  describe('listForCondomino', () => {
    const CONDOMINO_USER = { id: 'u-cond', role: 'condomino', studioId: null } as never;

    it('returns sent communications for condomino', async () => {
      const result = await service.listForCondomino(CONDOMINO_USER, {});
      expect(result.data).toHaveLength(1);
      expect(mocks.prisma.client.communication.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'sent',
            recipients: { some: { condominoId: CONDOMINO_ID } },
          }),
        }),
      );
    });

    it('returns empty when condomino not found', async () => {
      (mocks.prisma.client.condomino.findMany as jest.Mock).mockResolvedValue([]);
      const result = await service.listForCondomino(CONDOMINO_USER, {});
      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });
  });
});
