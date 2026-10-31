import React from "react";
import { AlertCircle } from "lucide-react";

type InputProps = {
  id?: string;
  label: string;
  type?: string;
  value?: string;
  onChange?: (
    event: React.ChangeEvent<HTMLInputElement>
  ) => void;
  required?: boolean;
  showAsterisk?: boolean;
  error?: string;
  leftIcon?: React.ReactNode;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  helperText?: string;
};

function Input({
  id,
  label,
  type = "text",
  value,
  onChange,
  required = false,
  showAsterisk = true,
  error,
  leftIcon,
  className = "",
  placeholder,
  disabled = false,
  readOnly = false,
  helperText,
}: InputProps) {
  const inputId = id || `input-${label.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
  const errorId = `${inputId}-error`;

  return (
    <div className={`input-group ${className}`.trim()}>
      <label htmlFor={inputId}>
        {label}
        {required && showAsterisk && " *"}
      </label>

      {leftIcon ? (
        <div className="input-with-icon">
          <span className="input-left-icon" aria-hidden="true">
            {leftIcon}
          </span>
          <input
            id={inputId}
            type={type}
            value={value}
            onChange={onChange}
            required={required}
            placeholder={placeholder}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error ? errorId : undefined
            }
          />
        </div>
      ) : (
        <input
          id={inputId}
          type={type}
          value={value}
          onChange={onChange}
          required={required}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? errorId : undefined
          }
        />
      )}

      {error && (
        <p id={errorId} role="alert" className="input-field-error">
          <AlertCircle size={14} />
          <span>{error}</span>
        </p>
      )}

      {helperText && !error && (
        <p className="input-field-helper">
          <span>{helperText}</span>
        </p>
      )}
    </div>
  );
}

export default Input;