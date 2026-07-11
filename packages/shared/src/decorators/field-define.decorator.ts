import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiPropertyOptions } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';
import {
  IsString,
  IsNumber,
  IsBoolean,
  IsEmail,
  IsUrl,
  IsIn,
  IsObject,
  IsOptional,
  IsNotEmpty,
  IsDefined,
  IsDateString,
  IsArray,
  MinLength,
  MaxLength,
  Min,
  Max,
  Matches,
  ValidateNested,
} from 'class-validator';

type PrimitiveType = 'string' | 'number' | 'float' | 'boolean' | 'date' | 'object';
// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
type DtoClass = Function;
type FieldType = PrimitiveType | DtoClass | [PrimitiveType] | [DtoClass];

interface FieldDefineOptions {
  description: string;
  type?: FieldType;
  required?: boolean;
  example?: unknown;
  format?: 'email' | 'uuid' | 'url' | 'phone' | 'iban' | 'piva' | 'cf';
  values?: readonly string[]; // replaces enum — as const array of allowed values
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  transform?: (params: { value: unknown }) => unknown;
  encrypted?: boolean; // marks field for db encryption (aes-256-gcm)
}

const FORMAT_VALIDATORS: Record<string, () => PropertyDecorator> = {
  email: () => IsEmail({}, { message: 'Email non valida' }),
  uuid: () =>
    Matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, {
      message: 'Identificativo non valido',
    }),
  url: () => IsUrl({ require_tld: false }, { message: 'URL non valido' }),
  phone: () => Matches(/^\+?[\d\s-]{7,15}$/, { message: 'Numero di telefono non valido' }),
  iban: () => Matches(/^[A-Z]{2}\d{2}[A-Z\d]{11,30}$/, { message: 'IBAN non valido' }),
  piva: () => Matches(/^\d{11}$/, { message: 'Partita IVA non valida (richieste 11 cifre numeriche)' }),
  cf: () =>
    Matches(/^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/i, {
      message: 'Codice fiscale non valido (formato non corretto)',
    }),
};

function resolveType(type: FieldType | undefined): {
  isArray: boolean;
  innerType: PrimitiveType | DtoClass | undefined;
} {
  if (type === undefined) {
    return { isArray: false, innerType: undefined };
  }
  if (Array.isArray(type)) {
    return { isArray: true, innerType: type[0] };
  }
  return { isArray: false, innerType: type };
}

function isPrimitive(t: PrimitiveType | DtoClass): t is PrimitiveType {
  return typeof t === 'string';
}

function buildPrimitiveValidators(primitive: PrimitiveType, each: boolean): PropertyDecorator[] {
  const opts = each ? { each: true } : {};
  switch (primitive) {
    case 'string':
      return [IsString({ ...opts, message: '$property deve essere una stringa' })];
    case 'number':
      return [IsNumber({}, { ...opts, message: '$property deve essere un numero valido' }), Type(() => Number)];
    case 'float':
      return [
        IsNumber({ maxDecimalPlaces: 5 }, { ...opts, message: '$property deve essere un numero decimale valido' }),
        Type(() => Number),
      ];
    case 'boolean':
      // No Type(() => Boolean): it would turn the query-string "false" into true.
      return [
        IsBoolean({ ...opts, message: '$property deve essere vero o falso' }),
        Transform(({ value }: { value: unknown }): unknown => {
          if (value === 'true') {
            return true;
          }
          if (value === 'false') {
            return false;
          }
          return value;
        }),
      ];
    case 'date':
      return [IsDateString({}, { ...opts, message: '$property deve essere una data valida' })];
    case 'object':
      return [IsObject({ ...opts, message: '$property deve essere un oggetto valido' })];
  }
}

function buildSwaggerOptions(options: FieldDefineOptions): ApiPropertyOptions {
  const { isArray, innerType } = resolveType(options.type);
  const swagger: ApiPropertyOptions = {
    description: options.description,
    example: options.example,
    required: options.required !== false,
  };
  if (options.values) {
    swagger.enum = [...options.values];
  }
  if (isArray) {
    swagger.isArray = true;
  }
  if (innerType && !isPrimitive(innerType)) {
    swagger.type = innerType;
  }
  return swagger;
}

function emptyStringToUndefined({ value }: { value: unknown }): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

function buildRequiredDecorators(options: FieldDefineOptions): PropertyDecorator[] {
  if (options.required === false) {
    return [
      Transform(emptyStringToUndefined, { toClassOnly: true }),
      IsOptional(),
      ApiPropertyOptional(buildSwaggerOptions(options)),
    ];
  }
  return [
    IsNotEmpty({ message: '$property è obbligatorio' }),
    IsDefined({ message: '$property è obbligatorio' }),
    ApiProperty(buildSwaggerOptions(options)),
  ];
}

function buildTypeValidators(options: FieldDefineOptions): PropertyDecorator[] {
  const { isArray, innerType } = resolveType(options.type);
  const decorators: PropertyDecorator[] = [];

  if (isArray) {
    decorators.push(IsArray({ message: '$property deve essere una lista' }));
  }

  if (innerType && isPrimitive(innerType)) {
    decorators.push(...buildPrimitiveValidators(innerType, isArray));
  } else if (innerType && !isPrimitive(innerType)) {
    decorators.push(ValidateNested(isArray ? { each: true } : {}));
    decorators.push(Type(() => innerType as new (...args: unknown[]) => unknown));
  } else if (!options.format && !options.values) {
    decorators.push(
      IsString(
        isArray
          ? { each: true, message: '$property deve essere una stringa' }
          : { message: '$property deve essere una stringa' },
      ),
    );
  }

  return decorators;
}

function buildConstraintDecorators(options: FieldDefineOptions): PropertyDecorator[] {
  const decorators: PropertyDecorator[] = [];
  if (options.values) {
    decorators.push(IsIn([...options.values], { message: '$property deve essere uno tra: $constraint1' }));
  }
  if (options.format) {
    const validator = FORMAT_VALIDATORS[options.format];
    if (validator) {
      decorators.push(validator());
    }
  }
  if (options.minLength !== undefined) {
    decorators.push(MinLength(options.minLength, { message: '$property deve avere almeno $constraint1 caratteri' }));
  }
  if (options.maxLength !== undefined) {
    decorators.push(
      MaxLength(options.maxLength, { message: '$property deve avere al massimo $constraint1 caratteri' }),
    );
  }
  if (options.min !== undefined) {
    decorators.push(Min(options.min, { message: '$property non può essere minore di $constraint1' }));
  }
  if (options.max !== undefined) {
    decorators.push(Max(options.max, { message: '$property non può essere maggiore di $constraint1' }));
  }
  if (options.pattern) {
    decorators.push(Matches(options.pattern, { message: '$property non è nel formato corretto' }));
  }
  if (options.transform) {
    decorators.push(Transform(options.transform));
  }
  return decorators;
}

export function FieldDefine(options: FieldDefineOptions): PropertyDecorator {
  return (target: object, propertyKey: string | symbol): void => {
    const decorators = [
      ...buildRequiredDecorators(options),
      ...buildTypeValidators(options),
      ...buildConstraintDecorators(options),
    ];
    const composed = applyDecorators(...(decorators as ClassDecorator[]));
    (composed as PropertyDecorator)(target, propertyKey);
  };
}

export type { FieldDefineOptions, FieldType, PrimitiveType };
