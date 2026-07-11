import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AllExceptionsFilter } from '../all-exceptions.filter';

function buildPrismaError(code: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('prisma err', { code, clientVersion: 'test' });
}

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;
  let mockHost: ArgumentsHost;
  let loggerSpy: { error: jest.Mock; warn: jest.Mock; debug: jest.Mock };

  beforeEach(() => {
    filter = new AllExceptionsFilter();
    loggerSpy = {
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
    };
    (filter as any).logger = loggerSpy;

    mockJson = jest.fn();
    mockStatus = jest.fn(() => ({ json: mockJson }));
    mockHost = {
      switchToHttp: () => ({
        getRequest: () => ({ method: 'GET', url: '/test' }),
        getResponse: () => ({ status: mockStatus }),
      }),
      getArgs: jest.fn(),
      getArgByIndex: jest.fn(),
      switchToRpc: jest.fn(),
      switchToWs: jest.fn(),
      getType: jest.fn(),
    } as unknown as ArgumentsHost;
  });

  it('logs error for 5xx exceptions', () => {
    const exception = new Error('Something broke');

    filter.catch(exception, mockHost);

    expect(loggerSpy.error).toHaveBeenCalledWith('Something broke', exception.stack);
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('logs warn for 401 Unauthorized', () => {
    const exception = new HttpException('Unauthorized', HttpStatus.UNAUTHORIZED);

    filter.catch(exception, mockHost);

    expect(loggerSpy.warn).toHaveBeenCalledWith('GET /test 401 - Unauthorized');
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
  });

  it('logs warn for 403 Forbidden', () => {
    const exception = new HttpException('Forbidden', HttpStatus.FORBIDDEN);

    filter.catch(exception, mockHost);

    expect(loggerSpy.warn).toHaveBeenCalledWith('GET /test 403 - Forbidden');
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
  });

  it('logs debug for 404 Not Found', () => {
    const exception = new HttpException('Not Found', HttpStatus.NOT_FOUND);

    filter.catch(exception, mockHost);

    expect(loggerSpy.debug).toHaveBeenCalledWith('GET /test 404 - Not Found');
    expect(loggerSpy.warn).not.toHaveBeenCalled();
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
  });

  it('logs warn for 400 Bad Request', () => {
    const exception = new HttpException('Bad Request', HttpStatus.BAD_REQUEST);

    filter.catch(exception, mockHost);

    expect(loggerSpy.warn).toHaveBeenCalledWith('GET /test 400 - Bad Request');
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
  });

  it('does not log warn or debug for 5xx errors', () => {
    const exception = new HttpException('Internal', HttpStatus.INTERNAL_SERVER_ERROR);

    filter.catch(exception, mockHost);

    expect(loggerSpy.warn).not.toHaveBeenCalled();
    expect(loggerSpy.debug).not.toHaveBeenCalled();
    expect(loggerSpy.error).toHaveBeenCalled();
  });

  it('returns response body with status code', () => {
    const exception = new HttpException('Forbidden', HttpStatus.FORBIDDEN);

    filter.catch(exception, mockHost);

    expect(mockJson).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403, message: 'Forbidden' }));
  });

  it('maps prisma P2023 uuid malformato to 400', () => {
    filter.catch(buildPrismaError('P2023'), mockHost);
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(mockJson).toHaveBeenCalledWith(expect.objectContaining({ message: 'Identificativo non valido' }));
  });

  it('maps prisma P2025 record not found to 404', () => {
    filter.catch(buildPrismaError('P2025'), mockHost);
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
  });

  it('maps prisma P2002 unique constraint to 409', () => {
    filter.catch(buildPrismaError('P2002'), mockHost);
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.CONFLICT);
  });

  it('maps prisma P2003 foreign key to 409 with deps message', () => {
    filter.catch(buildPrismaError('P2003'), mockHost);
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Impossibile eliminare: la risorsa ha dipendenze collegate' }),
    );
  });

  it('maps entity.too.large to 413', () => {
    const err = Object.assign(new Error('payload too big'), { type: 'entity.too.large' });
    filter.catch(err, mockHost);
    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.PAYLOAD_TOO_LARGE);
  });
});
