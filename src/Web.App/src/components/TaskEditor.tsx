import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, LoaderCircle, Tag, X } from "lucide-react";
import type { CreateTodoInput, Priority, Todo } from "../types";

const priorities: Array<{ value: Priority; label: string; color: string }> = [
  { value: 1, label: "Low", color: "bg-sky-400" },
  { value: 0, label: "Normal", color: "bg-slate-400" },
  { value: 2, label: "Medium", color: "bg-amber-400" },
  { value: 3, label: "High", color: "bg-orange-500" },
  { value: 4, label: "Top", color: "bg-rose-500" },
];

export function TaskEditor({
  open,
  todo,
  busy,
  onClose,
  onCreate,
  onUpdate,
}: {
  open: boolean;
  todo: Todo | null;
  busy: boolean;
  onClose: () => void;
  onCreate: (input: CreateTodoInput) => Promise<void>;
  onUpdate: (description: string) => Promise<void>;
}) {
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>(0);
  const [dueDate, setDueDate] = useState("");
  const [labels, setLabels] = useState("");

  useEffect(() => {
    if (!open) return;
    setDescription(todo?.description ?? "");
    setPriority(todo?.priority ?? 0);
    setDueDate(todo?.dueDate?.slice(0, 10) ?? "");
    setLabels(todo?.labels.join(", ") ?? "");
  }, [open, todo]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);

  if (!open) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!description.trim()) return;
    if (todo) {
      await onUpdate(description.trim());
    } else {
      await onCreate({
        description: description.trim(),
        priority,
        dueDate: dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : null,
        labels: labels.split(",").map((label) => label.trim()).filter(Boolean).slice(0, 6),
      });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30 backdrop-blur-[3px]" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="animate-drawer flex h-full w-full max-w-[510px] flex-col bg-white shadow-[-24px_0_60px_rgba(24,51,44,.16)]" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <header className="flex items-start justify-between border-b border-line px-6 py-6 sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-forest">{todo ? "Refine the task" : "Capture an intention"}</p>
            <h2 id="editor-title" className="mt-1.5 text-3xl font-semibold tracking-[-.04em] text-ink">{todo ? "Edit task" : "New task"}</h2>
          </div>
          <button onClick={onClose} className="icon-button" aria-label="Close editor"><X size={20} /></button>
        </header>

        <form onSubmit={submit} className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex-1 space-y-7 px-6 py-7 sm:px-8">
            <label className="block">
              <span className="mb-2.5 block text-sm font-semibold text-ink">What needs to get done?</span>
              <textarea autoFocus required maxLength={todo ? 500 : 255} rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Write a clear, actionable task…" className="field min-h-32 resize-none py-3 leading-6" />
              <span className="mt-2 block text-right text-[11px] font-medium text-muted">{description.length}/{todo ? 500 : 255}</span>
            </label>

            {!todo && <>
              <fieldset>
                <legend className="mb-3 text-sm font-semibold text-ink">Priority</legend>
                <div className="flex flex-wrap gap-2">
                  {priorities.map((item) => (
                    <button type="button" key={item.value} onClick={() => setPriority(item.value)} className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${priority === item.value ? "border-ink bg-ink text-white shadow-md" : "border-line bg-white text-muted hover:border-ink/30 hover:text-ink"}`}>
                      <span className={`size-2 rounded-full ${item.color}`} />{item.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="block">
                <span className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-ink"><CalendarDays size={16} className="text-forest" /> Due date <span className="font-normal text-muted">(optional)</span></span>
                <input type="date" min={new Date().toISOString().slice(0, 10)} value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="field" />
              </label>

              <label className="block">
                <span className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-ink"><Tag size={16} className="text-forest" /> Labels <span className="font-normal text-muted">(optional)</span></span>
                <input value={labels} onChange={(event) => setLabels(event.target.value)} placeholder="work, planning, quick win" className="field" />
                <span className="mt-2 block text-xs leading-5 text-muted">Separate labels with commas. We’ll keep the first six.</span>
              </label>
            </>}

            {todo && <div className="rounded-2xl border border-sand bg-paper px-4 py-4 text-sm leading-6 text-muted">This API’s edit endpoint updates the task description. Priority, labels, and due date stay as originally created.</div>}
          </div>

          <footer className="flex gap-3 border-t border-line bg-white px-6 py-5 sm:px-8">
            <button type="button" onClick={onClose} className="button-secondary flex-1">Cancel</button>
            <button disabled={busy || !description.trim()} className="button-primary flex flex-1 items-center justify-center gap-2">
              {busy && <LoaderCircle className="animate-spin" size={17} />}{todo ? "Save changes" : "Add to my day"}
            </button>
          </footer>
        </form>
      </aside>
    </div>
  );
}
