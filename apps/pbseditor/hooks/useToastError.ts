import { useToasts } from "@/providers/ToastProvider"
import { ToastError } from "@/lib/ToastError";
import { v4 as uuid } from "uuid";
import { useTranslation } from "react-i18next";

export function useToastError() {
  const { showMessage } = useToasts();
  const { t } = useTranslation("errors");

  const handleError = (error: unknown) => {
    if (
      error instanceof DOMException &&
      error.name === "AbortError"
    ) {
      return;
    }

    if (error instanceof ToastError) {
      error.toasts.forEach(toast => {
        showMessage({
          ...toast,
          message: error.translationKey
            ? t(error.translationKey, {
                ...error.translationParams,
                defaultValue: toast.message
            })
            : toast.message
        })
      });
      return;
    }

    console.error(error);

    showMessage({
      entryUid: uuid(),
      message: "An unexpected error occurred.",
      type: "error",
      duration: 10000
    });
  };

  return { handleError };
}