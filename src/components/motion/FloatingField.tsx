import { useId, useState } from "react";

interface FloatingFieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email";
  autoComplete?: string;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  required?: boolean;
}

export function FloatingField({ label, name, value, onChange, type = "text", autoComplete, multiline, rows = 4, maxLength, required }: FloatingFieldProps) {
  const id = useId();
  const [focus, setFocus] = useState(false);
  const shared = {
    id,
    name,
    value,
    required,
    maxLength,
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
  };
  return (
    <div className={`field ${focus || value ? "is-up" : ""} ${focus ? "is-focus" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea rows={rows} {...shared} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input type={type} autoComplete={autoComplete} {...shared} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}
