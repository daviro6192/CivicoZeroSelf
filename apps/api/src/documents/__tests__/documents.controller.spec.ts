jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(() => Promise.resolve(Buffer.from('pdf'))),
  Document: 'Document',
  Page: 'Page',
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (s: unknown) => s },
}));

jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  UploadDocumentDto: class {},
  UpdateDocumentDto: class {},
  DocumentResponseDto: class {},
  ListDocumentsQueryDto: class {},
  PaginatedResponseDto: class {},
  RegistroQueryDto: class {},
}));

import { PassThrough } from 'node:stream';
import { DocumentsController } from '../documents.controller';

const MOCK_DOC = {
  id: 'doc1',
  name: 'Bilancio',
  category: 'bilancio',
  type: 'application/pdf',
  size: 100,
  buildingId: 'b1',
  buildingName: 'Aurora',
  uploadedBy: 'u1',
  uploadedByName: 'Marco Rossi',
  notes: undefined,
  tags: [],
  createdAt: '2026-04-09T00:00:00Z',
};
const MOCK_LIST = {
  data: [MOCK_DOC],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};

function createMocks() {
  const pdfStream = {
    pipe: jest.fn(),
  };
  return {
    documentsService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      get: jest.fn(() => Promise.resolve(MOCK_DOC)),
      upload: jest.fn(() => Promise.resolve(MOCK_DOC)),
      update: jest.fn(() => Promise.resolve(MOCK_DOC)),
      delete: jest.fn(() => Promise.resolve()),
      download: jest.fn(() =>
        Promise.resolve({ buffer: Buffer.from('hello'), mimeType: 'application/pdf', name: 'test.pdf' }),
      ),
      getRegistroData: jest.fn(() =>
        Promise.resolve({
          building: { name: 'Aurora', address: 'Via Roma', city: 'Milano', cap: '20100' },
          entries: [],
        }),
      ),
    },
    pdfService: {
      generate: jest.fn(() => pdfStream),
    },
    pdfStream,
  };
}

function mockReq(role = 'admin', studioId: string | null = 'st1') {
  return {
    user: { id: 'u1', email: 'a@b.com', role, studioId, sessionId: 's1' },
  } as never;
}

function mockRes() {
  const headers: Record<string, string> = {};
  return {
    setHeader: jest.fn((key: string, value: string) => {
      headers[key] = value;
    }),
    end: jest.fn(),
    headers,
  } as never;
}

describe('DocumentsController', () => {
  let controller: DocumentsController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    const aiPipeline = {
      enqueue: jest.fn(() =>
        Promise.resolve({
          jobId: 'j1',
          status: 'queued',
          progress: 0,
          step: null,
          operationType: 'document_analysis',
          result: null,
          error: null,
          createdAt: new Date(),
          completedAt: null,
        }),
      ),
    };
    const fileExtractor = { extract: jest.fn(() => Promise.resolve({ text: 'x', warnings: [] })) };
    controller = new DocumentsController(
      mocks.documentsService as never,
      mocks.pdfService as never,
      aiPipeline as never,
      fileExtractor as never,
    );
  });

  it('list delegates user and query to service', async () => {
    const result = await controller.list(mockReq(), {} as never);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.documentsService.list).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'u1', role: 'admin' }),
      expect.anything(),
    );
  });

  it('upload passes file dto and studio to service', async () => {
    const file = { buffer: Buffer.from('x'), originalname: 'a.pdf', size: 1, mimetype: 'application/pdf' };
    const dto = { name: 'doc', category: 'bilancio', buildingId: 'b1' };
    const result = await controller.upload(mockReq(), file as never, dto as never);
    expect(result).toEqual(MOCK_DOC);
    expect(mocks.documentsService.upload).toHaveBeenCalledWith('st1', 'u1', dto, file);
  });

  it('upload throws when user has no studio', async () => {
    const file = { buffer: Buffer.from('x'), originalname: 'a.pdf', size: 1, mimetype: 'application/pdf' };
    await expect(controller.upload(mockReq('admin', null), file as never, {} as never)).rejects.toThrow(
      'No studio associated',
    );
  });

  it('get delegates to service', async () => {
    const result = await controller.get(mockReq(), 'doc1');
    expect(result).toEqual(MOCK_DOC);
    expect(mocks.documentsService.get).toHaveBeenCalledWith('doc1', expect.objectContaining({ id: 'u1' }));
  });

  it('update delegates patch dto', async () => {
    const result = await controller.update(mockReq(), 'doc1', { name: 'Updated' } as never);
    expect(result).toEqual(MOCK_DOC);
    expect(mocks.documentsService.update).toHaveBeenCalledWith('doc1', expect.objectContaining({ id: 'u1' }), {
      name: 'Updated',
    });
  });

  it('delete returns success message', async () => {
    const result = await controller.delete(mockReq(), 'doc1');
    expect(result).toEqual({ message: 'Document deleted' });
  });

  it('download writes headers and pipes buffer stream to response', async () => {
    const stream = new PassThrough();
    const setHeader = jest.fn();
    const res = Object.assign(stream, { setHeader }) as never;
    const chunks: Buffer[] = [];
    stream.on('data', (chunk: Buffer) => chunks.push(chunk));
    await controller.download(mockReq(), 'doc1', res);
    await new Promise<void>((resolve) => stream.on('end', resolve));
    expect(setHeader).toHaveBeenCalledWith('Content-Type', 'application/pdf');
    expect(setHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="test.pdf"; filename*=UTF-8\'\'test.pdf',
    );
    expect(Buffer.concat(chunks)).toEqual(Buffer.from('hello'));
  });

  it('exportRegistro pipes pdf stream to response with correct headers', async () => {
    const res = mockRes();
    await controller.exportRegistro(mockReq(), 'b1', { type: 'verbali' } as never, res);
    expect(mocks.documentsService.getRegistroData).toHaveBeenCalledWith('b1', 'verbali', 'st1');
    expect(mocks.pdfService.generate).toHaveBeenCalled();
    expect((res as never as { setHeader: jest.Mock }).setHeader).toHaveBeenCalledWith(
      'Content-Type',
      'application/pdf',
    );
    expect((res as never as { setHeader: jest.Mock }).setHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="registro-verbali-aurora.pdf"; filename*=UTF-8\'\'registro-verbali-aurora.pdf',
    );
    expect(mocks.pdfStream.pipe).toHaveBeenCalledWith(res);
  });
});
