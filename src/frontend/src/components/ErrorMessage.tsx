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
      className={`flex items-center gap-2 py-2 px-1 rounded-sm mt-2 text-sm font-medium text-danger animate-[fadeIn_280ms_ease_forwards] ${className}`.trim()}
    >
      <AlertCircle size={18} />
      <span>{message}</span>
    </div>
  );
}

export default ErrorMessage;
