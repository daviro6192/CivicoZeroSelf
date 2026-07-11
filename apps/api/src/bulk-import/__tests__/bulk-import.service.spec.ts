import { BadRequestException } from '@nestjs/common';
import { BulkImportService } from '../bulk-import.service';

const STUDIO_ID = '00000000-0000-0000-0000-000000000001';
const JOB_ID = '11111111-1111-1111-1111-111111111111';

function buildFile(): { buffer: Buffer; mimetype: string; originalname: string; size: number } {
  return {
    buffer: Buffer.from('content'),
    mimetype: 'text/csv',
    originalname: 'condomini.csv',
    size: 7,
  };
}

function buildService(extracted: { text: string; warnings: string[] } = { text: '', warnings: [] }): {
  service: BulkImportService;
  pipeline: { enqueue: jest.Mock };
  extractor: { extract: jest.Mock };
} {
  const pipeline = {
    enqueue: jest.fn(() =>
      Promise.resolve({
        jobId: JOB_ID,
        status: 'queued',
        progress: 0,
        step: null,
        operationType: 'bulk_import',
        result: null,
        error: null,
        createdAt: new Date(),
        completedAt: null,
      }),
    ),
  };
  const extractor = { extract: jest.fn(() => Promise.resolve(extracted)) };
  const service = new BulkImportService(pipeline as never, extractor as never);
  return { service, pipeline, extractor };
}

describe('BulkImportService', () => {
  it('throws when file produces no headers', async () => {
    const { service } = buildService({ text: '', warnings: [] });
    await expect(service.submitBulkImportMapping(STUDIO_ID, buildFile())).rejects.toThrow(BadRequestException);
  });

  it('extracts file, parses headers and enqueues bulk_import job', async () => {
    const csv = `Nome,Cognome,Email
Mario,Rossi,mario@example.com`;
    const { service, pipeline, extractor } = buildService({ text: csv, warnings: ['ruotato'] });
    const view = await service.submitBulkImportMapping(STUDIO_ID, buildFile());

    expect(extractor.extract).toHaveBeenCalled();
    expect(pipeline.enqueue).toHaveBeenCalledWith(
      STUDIO_ID,
      'bulk_import',
      expect.objectContaining({
        headers: ['Nome', 'Cognome', 'Email'],
        sampleRows: [{ Nome: 'Mario', Cognome: 'Rossi', Email: 'mario@example.com' }],
        filename: 'condomini.csv',
        warnings: ['ruotato'],
      }),
    );
    expect(view.jobId).toBe(JOB_ID);
  });
});
