import { ConfigService } from '@nestjs/config';
import { S3StorageService } from '../s3-storage.service';

const sendMock = jest.fn();

jest.mock('@aws-sdk/client-s3', () => {
  class S3ServiceException extends Error {
    $metadata: { httpStatusCode?: number } = {};
    constructor(message: string) {
      super(message);
    }
  }
  return {
    S3Client: jest.fn().mockImplementation(() => ({ send: sendMock })),
    PutObjectCommand: jest.fn().mockImplementation((input) => ({ type: 'put', input })),
    GetObjectCommand: jest.fn().mockImplementation((input) => ({ type: 'get', input })),
    DeleteObjectCommand: jest.fn().mockImplementation((input) => ({ type: 'delete', input })),
    HeadObjectCommand: jest.fn().mockImplementation((input) => ({ type: 'head', input })),
    S3ServiceException,
  };
});

describe('S3StorageService', () => {
  let service: S3StorageService;

  beforeEach(() => {
    sendMock.mockReset();
    process.env.S3_ACCESS_KEY = 'test-key';
    process.env.S3_SECRET_KEY = 'test-secret';
    const config = {
      get: jest.fn((key: string) => {
        if (key === 'S3_BUCKET_DOCUMENTS') {
          return 'documents';
        }
        if (key === 'S3_ENDPOINT') {
          return 'http://localhost:3900';
        }
        if (key === 'S3_REGION') {
          return 'garage';
        }
        return undefined;
      }),
    };
    service = new S3StorageService(config as unknown as ConfigService);
    service.onModuleInit();
  });

  describe('put', () => {
    it('sends PutObjectCommand with bucket key body and content type', async () => {
      sendMock.mockResolvedValue({});
      const body = Buffer.from('content');
      await service.put('docs/file.pdf', body, 'application/pdf');
      expect(sendMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'put',
          input: { Bucket: 'documents', Key: 'docs/file.pdf', Body: body, ContentType: 'application/pdf' },
        }),
      );
    });
  });

  describe('get', () => {
    it('reads body stream and returns concatenated buffer', async () => {
      async function* makeStream() {
        yield Buffer.from('hello ');
        yield Buffer.from('world');
      }
      sendMock.mockResolvedValue({ Body: makeStream() });
      const result = await service.get('docs/file.pdf');
      expect(result.toString()).toBe('hello world');
    });

    it('throws when response has no body', async () => {
      sendMock.mockResolvedValue({});
      await expect(service.get('docs/missing.pdf')).rejects.toThrow('Object docs/missing.pdf has no body');
    });
  });

  describe('delete', () => {
    it('sends DeleteObjectCommand', async () => {
      sendMock.mockResolvedValue({});
      await service.delete('docs/file.pdf');
      expect(sendMock).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'delete',
          input: { Bucket: 'documents', Key: 'docs/file.pdf' },
        }),
      );
    });
  });

  describe('exists', () => {
    it('returns true when HeadObject succeeds', async () => {
      sendMock.mockResolvedValue({});
      expect(await service.exists('docs/file.pdf')).toBe(true);
    });

    it('returns false when HeadObject returns 404', async () => {
      const { S3ServiceException } = jest.requireMock('@aws-sdk/client-s3') as {
        S3ServiceException: new (msg: string) => Error & { $metadata: { httpStatusCode: number } };
      };
      const err = new S3ServiceException('Not Found');
      err.$metadata.httpStatusCode = 404;
      sendMock.mockRejectedValue(err);
      expect(await service.exists('docs/missing.pdf')).toBe(false);
    });

    it('rethrows non-404 errors', async () => {
      const { S3ServiceException } = jest.requireMock('@aws-sdk/client-s3') as {
        S3ServiceException: new (msg: string) => Error & { $metadata: { httpStatusCode: number } };
      };
      const err = new S3ServiceException('Boom');
      err.$metadata.httpStatusCode = 500;
      sendMock.mockRejectedValue(err);
      await expect(service.exists('docs/file.pdf')).rejects.toThrow('Boom');
    });
  });
});
