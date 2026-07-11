'use client';

// Hook condiviso per la validazione client dei form.
//
// Convenzione adottata in tutto il progetto:
//   - input invalido => bordo rosso (`aria-invalid="true"` + classi nel componente Input)
//   - helper text errore sotto il campo (componente FormField)
//   - submit disabilitato finche' tutti i required sono compilati e tutti i campi sono validi
//   - errore mostrato solo dopo blur (`touched`) o dopo submit
//
// Esempio:
//   const form = useFormValidation({
//     initial: { email: '', password: '' },
//     validators: {
//       email: validators.compose(validators.required(), validators.email()),
//       password: validators.compose(validators.required(), validators.password()),
//     },
//   });

import { useCallback, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import type { Validator } from '@/lib/validators';

export type ValidatorMap<T> = { [K in keyof T]?: Validator<T[K]> };
export type ErrorMap<T> = { [K in keyof T]?: string };
export type TouchedMap<T> = { [K in keyof T]?: boolean };

export interface UseFormValidationOptions<T extends Record<string, unknown>> {
  initial: T;
  validators?: ValidatorMap<T>;
  onSubmit?: (values: T) => void | Promise<void>;
}

export interface UseFormValidationResult<T extends Record<string, unknown>> {
  values: T;
  errors: ErrorMap<T>;
  touched: TouchedMap<T>;
  isValid: boolean;
  isDirty: boolean;
  setValue: (key: keyof T, value: T[keyof T]) => void;
  setValues: (partial: Partial<T>) => void;
  setError: (key: keyof T, error: string | null) => void;
  setErrors: (partial: ErrorMap<T>) => void;
  handleBlur: (key: keyof T) => void;
  handleSubmit: (e?: SyntheticEvent) => void;
  reset: (next?: T) => void;
}

function runAll<T extends Record<string, unknown>>(values: T, map: ValidatorMap<T> | undefined): ErrorMap<T> {
  if (!map) {
    return {};
  }
  const out: ErrorMap<T> = {};
  for (const key in map) {
    const fn = map[key];
    if (fn) {
      const err = fn(values[key]);
      if (err !== null) {
        out[key] = err;
      }
    }
  }
  return out;
}

function allTouched<T extends Record<string, unknown>>(values: T): TouchedMap<T> {
  const out: TouchedMap<T> = {};
  for (const key in values) {
    out[key] = true;
  }
  return out;
}

export function useFormValidation<T extends Record<string, unknown>>(
  options: UseFormValidationOptions<T>,
): UseFormValidationResult<T> {
  const initialRef = useRef(options.initial);
  const validatorsRef = useRef(options.validators);
  validatorsRef.current = options.validators;

  const [values, setValuesState] = useState(options.initial);
  const [errors, setErrorsState] = useState<ErrorMap<T>>({});
  const [touched, setTouchedState] = useState<TouchedMap<T>>({});

  const liveErrors = useMemo(() => runAll(values, validatorsRef.current), [values]);
  const isValid = Object.keys(liveErrors).length === 0;
  const isDirty = useMemo(() => {
    const initial = initialRef.current;
    return Object.keys(initial).some((k) => initial[k] !== values[k]);
  }, [values]);

  const setValue = useCallback((key: keyof T, value: T[keyof T]): void => {
    setValuesState((prev) => ({ ...prev, [key]: value }));
    const validator = validatorsRef.current?.[key];
    if (validator) {
      const err = validator(value);
      setErrorsState((prev) => ({ ...prev, [key]: err ?? undefined }));
    }
  }, []);

  const setValues = useCallback((partial: Partial<T>): void => {
    setValuesState((prev) => ({ ...prev, ...partial }));
  }, []);

  const setError = useCallback((key: keyof T, error: string | null): void => {
    setErrorsState((prev) => ({ ...prev, [key]: error ?? undefined }));
  }, []);

  const setErrors = useCallback((partial: ErrorMap<T>): void => {
    setErrorsState((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleBlur = useCallback(
    (key: keyof T): void => {
      setTouchedState((prev) => ({ ...prev, [key]: true }));
      const validator = validatorsRef.current?.[key];
      if (validator) {
        const err = validator(values[key]);
        setErrorsState((prev) => ({ ...prev, [key]: err ?? undefined }));
      }
    },
    [values],
  );

  const handleSubmit = useCallback(
    (e?: SyntheticEvent): void => {
      if (e) {
        e.preventDefault();
      }
      const allErrors = runAll(values, validatorsRef.current);
      setErrorsState(allErrors);
      setTouchedState(allTouched(values));
      if (Object.keys(allErrors).length === 0 && options.onSubmit) {
        void options.onSubmit(values);
      }
    },
    [values, options],
  );

  const reset = useCallback((next?: T): void => {
    const target = next ?? initialRef.current;
    initialRef.current = target;
    setValuesState(target);
    setErrorsState({});
    setTouchedState({});
  }, []);

  return {
    values,
    errors,
    touched,
    isValid,
    isDirty,
    setValue,
    setValues,
    setError,
    setErrors,
    handleBlur,
    handleSubmit,
    reset,
  };
}
