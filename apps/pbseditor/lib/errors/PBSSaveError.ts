import { ToastError } from "../ToastError";

export class PBSSaveError extends ToastError {
  constructor(
    message: string,
    public readonly savedFiles: string[],
    public readonly failedFile: string
  ) {
    super (message);
    this.name = "PBSSaveError";
  }
}