import toast from "react-hot-toast";
import { errorMessage } from "~/lib/rwireApi";

export type NotifyKind = "success" | "error" | "warning";

const OPTIONS: Record<NotifyKind, { duration: number; icon?: string }> = {
  success: { duration: 3000 },
  error: { duration: 8000 },
  warning: { duration: 5000, icon: "⚠️" },
};

export const notify = (kind: NotifyKind, message: string) =>
  kind === "warning"
    ? toast(message, OPTIONS[kind])
    : toast[kind](message, OPTIONS[kind]);

export const notifyError = (e: unknown, fallback: string) => {
  console.error(e);
  return notify("error", errorMessage(e, fallback));
};
