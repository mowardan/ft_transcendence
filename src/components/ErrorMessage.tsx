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
      className={`flex items-center gap-2 py-2 px-4 rounded-sm mb-4 text-sm font-medium bg-[rgba(185,28,28,0.08)] text-danger border border-[rgba(185,28,28,0.22)] animate-[fadeIn_280ms_ease_forwards] ${className}`.trim()}
    >
      <AlertCircle size={18} />
      <span>{message}</span>
    </div>
  );
}

export default ErrorMessage;
