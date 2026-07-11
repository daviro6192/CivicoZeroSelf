import {
  applyDecorators,
  Get,
  Post,
  Patch,
  Delete,
  SetMetadata,
  UsePipes,
  ValidationPipe,
  HttpCode,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiBody, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Role } from '../types/enums';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface ParamDefinition {
  type: 'uuid' | 'string' | 'number';
  description: string;
}

interface QueryDefinition {
  type: 'string' | 'number' | 'uuid' | 'boolean';
  required?: boolean;
  default?: unknown;
  description?: string;
}

interface ControllerDefineOptions {
  method: HttpMethod;
  path?: string;
  summary: string;
  description?: string;
  isPublic?: boolean;
  allAuthenticated?: boolean;
  roles?: Role[];
  params?: Record<string, ParamDefinition>;
  query?: Record<string, QueryDefinition>;
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  request?: Function;
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  response?: Function;
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  responseItem?: Function;
  responseStatus?: number;
  errors?: number[];
  tags?: string[];
}

type AnyDecorator = MethodDecorator | ClassDecorator;

const HTTP_METHOD_MAP: Record<HttpMethod, (path?: string) => MethodDecorator> = {
  GET: (path?: string) => Get(path),
  POST: (path?: string) => Post(path),
  PATCH: (path?: string) => Patch(path),
  DELETE: (path?: string) => Delete(path),
};

const DEFAULT_STATUS: Record<HttpMethod, number> = {
  GET: 200,
  POST: 201,
  PATCH: 200,
  DELETE: 200,
};

const ERROR_DESCRIPTIONS: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

function buildBaseDecorators(options: ControllerDefineOptions, status: number): AnyDecorator[] {
  const decorators: AnyDecorator[] = [
    HTTP_METHOD_MAP[options.method](options.path),
    HttpCode(status),
    ApiOperation({ summary: options.summary, description: options.description }),
  ];
  if (options.tags) {
    decorators.push(ApiTags(...options.tags));
  }
  if (options.isPublic) {
    decorators.push(SetMetadata('isPublic', true) as MethodDecorator);
  }
  if (options.roles?.length) {
    decorators.push(SetMetadata('roles', options.roles) as MethodDecorator);
  }
  if (options.allAuthenticated || (!options.isPublic && !options.roles?.length)) {
    decorators.push(SetMetadata('allAuthenticated', true) as MethodDecorator);
  }
  return decorators;
}

function buildParamDecorators(options: ControllerDefineOptions): AnyDecorator[] {
  const decorators: AnyDecorator[] = [];
  if (options.params) {
    for (const [name, def] of Object.entries(options.params)) {
      decorators.push(
        ApiParam({ name, type: def.type === 'uuid' ? 'string' : def.type, description: def.description }),
      );
    }
  }
  if (options.query) {
    for (const [name, def] of Object.entries(options.query)) {
      decorators.push(
        ApiQuery({ name, type: def.type === 'uuid' ? 'string' : def.type, required: def.required ?? false }),
      );
    }
  }
  return decorators;
}

function buildBodyDecorators(options: ControllerDefineOptions): AnyDecorator[] {
  const needsValidation = options.request || options.method === 'POST' || options.method === 'PATCH';
  const decorators: AnyDecorator[] = [];
  if (options.request) {
    decorators.push(ApiBody({ type: options.request }));
  }
  if (needsValidation) {
    decorators.push(UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })));
  }
  return decorators;
}

function buildResponseDecorators(options: ControllerDefineOptions, status: number): AnyDecorator[] {
  const decorators: AnyDecorator[] = [];
  if (options.response) {
    decorators.push(ApiResponse({ status, type: options.response, description: 'Success' }));
  }
  if (options.errors) {
    for (const s of options.errors) {
      decorators.push(ApiResponse({ status: s, description: ERROR_DESCRIPTIONS[s] ?? `Error ${String(s)}` }));
    }
  }
  if (!options.isPublic) {
    decorators.push(ApiResponse({ status: 401, description: 'Unauthorized' }));
  }
  return decorators;
}

export function ControllerDefine(options: ControllerDefineOptions): MethodDecorator {
  const status = options.responseStatus ?? DEFAULT_STATUS[options.method];
  const decorators = [
    ...buildBaseDecorators(options, status),
    ...buildParamDecorators(options),
    ...buildBodyDecorators(options),
    ...buildResponseDecorators(options, status),
  ];
  return applyDecorators(...(decorators as ClassDecorator[]));
}

export type { ControllerDefineOptions, HttpMethod, ParamDefinition, QueryDefinition };
