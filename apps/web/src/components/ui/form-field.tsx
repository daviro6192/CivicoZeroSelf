import { type ReactElement, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FormFieldProps {
  label?: ReactNode;
  htmlFor?: string;
  error?: string | null;
  touched?: boolean;
  required?: boolean;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}

function FieldFooter({
  error,
  touched,
  hint,
}: {
  error?: string | null;
  touched?: boolean;
  hint?: ReactNode;
}): ReactElement | null {
  if (error && touched) {
    return <p className="text-xs text-red-600">{error}</p>;
  }
  if (hint) {
    return <p className="text-xs text-muted-foreground">{hint}</p>;
  }
  return null;
}

export function FormField({
  label,
  htmlFor,
  error,
  touched,
  required,
  hint,
  className,
  children,
}: FormFieldProps): ReactElement {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-medium leading-none">
          {label}
          {required && <span className="text-red-600 ml-0.5">*</span>}
        </label>
      )}
      {children}
      <FieldFooter error={error} touched={touched} hint={hint} />
    </div>
  );
}
