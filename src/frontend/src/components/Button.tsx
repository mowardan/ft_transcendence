import React from "react";

export type ButtonProps = {
  children: React.ReactNode;
  type?: "button" | "submit" | "reset";
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  className?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  title?: string;
};

const variantStyles: Record<string, string> = {
  primary:
    "bg-button-bg text-button-text border border-button-bg hover:not-disabled:bg-button-hover hover:not-disabled:border-button-hover",
  secondary:
    "bg-surface text-text border border-border hover:not-disabled:bg-bg hover:not-disabled:border-text",
  outline:
    "bg-transparent text-text border border-border hover:not-disabled:bg-bg hover:not-disabled:border-text-muted",
  ghost:
    "bg-transparent text-text border border-transparent hover:not-disabled:bg-bg",
  danger:
    "bg-danger text-white border border-danger hover:not-disabled:bg-danger-hover hover:not-disabled:border-danger-hover",
};

const sizeStyles: Record<string, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-base gap-2.5",
};

export function Button({
  children,
  type = "button",
  onClick,
  disabled = false,
  className = "",
  variant = "primary",
  size = "md",
  title,
}: ButtonProps) {
  const combinedClassName =
    `inline-flex items-center justify-center font-medium rounded-sm cursor-pointer transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed select-none ${variantStyles[variant] || variantStyles.primary} ${sizeStyles[size] || sizeStyles.md} ${className}`.trim();

  return (
    <button
      type={type}
      className={combinedClassName}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {children}
    </button>
  );
}

export default Button;
