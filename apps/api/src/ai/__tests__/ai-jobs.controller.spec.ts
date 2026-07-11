import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AiJobsController } from '../ai-jobs.controller';
import { AiJobView } from '../ai-pipeline.service';

const STUDIO_ID = '00000000-0000-0000-0000-000000000001';
const JOB_ID = '11111111-1111-1111-1111-111111111111';

const baseView: AiJobView = {
  jobId: JOB_ID,
  status: 'queued',
  progress: 0,
  step: null,
  operationType: 'document_analysis',
  result: null,
  error: null,
  createdAt: new Date('2026-04-27T10:00:00Z'),
  completedAt: null,
};

function buildController(
  view: AiJobView = baseView,
  extractResult: { text: string; warnings: string[] } = { text: 'estratto', warnings: [] },
): {
  controller: AiJobsController;
  pipeline: { submitAnalyzeDocument: jest.Mock; getJob: jest.Mock };
  extractor: { extract: jest.Mock };
  balanceSummary: { submitBalanceSummary: jest.Mock; submitPreventivoSummary: jest.Mock };
  bankStatement: { submitBankStatement: jest.Mock };
} {
  const pipeline = {
    submitAnalyzeDocument: jest.fn(() => Promise.resolve(view)),
    getJob: jest.fn(() => Promise.resolve(view)),
  };
  const extractor = {
    extract: jest.fn(() => Promise.resolve(extractResult)),
  };
  const balanceSummary = {
    submitBalanceSummary: jest.fn(() => Promise.resolve(view)),
    submitPreventivoSummary: jest.fn(() => Promise.resolve(view)),
  };
  const bankStatement = {
    submitBankStatement: jest.fn(() => Promise.resolve(view)),
  };
  const controller = new AiJobsController(pipeline as any, extractor as any, balanceSummary as any);
  (controller as unknown as { bankStatement: unknown }).bankStatement = bankStatement;
  return {
    controller,
    pipeline,
    extractor,
    balanceSummary,
    bankStatement,
  };
}

function buildFile(overrides: Partial<{ buffer: Buffer; mimetype: string; originalname: string; size: number }> = {}) {
  return {
    buffer: Buffer.from('content'),
    mimetype: 'text/plain',
    originalname: 'doc.txt',
    size: 7,
    ...overrides,
  };
}

describe('AiJobsController', () => {
  describe('analyzeDocument', () => {
    it('rejects when user has no studio', async () => {
      const { controller } = buildController();
      const req = { user: { studioId: null } } as any;
      await expect(controller.analyzeDocument(req, buildFile())).rejects.toThrow(ForbiddenException);
    });

    it('rejects when no file is provided', async () => {
      const { controller } = buildController();
      const req = { user: { studioId: STUDIO_ID } } as any;
      await expect(controller.analyzeDocument(req, undefined)).rejects.toThrow(BadRequestException);
    });

    it('extracts file then submits with content + warnings + filename', async () => {
      const { controller, pipeline, extractor } = buildController(baseView, {
        text: 'pdf testo',
        warnings: ['Pagina 2 ruotata'],
      });
      const req = { user: { studioId: STUDIO_ID } } as any;
      const file = buildFile({ originalname: 'analisi.pdf', mimetype: 'application/pdf' });
      const res = await controller.analyzeDocument(req, file);

      expect(extractor.extract).toHaveBeenCalledWith(file);
      expect(pipeline.submitAnalyzeDocument).toHaveBeenCalledWith(STUDIO_ID, {
        content: 'pdf testo',
        warnings: ['Pagina 2 ruotata'],
        filename: 'analisi.pdf',
      });
      expect(res.jobId).toBe(JOB_ID);
      expect(res.status).toBe('queued');
    });

    it('propagates UNSUPPORTED_FILE_TYPE from extractor', async () => {
      const { controller, extractor } = buildController();
      extractor.extract.mockImplementationOnce(() =>
        Promise.reject(new BadRequestException({ code: 'UNSUPPORTED_FILE_TYPE', message: '.doc non supportato' })),
      );
      const req = { user: { studioId: STUDIO_ID } } as any;
      const file = buildFile({ originalname: 'old.doc', mimetype: 'application/msword' });
      await expect(controller.analyzeDocument(req, file)).rejects.toThrow(BadRequestException);
    });
  });

  describe('parseBankStatement', () => {
    const BUILDING_ID = '22222222-2222-2222-2222-222222222222';

    it('rejects when no file is provided', async () => {
      const { controller } = buildController();
      const req = { user: { studioId: STUDIO_ID } } as any;
      await expect(controller.parseBankStatement(req, BUILDING_ID, undefined)).rejects.toThrow(BadRequestException);
    });

    it('rejects when buildingId is missing', async () => {
      const { controller } = buildController();
      const req = { user: { studioId: STUDIO_ID } } as any;
      await expect(controller.parseBankStatement(req, undefined, buildFile())).rejects.toThrow(BadRequestException);
    });

    it('forwards file and buildingId to service', async () => {
      const { controller, bankStatement } = buildController();
      const req = { user: { studioId: STUDIO_ID } } as any;
      const file = buildFile({ originalname: 'estratto.pdf', mimetype: 'application/pdf' });
      const res = await controller.parseBankStatement(req, BUILDING_ID, file);

      expect(bankStatement.submitBankStatement).toHaveBeenCalledWith(STUDIO_ID, BUILDING_ID, file);
      expect(res.jobId).toBe(JOB_ID);
    });
  });

  describe('getJob', () => {
    it('rejects when user has no studio', async () => {
      const { controller } = buildController();
      const req = { user: undefined } as any;
      await expect(controller.getJob(req, JOB_ID)).rejects.toThrow(ForbiddenException);
    });

    it('returns a completed job view', async () => {
      const completed: AiJobView = {
        ...baseView,
        status: 'completed',
        progress: 100,
        result: { content: 'summary', disclaimer: 'da verificare', warnings: [] },
        completedAt: new Date('2026-04-27T10:00:05Z'),
      };
      const { controller, pipeline } = buildController(completed);
      const req = { user: { studioId: STUDIO_ID } } as any;
      const res = await controller.getJob(req, JOB_ID);

      expect(pipeline.getJob).toHaveBeenCalledWith(JOB_ID, STUDIO_ID);
      expect(res.status).toBe('completed');
      expect(res.result).toMatchObject({ content: 'summary', disclaimer: 'da verificare' });
      expect(res.completedAt).toBe('2026-04-27T10:00:05.000Z');
    });

    it('propagates NotFoundException from pipeline', async () => {
      const { controller, pipeline } = buildController();
      pipeline.getJob.mockImplementationOnce(() => Promise.reject(new NotFoundException()));
      const req = { user: { studioId: STUDIO_ID } } as any;
      await expect(controller.getJob(req, JOB_ID)).rejects.toThrow(NotFoundException);
    });
  });
});
