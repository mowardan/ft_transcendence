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
  const variantClass =
    variant === "outline"
      ? "button-outline"
      : variant === "secondary"
        ? "button-secondary"
        : variant === "ghost"
          ? "button-ghost"
          : variant === "danger"
            ? "button-danger"
            : "button-primary";
  const sizeClass = size === "sm" ? "button-sm" : size === "lg" ? "button-lg" : "";
  const combinedClassName = `${variantClass} ${sizeClass} ${className}`.trim();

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