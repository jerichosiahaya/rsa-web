import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Icon } from "./Icon";

type FieldProps = { label: string; name: string; supporting?: string };

/** M3 outlined text field with a floating label. */
export function TextField({
  label,
  name,
  supporting,
  id,
  type = "text",
  ...input
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const inputId = id ?? name;
  return (
    <div className="field">
      <div className="field-box">
        <input id={inputId} name={name} type={type} aria-describedby={supporting ? `${inputId}-sup` : undefined} {...input} />
        <label htmlFor={inputId}>
          {label}
          {input.required ? <span aria-hidden="true"> *</span> : null}
        </label>
      </div>
      {supporting && (
        <small className="supporting" id={`${inputId}-sup`}>
          {supporting}
        </small>
      )}
    </div>
  );
}

export function TextAreaField({
  label,
  name,
  supporting,
  id,
  ...rest
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const inputId = id ?? name;
  return (
    <div className="field">
      <div className="field-box">
        <textarea id={inputId} name={name} rows={3} {...rest} />
        <label htmlFor={inputId}>{label}</label>
      </div>
      {supporting && <small className="supporting">{supporting}</small>}
    </div>
  );
}

export function SelectField({
  label,
  name,
  supporting,
  id,
  options,
  ...rest
}: FieldProps & { options: { value: string; label: string }[] } & SelectHTMLAttributes<HTMLSelectElement>) {
  const inputId = id ?? name;
  return (
    <div className="field">
      <div className="field-box">
        <select id={inputId} name={name} {...rest}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <label htmlFor={inputId}>{label}</label>
        <span className="select-icon">
          <Icon name="chevron_left" />
        </span>
      </div>
      {supporting && <small className="supporting">{supporting}</small>}
    </div>
  );
}
