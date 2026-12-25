import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";

export default function ToastNotification({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast?.message) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, 10000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast?.message) return null;

  const isError = toast.type === "error";

  return createPortal(
    <div
      role="alert"
      aria-live="assertive"
      className="no-print fixed top-16 right-4 sm:right-5 z-50 max-w-md w-[calc(100vw-2rem)] sm:w-auto step-enter"
    >
      <div
        className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-xl backdrop-blur-sm transition-all ${
          isError
            ? "bg-[#FDF2F2] border-[#A62626] text-[#A62626]"
            : "bg-[#ECF7F3] border-[#166B54] text-[#166B54]"
        }`}
      >
        {isError ? (
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#A62626]" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#166B54]" />
        )}
        <p className="text-xs sm:text-sm font-medium leading-snug flex-1">
          {toast.message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className={`p-1 rounded-md shrink-0 transition-colors ${
            isError ? "hover:bg-[#F0C2C2]/40" : "hover:bg-[#B5E0D3]/40"
          }`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>,
    document.body
  );
}
