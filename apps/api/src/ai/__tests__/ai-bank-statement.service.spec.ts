import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AiBankStatementService } from '../ai-bank-statement.service';

const STUDIO_ID = '00000000-0000-0000-0000-000000000001';
const BUILDING_ID = '22222222-2222-2222-2222-222222222222';
const JOB_ID = '11111111-1111-1111-1111-111111111111';

function buildFile(): { buffer: Buffer; mimetype: string; originalname: string; size: number } {
  return {
    buffer: Buffer.from('content'),
    mimetype: 'application/pdf',
    originalname: 'estratto.pdf',
    size: 7,
  };
}

interface Mocks {
  service: AiBankStatementService;
  prisma: {
    client: {
      building: { findFirst: jest.Mock };
      transaction: { findMany: jest.Mock };
    };
  };
  pipeline: { enqueue: jest.Mock };
  extractor: { extract: jest.Mock };
}

function buildService(
  opts: {
    buildingFound?: boolean;
    extracted?: { text: string; warnings: string[] };
    categories?: { category: string }[];
  } = {},
): Mocks {
  const prisma = {
    client: {
      building: {
        findFirst: jest.fn(() => Promise.resolve(opts.buildingFound === false ? null : { id: BUILDING_ID })),
      },
      transaction: { findMany: jest.fn(() => Promise.resolve(opts.categories ?? [])) },
    },
  };
  const pipeline = {
    enqueue: jest.fn(() =>
      Promise.resolve({
        jobId: JOB_ID,
        status: 'queued',
        progress: 0,
        step: null,
        operationType: 'bank_parsing',
        result: null,
        error: null,
        createdAt: new Date(),
        completedAt: null,
      }),
    ),
  };
  const extractor = {
    extract: jest.fn(() => Promise.resolve(opts.extracted ?? { text: 'sample text', warnings: [] })),
  };
  const service = new AiBankStatementService(prisma as never, pipeline as never, extractor as never);
  return { service, prisma, pipeline, extractor };
}

describe('AiBankStatementService', () => {
  it('throws NotFoundException when building does not belong to studio', async () => {
    const { service } = buildService({ buildingFound: false });
    await expect(service.submitBankStatement(STUDIO_ID, BUILDING_ID, buildFile())).rejects.toThrow(NotFoundException);
  });

  it('throws BadRequestException when no text extracted', async () => {
    const { service } = buildService({ extracted: { text: '   ', warnings: [] } });
    await expect(service.submitBankStatement(STUDIO_ID, BUILDING_ID, buildFile())).rejects.toThrow(BadRequestException);
  });

  it('extracts file, fetches categories and enqueues bank_parsing job', async () => {
    const { service, pipeline, extractor, prisma } = buildService({
      extracted: { text: 'estratto content', warnings: ['ruotato'] },
      categories: [{ category: 'Pulizie' }, { category: 'Rate Condominiali' }, { category: '' }],
    });
    const view = await service.submitBankStatement(STUDIO_ID, BUILDING_ID, buildFile());

    expect(extractor.extract).toHaveBeenCalled();
    expect(prisma.client.transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        distinct: ['category'],
        where: expect.objectContaining({
          building: { studioId: STUDIO_ID },
          isActive: true,
        }),
      }),
    );
    expect(pipeline.enqueue).toHaveBeenCalledWith(
      STUDIO_ID,
      'bank_parsing',
      expect.objectContaining({
        content: 'estratto content',
        warnings: ['ruotato'],
        filename: 'estratto.pdf',
        buildingId: BUILDING_ID,
        knownCategories: ['Pulizie', 'Rate Condominiali'],
      }),
    );
    expect(view.jobId).toBe(JOB_ID);
  });
});
