import { useId, type InputHTMLAttributes, type SelectHTMLAttributes,
  type TextareaHTMLAttributes, type ReactNode } from 'react';

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
}

function Field({ id, label, hint, error, required, children }: FieldProps & {
  id: string; required?: boolean; children: ReactNode;
}) {
  return <div className="form-field">
    <label htmlFor={id}>{label}{required && <span aria-hidden="true"> *</span>}</label>
    {children}
    {hint && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
    {error && <p id={`${id}-error`} className="field-error" role="alert">{error}</p>}
  </div>;
}

function describedBy(id: string, hint?: string, error?: string, additional?: string) {
  return [hint && `${id}-hint`, error && `${id}-error`, additional].filter(Boolean).join(' ') || undefined;
}

export function TextField({ label, hint, error, id: suppliedId, className = '', ...props }:
  FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  return <Field id={id} label={label} hint={hint} error={error} required={props.required}>
    <input {...props} id={id} className={`input ${className}`} aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={describedBy(id, hint, error, props['aria-describedby'])} />
  </Field>;
}

export function SelectField({ label, hint, error, id: suppliedId, className = '', children, ...props }:
  FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  return <Field id={id} label={label} hint={hint} error={error} required={props.required}>
    <select {...props} id={id} className={`input ${className}`} aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={describedBy(id, hint, error, props['aria-describedby'])}>{children}</select>
  </Field>;
}

export function TextareaField({ label, hint, error, id: suppliedId, className = '', ...props }:
  FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generatedId = useId();
  const id = suppliedId ?? generatedId;
  return <Field id={id} label={label} hint={hint} error={error} required={props.required}>
    <textarea rows={4} {...props} id={id} className={`input ${className}`} aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={describedBy(id, hint, error, props['aria-describedby'])} />
  </Field>;
}
