import { AlertCircle } from "lucide-react";

type ErrorMessageProps = {
  message: string;
  className?: string;
};

function ErrorMessage({
  message,
  className = "",
}: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className={`feedback-alert error animate-fade-in ${className}`.trim()}
    >
      <AlertCircle size={18} />
      <span>{message}</span>
    </div>
  );
}

export default ErrorMessage;