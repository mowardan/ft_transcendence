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
    <div className={`flex flex-col gap-1.5 w-full ${className}`.trim()}>
      <label htmlFor={inputId} className="text-sm font-medium text-text">
        {label}
        {required && showAsterisk && " *"}
      </label>

      {leftIcon ? (
        <div className="relative flex items-center w-full">
          <span className="absolute left-3 rtl:left-auto rtl:right-3 inline-flex items-center justify-center pointer-events-none text-text-muted z-10" aria-hidden="true">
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
            className="w-full h-10 !pl-10 rtl:!pl-3 rtl:!pr-10 px-3 text-sm bg-surface text-text border border-border rounded-sm transition-colors duration-150 focus:outline-none focus:border-text disabled:opacity-70 disabled:cursor-not-allowed"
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
          className="w-full h-10 px-3 text-sm bg-surface text-text border border-border rounded-sm transition-colors duration-150 focus:outline-none focus:border-text disabled:opacity-70 disabled:cursor-not-allowed"
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? errorId : undefined
          }
        />
      )}

      {error && (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-danger text-[0.825rem] mt-1 font-medium">
          <AlertCircle size={14} />
          <span>{error}</span>
        </p>
      )}

      {helperText && !error && (
        <p className="text-[0.8rem] text-text-muted mt-0.5">
          <span>{helperText}</span>
        </p>
      )}
    </div>
  );
}

export default Input;
