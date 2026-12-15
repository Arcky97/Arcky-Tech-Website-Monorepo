import { ToastConfig, ToastType } from "@/types/toasts.type";
import { Info, OctagonX, RefreshCcw, Save, Trash2, TriangleAlert } from "lucide-react";

export const toastMap: Record<ToastType, ToastConfig> = {
  success: {
    icon: Save,
    title: "Success",
    border: "border-green-500",
    bar: "bg-green-600"
  },
  import: {
    icon: Save,
    title: "Imported",
    border: "border-emerald-500",
    bar: "bg-emerald-600"
  },
  save: {
    icon: Save,
    title: "Saved",
    border: "border-green-500",
    bar: "bg-green-600"
  },
  reset: {
    icon: RefreshCcw,
    title: "Resetted",
    border: "border-lime-500",
    bar: "bg-lime-600"
  },
  delete: {
    icon: Trash2,
    title: "Deleted",
    border: "boder-orange-500",
    bar: "bg-orange-600"
  },
  warning: {
    icon: TriangleAlert,
    title: "Warning",
    border: "border-yellow-500",
    bar: "bg-yellow-600"
  },
  error: {
    icon: OctagonX,
    title: "Error",
    border: "border-red-500",
    bar: "bg-red-600"
  },
  info: {
    icon: Info,
    title: "Info",
    border: "border-gray-500",
    bar: "bg-gray-600"
  },
  update: {
    icon: Info,
    title: "Update",
    border: "border-green-400",
    bar: "bg-green-500"
  }
}