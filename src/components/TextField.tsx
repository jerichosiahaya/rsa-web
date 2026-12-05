import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Icon } from "./Icon";

// Controls that always display a value need the label floated from the start.
const ALWAYS_FLOAT = new Set(["date", "time", "datetime-local", "month"]);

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
  const float = ALWAYS_FLOAT.has(type) ? " always-float" : "";
  return (
    <div className="field">
      <div className={`field-box${float}`}>
        <input id={inputId} name={name} type={type} placeholder=" " aria-describedby={supporting ? `${inputId}-sup` : undefined} {...input} />
        <label htmlFor={inputId}>
          {label}
          {input.required ? "*" : ""}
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
        <textarea id={inputId} name={name} placeholder=" " rows={3} {...rest} />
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
      <div className="field-box always-float">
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
