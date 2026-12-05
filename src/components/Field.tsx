import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; hint?: string };

export function Field({ label, name, hint, id, ...input }: Props) {
  const inputId = id ?? name;
  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <input id={inputId} name={name} {...input} />
      {hint && <small className="hint">{hint}</small>}
    </div>
  );
}

export function TextArea({
  label,
  name,
  id,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; name: string }) {
  const inputId = id ?? name;
  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <textarea id={inputId} name={name} rows={3} {...rest} />
    </div>
  );
}

/** Read-only label/value pair. */
export function Info({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="info">
      <span className="info-label">{label}</span>
      <span className="info-value">{value === null || value === undefined || value === "" ? "-" : value}</span>
    </div>
  );
}
