'use client';

// Drop-in per `<Label> + <Input>` con validazione client integrata.
//
// Selettore validatore via prop `type`:
//   - 'email'    -> validators.email()
//   - 'tel'      -> validators.phone()
//   - 'password' -> validators.password()
//   - 'cap'      -> validators.cap()
//   - 'cf'       -> validators.codiceFiscale()
//   - 'piva'     -> validators.partitaIva()
//   - 'iban'     -> validators.iban()
//   - 'totp'     -> validators.totp()
//   - 'number'   -> validators.number()
//   - 'text'     -> nessun formato di default
//
// Validatori extra possono essere passati con la prop `validator`.
// `required` aggiunge `validators.required()` in coda.

import { type ChangeEvent, type ReactElement, type ReactNode, useId, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/ui/form-field';
import { validators, type Validator } from '@/lib/validators';

export type TextFieldType = 'text' | 'email' | 'password' | 'tel' | 'number' | 'cap' | 'cf' | 'piva' | 'iban' | 'totp';

interface TextFieldProps {
  label?: ReactNode;
  type?: TextFieldType;
  name?: string;
  id?: string;
  value: string | number;
  // `onChange`  -> event-style (drop-in con `<Input>`)
  // `onValueChange` -> value-style (preferred, riceve direttamente la stringa)
  // Se entrambe sono fornite vince `onValueChange`.
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  onValueChange?: (value: string) => void;
  onBlur?: () => void;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  hint?: ReactNode;
  className?: string;
  inputClassName?: string;
  autoComplete?: string;
  inputMode?: 'text' | 'email' | 'tel' | 'numeric' | 'decimal';
  maxLength?: number;
  minLength?: number;
  pattern?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  autoFocus?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  validator?: Validator;
  externalError?: string | null;
}

function builtinValidatorFor(type: TextFieldType): Validator | null {
  switch (type) {
    case 'email':
      return validators.email();
    case 'tel':
      return validators.phone();
    case 'password':
      return validators.password();
    case 'cap':
      return validators.cap();
    case 'cf':
      return validators.codiceFiscale();
    case 'piva':
      return validators.partitaIva();
    case 'iban':
      return validators.iban();
    case 'totp':
      return validators.totp();
    case 'number':
      return validators.number() as Validator;
    default:
      return null;
  }
}

function buildValidator(type: TextFieldType, required: boolean, custom?: Validator): Validator {
  const list: Validator[] = [];
  if (required) {
    list.push(validators.required() as Validator);
  }
  const builtin = builtinValidatorFor(type);
  if (builtin) {
    list.push(builtin);
  }
  if (custom) {
    list.push(custom);
  }
  if (list.length === 0) {
    return () => null;
  }
  return validators.compose(...list);
}

function htmlInputType(type: TextFieldType): string {
  switch (type) {
    case 'cap':
    case 'cf':
    case 'piva':
    case 'iban':
    case 'totp':
      return 'text';
    default:
      return type;
  }
}

export function TextField({
  label,
  type = 'text',
  name,
  id,
  value,
  onChange,
  onValueChange,
  onBlur,
  required,
  disabled,
  readOnly,
  placeholder,
  hint,
  className,
  inputClassName,
  autoComplete,
  inputMode,
  maxLength,
  minLength,
  pattern,
  min,
  max,
  step,
  autoFocus,
  onKeyDown,
  validator,
  externalError,
}: TextFieldProps): ReactElement {
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-${name ?? 'field'}`;
  const [touched, setTouched] = useState(false);

  const stringValue = typeof value === 'number' ? String(value) : value;
  const validate = useMemo(() => buildValidator(type, Boolean(required), validator), [type, required, validator]);
  const error = externalError !== undefined ? externalError : validate(stringValue);
  const showError = Boolean(error) && touched;

  function handleInputChange(e: ChangeEvent<HTMLInputElement>): void {
    if (onValueChange) {
      onValueChange(e.target.value);
      return;
    }
    onChange?.(e);
  }

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      error={error}
      touched={touched}
      required={required}
      hint={hint}
      className={className}
    >
      <Input
        id={inputId}
        name={name}
        type={htmlInputType(type)}
        value={stringValue}
        onChange={handleInputChange}
        onBlur={() => {
          setTouched(true);
          onBlur?.();
        }}
        aria-invalid={showError}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        minLength={minLength}
        pattern={pattern}
        min={min}
        max={max}
        step={step}
        autoFocus={autoFocus}
        onKeyDown={onKeyDown}
        className={inputClassName}
      />
    </FormField>
  );
}

// Utility: marca tutti i campi come touched (es. su submit)
export function markAllTouched(setTouchedFns: Array<(v: boolean) => void>): void {
  setTouchedFns.forEach((fn) => {
    fn(true);
  });
}
