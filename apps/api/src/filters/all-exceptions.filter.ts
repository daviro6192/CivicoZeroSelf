import { Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';

interface NormalizedError {
  status: number;
  body: Record<string, unknown> | string;
}

function mapPrismaErrorCode(code: string | undefined): NormalizedError | null {
  if (code === 'P2023' || code === 'P2033') {
    return {
      status: HttpStatus.BAD_REQUEST,
      body: { statusCode: HttpStatus.BAD_REQUEST, message: 'Identificativo non valido' },
    };
  }
  if (code === 'P2025') {
    return {
      status: HttpStatus.NOT_FOUND,
      body: { statusCode: HttpStatus.NOT_FOUND, message: 'Risorsa non trovata' },
    };
  }
  if (code === 'P2002') {
    return {
      status: HttpStatus.CONFLICT,
      body: { statusCode: HttpStatus.CONFLICT, message: 'Valore gia esistente' },
    };
  }
  if (code === 'P2003') {
    return {
      status: HttpStatus.CONFLICT,
      body: {
        statusCode: HttpStatus.CONFLICT,
        message: 'Impossibile eliminare: la risorsa ha dipendenze collegate',
      },
    };
  }
  return null;
}

function isPrismaErrorLike(exception: unknown): boolean {
  if (exception instanceof Prisma.PrismaClientKnownRequestError) {
    return true;
  }
  if (exception instanceof Prisma.PrismaClientValidationError) {
    return true;
  }
  if (!(exception instanceof Error)) {
    return false;
  }
  const name = (exception as { name?: string }).name;
  if (name === 'PrismaClientKnownRequestError' || name === 'PrismaClientValidationError') {
    return true;
  }
  return /Invalid \`prisma\./.test(exception.message);
}

@Catch()
export class AllExceptionsFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const normalized = this.normalize(exception);
    this.logException(exception, normalized.status, request);

    const body =
      typeof normalized.body === 'string'
        ? { statusCode: normalized.status, message: normalized.body }
        : normalized.body;

    const isProd = process.env.NODE_ENV === 'production';
    const responseBody = isProd ? body : { ...body, stack: exception instanceof Error ? exception.stack : undefined };

    response.status(normalized.status).json(responseBody);
  }

  private normalize(exception: unknown): NormalizedError {
    if (exception instanceof HttpException) {
      return { status: exception.getStatus(), body: exception.getResponse() as Record<string, unknown> | string };
    }
    const prismaError = this.normalizePrismaError(exception);
    if (prismaError) {
      return prismaError;
    }
    if (this.isPayloadTooLargeError(exception)) {
      return {
        status: HttpStatus.PAYLOAD_TOO_LARGE,
        body: { statusCode: HttpStatus.PAYLOAD_TOO_LARGE, message: 'Payload troppo grande' },
      };
    }
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' },
    };
  }

  private normalizePrismaError(exception: unknown): NormalizedError | null {
    if (!isPrismaErrorLike(exception)) {
      return null;
    }
    const name = (exception as { name?: string }).name;
    const code = (exception as { code?: string }).code;
    const byCode = mapPrismaErrorCode(code);
    if (byCode) {
      return byCode;
    }
    if (
      name === 'PrismaClientValidationError' ||
      (exception instanceof Error && /invalid.+(input|argument)/i.test(exception.message))
    ) {
      return {
        status: HttpStatus.BAD_REQUEST,
        body: { statusCode: HttpStatus.BAD_REQUEST, message: 'Dati non validi' },
      };
    }
    return null;
  }

  private isPayloadTooLargeError(exception: unknown): boolean {
    if (!(exception instanceof Error)) {
      return false;
    }
    const err = exception as Error & { type?: string; status?: number };
    return err.type === 'entity.too.large' || err.status === HttpStatus.PAYLOAD_TOO_LARGE;
  }

  private logException(exception: unknown, status: number, request: Request): void {
    if (status >= 500) {
      const err = exception instanceof Error ? exception : new Error('Unknown error');
      this.logger.error(err.message, err.stack);
      return;
    }

    if (status < 400) {
      return;
    }

    const errMessage = exception instanceof HttpException ? exception.message : 'Unknown error';
    const detail = `${request.method} ${request.url} ${String(status)} - ${errMessage}`;

    if (status === 404) {
      this.logger.debug(detail);
    } else {
      this.logger.warn(detail);
    }
  }
}
