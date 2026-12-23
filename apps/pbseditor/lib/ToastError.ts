import { ToastPayload } from "@/types/toasts.type";
import { TOptions } from "i18next";
import { v4 as uuid } from "uuid";

export class ToastError extends Error {
  readonly toasts: ToastPayload[];
  readonly translationKey?: string;
  readonly translationParams?: TOptions;

  constructor(
    message: string,
    options?: {
      duration?: number;
      translationKey?: string;
      translationParams?: TOptions;
      toasts?: ToastPayload[];
    }
  ) {
    super(message);

    this.name = "ToastError";
    this.translationKey = options?.translationKey;
    this.translationParams = options?.translationParams;

    this.toasts = options?.toasts ?? [
      {
        entryUid: uuid(),
        message,
        type: "error",
        duration: options?.duration ?? 30000
      }
    ];
  }
};