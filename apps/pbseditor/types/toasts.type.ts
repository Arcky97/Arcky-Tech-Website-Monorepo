import { LucideIcon } from "lucide-react";

export type ToastType =
  | "success"
  | "import"
  | "save"
  | "reset"
  | "delete"
  | "warning"
  | "error"
  | "info"
  | "update";

export type ToastScope = "entry" | "global";

export interface ToastPayload {
  entryUid?: string | null;
  message: string;
  type: ToastType;
  title?: string;
  duration?: number | null;
  id?: string;
  buttons?: ToastButton[];
  canClose?: boolean;
};

export interface ToastConfig {
  icon: LucideIcon,
  title: string;
  border: string;
  bar: string;
};

export interface ToastMessage {
  id: string;
  text: string;
  title?: string | null;
  type: ToastType;
  entryUid?: string | null;
  scope: ToastScope;
  duration: number | null;
  canClose?: boolean;
  remaining: number;
  lastStart: number;
  pause: boolean;
  buttons?: ToastButton[]
};

export interface ToastButton {
  label: string;
  action: string;
  color: string;
};