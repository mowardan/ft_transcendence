type ErrorMessageProps = {
  message: string;
};

function ErrorMessage({
  message,
}: ErrorMessageProps) {
  return (
    <div role="alert">
      {message}
    </div>
  );
}

export default ErrorMessage;