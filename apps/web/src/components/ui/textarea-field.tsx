'use client';

// Drop-in per `<Label> + <Textarea>` con FormField + aria-invalid.
// Validazione tramite prop `validator`, oppure `required` + `minLength` + `maxLength`.

import { type ChangeEvent, type ReactElement, type ReactNode, useId, useMemo, useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/components/ui/form-field';
import { validators, type Validator } from '@/lib/validators';

interface TextareaFieldProps {
  label?: ReactNode;
  name?: string;
  id?: string;
  value: string;
  onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  onValueChange?: (value: string) => void;
  onBlur?: () => void;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  hint?: ReactNode;
  className?: string;
  textareaClassName?: string;
  rows?: number;
  maxLength?: number;
  minLength?: number;
  validator?: Validator;
  externalError?: string | null;
}

function buildValidator(required: boolean, minLength?: number, maxLength?: number, custom?: Validator): Validator {
  const list: Validator[] = [];
  if (required) {
    list.push(validators.required() as Validator);
  }
  if (minLength !== undefined) {
    list.push(validators.minLength(minLength));
  }
  if (maxLength !== undefined) {
    list.push(validators.maxLength(maxLength));
  }
  if (custom) {
    list.push(custom);
  }
  if (list.length === 0) {
    return () => null;
  }
  return validators.compose(...list);
}

export function TextareaField({
  label,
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
  textareaClassName,
  rows,
  maxLength,
  minLength,
  validator,
  externalError,
}: TextareaFieldProps): ReactElement {
  const generatedId = useId();
  const inputId = id ?? `${generatedId}-${name ?? 'textarea'}`;
  const [touched, setTouched] = useState(false);

  const validate = useMemo(
    () => buildValidator(Boolean(required), minLength, maxLength, validator),
    [required, minLength, maxLength, validator],
  );
  const error = externalError !== undefined ? externalError : validate(value);
  const showError = Boolean(error) && touched;

  function handleChange(e: ChangeEvent<HTMLTextAreaElement>): void {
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
      <Textarea
        id={inputId}
        name={name}
        value={value}
        onChange={handleChange}
        onBlur={() => {
          setTouched(true);
          onBlur?.();
        }}
        aria-invalid={showError}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder}
        rows={rows}
        maxLength={maxLength}
        minLength={minLength}
        className={textareaClassName}
      />
    </FormField>
  );
}
