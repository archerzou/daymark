import { Calendar, Check, Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { Todo } from "../types";

const priorityMeta = {
  0: { label: "Normal", dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-50" },
  1: { label: "Low", dot: "bg-sky-400", text: "text-sky-700", bg: "bg-sky-50" },
  2: { label: "Medium", dot: "bg-amber-400", text: "text-amber-700", bg: "bg-amber-50" },
  3: { label: "High", dot: "bg-orange-500", text: "text-orange-700", bg: "bg-orange-50" },
  4: { label: "Top", dot: "bg-rose-500", text: "text-rose-700", bg: "bg-rose-50" },
} as const;

function dueLabel(value: string): { label: string; overdue: boolean } {
  const date = new Date(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  if (target.getTime() === today.getTime()) return { label: "Today", overdue: false };
  if (target.getTime() === tomorrow.getTime()) return { label: "Tomorrow", overdue: false };
  return { label: new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(date), overdue: target < today };
}

export function TaskCard({ todo, busy, onToggle, onEdit, onCopy, onDelete }: {
  todo: Todo;
  busy: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const priority = priorityMeta[todo.priority ?? 0];
  const due = todo.dueDate ? dueLabel(todo.dueDate) : null;

  return (
    <article className={`task-card group ${todo.isCompleted ? "opacity-65" : ""}`}>
      <button disabled={busy} onClick={onToggle} title={todo.isCompleted ? "Mark as open" : "Mark complete"} className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-[8px] border-2 transition ${todo.isCompleted ? "border-forest bg-forest text-white hover:border-coral hover:bg-coral" : "border-[#bdc8c3] bg-white text-transparent hover:border-forest hover:text-forest/25"}`} aria-label={todo.isCompleted ? "Mark task as open" : "Mark task complete"}>
        <Check size={14} strokeWidth={3} />
      </button>

      <div className="min-w-0 flex-1">
        <p className={`text-[15px] font-semibold leading-6 text-ink transition ${todo.isCompleted ? "line-through decoration-ink/30" : ""}`}>{todo.description}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-bold ${priority.bg} ${priority.text}`}><span className={`size-1.5 rounded-full ${priority.dot}`} />{priority.label}</span>
          {due && <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${due.overdue && !todo.isCompleted ? "text-rose-600" : "text-muted"}`}><Calendar size={13} />{due.overdue && !todo.isCompleted ? "Overdue · " : ""}{due.label}</span>}
          {todo.labels.map((label) => <span key={label} className="rounded-md bg-paper px-2 py-1 text-[11px] font-semibold text-muted">#{label}</span>)}
        </div>
      </div>

      <div className="hidden shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100 sm:flex">
        <button onClick={onEdit} disabled={busy} className="icon-button size-9" title="Edit task" aria-label="Edit task"><Pencil size={16} /></button>
        <button onClick={onCopy} disabled={busy} className="icon-button size-9" title="Duplicate task" aria-label="Duplicate task"><Copy size={16} /></button>
        <button onClick={onDelete} disabled={busy} className="icon-button size-9 hover:bg-rose-50 hover:text-rose-600" title="Delete task" aria-label="Delete task"><Trash2 size={16} /></button>
      </div>
      <details className="relative sm:hidden">
        <summary className="icon-button size-9 list-none"><MoreHorizontal size={18} /></summary>
        <div className="absolute right-0 top-10 z-10 w-36 rounded-xl border border-line bg-white p-1.5 shadow-xl">
          <button onClick={onEdit} className="mobile-menu-item"><Pencil size={15} /> Edit</button>
          <button onClick={onCopy} className="mobile-menu-item"><Copy size={15} /> Duplicate</button>
          <button onClick={onDelete} className="mobile-menu-item text-rose-600"><Trash2 size={15} /> Delete</button>
        </div>
      </details>
    </article>
  );
}
