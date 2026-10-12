type ButtonProps = {
  children: React.ReactNode;
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
};

function Button({
  children,
  type = "button",
  onClick,
  disabled = false,
  className = "button-primary",
}: ButtonProps) {
  const combinedClassName = className.includes("button-primary")
    ? className
    : `button-primary ${className}`.trim();

  return (
    <button
      type={type}
      className={combinedClassName}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export default Button;