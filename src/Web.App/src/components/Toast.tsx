import { CheckCircle2, X, XCircle } from "lucide-react";

export interface ToastMessage {
  id: number;
  message: string;
  tone: "success" | "error";
}

export function Toast({ toast, onClose }: { toast: ToastMessage; onClose: () => void }) {
  const Icon = toast.tone === "success" ? CheckCircle2 : XCircle;
  return (
    <div className="animate-toast fixed bottom-5 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border border-black/5 bg-ink px-4 py-3 text-sm font-medium text-white shadow-2xl sm:left-auto sm:right-6 sm:translate-x-0">
      <Icon size={19} className={toast.tone === "success" ? "text-mint" : "text-coral"} />
      <span className="flex-1">{toast.message}</span>
      <button onClick={onClose} className="rounded-lg p-1 text-white/55 transition hover:bg-white/10 hover:text-white" aria-label="Dismiss notification">
        <X size={16} />
      </button>
    </div>
  );
}
