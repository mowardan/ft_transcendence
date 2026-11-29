import { useTranslation } from "react-i18next";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

type ModalProps = {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  size?: "sm" | "md" | "lg" | "xl";
};

const sizeClasses: Record<string, string> = {
  sm: "max-w-[min(92vw,460px)]",
  md: "max-w-[min(92vw,460px)]",
  lg: "max-w-[min(94vw,780px)]",
  xl: "max-w-[min(96vw,980px)]",
};

function Modal({
  title,
  children,
  onClose,
  size,
}: ModalProps) {
  const { t } = useTranslation();
  const modalCardRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    // Only focus the close button on mount if no child input (e.g. autoFocus) is focused
    if (
      modalCardRef.current &&
      (!document.activeElement || !modalCardRef.current.contains(document.activeElement))
    ) {
      closeButtonRef.current?.focus();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCloseRef.current();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-[4px] grid place-items-center p-4 z-[1000] animate-[modalFadeIn_150ms_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={modalCardRef}
        className={`w-full ${size ? sizeClasses[size] : "max-w-[min(92vw,460px)]"} bg-surface border border-border rounded-lg shadow-md p-[clamp(1rem,3vw,1.5rem)] animate-[modalPopIn_150ms_cubic-bezier(0.16,1,0.3,1)]`}
      >
        <header className="flex justify-between items-center gap-4 mb-4">
          <h2 id="modal-title" className="m-0 text-[1.25rem] font-bold tracking-[-0.02em]">
            {title}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="inline-flex items-center justify-center w-7 h-7 rounded-sm bg-transparent border-none text-text-muted text-[1.1rem] cursor-pointer leading-none transition-colors duration-150 hover:bg-bg hover:text-text"
            onClick={onClose}
            aria-label={t("common.close")}
          >
            ✕
          </button>
        </header>

        <div className="flex flex-col">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default Modal;
