import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ChevronDown, CircleDot, Inbox, LayoutGrid, ListTodo, LoaderCircle, LogOut, Menu, Plus, Search, Settings2, Sparkles, Target, X } from "lucide-react";
import { api, ApiError } from "../lib/api";
import type { CreateTodoInput, PagedTodos, Session, SortOption, StatusFilter, Todo, WorkspaceView } from "../types";
import { Brand } from "./Brand";
import { TaskCard } from "./TaskCard";
import { TaskEditor } from "./TaskEditor";
import type { ToastMessage } from "./Toast";

const emptyPage: PagedTodos = { items: [], page: 1, pageSize: 8, totalCount: 0, hasNextPage: false, hasPreviousPage: false };

export function Dashboard({ session, onLogout, notify }: { session: Session; onLogout: () => void; notify: (message: Omit<ToastMessage, "id">) => void }) {
  const [pageData, setPageData] = useState<PagedTodos>(emptyPage);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>(() => viewFromPath(window.location.pathname) === "upcoming" ? "open" : "all");
  const [sort, setSort] = useState<SortOption>(() => viewFromPath(window.location.pathname) === "upcoming" ? "dueDate-asc" : "created-desc");
  const [view, setView] = useState<WorkspaceView>(() => viewFromPath(window.location.pathname));
  const [page, setPage] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Todo | null>(null);
  const [mutationBusy, setMutationBusy] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const requestNumber = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loadTodos = useCallback(async () => {
    const currentRequest = ++requestNumber.current;
    setLoading(true);
    try {
      const result = await api.getTodos(session, {
        search: debouncedQuery,
        sort,
        page,
        pageSize: 8,
        ...(view === "upcoming" ? { dueFrom: startOfTomorrow(), isCompleted: false } : {}),
      });
      if (currentRequest === requestNumber.current) setPageData(result);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) onLogout();
      else notify({ tone: "error", message: reason instanceof Error ? reason.message : "Couldn't load your tasks." });
    } finally {
      if (currentRequest === requestNumber.current) setLoading(false);
    }
  }, [debouncedQuery, notify, onLogout, page, session, sort, view]);

  useEffect(() => { void loadTodos(); }, [loadTodos]);
  useEffect(() => { setPage(1); }, [debouncedQuery, sort, view]);

  useEffect(() => {
    const handleHistoryChange = () => {
      const nextView = viewFromPath(window.location.pathname);
      setView(nextView);
      setStatus(nextView === "upcoming" ? "open" : "all");
      setSort(nextView === "upcoming" ? "dueDate-asc" : "created-desc");
      setPage(1);
    };
    window.addEventListener("popstate", handleHistoryChange);
    return () => window.removeEventListener("popstate", handleHistoryChange);
  }, []);

  const visibleTodos = useMemo(() => pageData.items.filter((todo) => status === "all" || (status === "completed" ? todo.isCompleted : !todo.isCompleted)), [pageData.items, status]);
  const completedInView = pageData.items.filter((todo) => todo.isCompleted).length;
  const openInView = pageData.items.length - completedInView;
  const todayKey = new Date().toISOString().slice(0, 10);
  const dueToday = pageData.items.filter((todo) => !todo.isCompleted && todo.dueDate?.slice(0, 10) === todayKey).length;
  const totalPages = Math.max(1, Math.ceil(pageData.totalCount / pageData.pageSize));
  const fullName = `${session.firstName} ${session.lastName}`;
  const initials = `${session.firstName.charAt(0)}${session.lastName.charAt(0)}`;
  const viewMeta = getViewMeta(view);

  function openCreate() { setEditing(null); setEditorOpen(true); }
  function openEdit(todo: Todo) { setEditing(todo); setEditorOpen(true); }

  function navigate(nextView: WorkspaceView) {
    if (nextView !== view) window.history.pushState({}, "", pathForView(nextView));
    setView(nextView);
    setStatus(nextView === "upcoming" ? "open" : "all");
    setSort(nextView === "upcoming" ? "dueDate-asc" : "created-desc");
    setQuery("");
    setPage(1);
    setMobileNav(false);
  }

  async function runMutation(action: () => Promise<unknown>, success: string, id?: string) {
    setMutationBusy(true);
    setActiveId(id ?? null);
    try {
      await action();
      notify({ tone: "success", message: success });
      await loadTodos();
      return true;
    } catch (reason) {
      notify({ tone: "error", message: reason instanceof Error ? reason.message : "That action didn't work." });
      return false;
    } finally {
      setMutationBusy(false);
      setActiveId(null);
    }
  }

  async function createTodo(input: CreateTodoInput) {
    const success = await runMutation(() => api.createTodo(session, input), "Task added to your day.");
    if (success) setEditorOpen(false);
  }

  async function updateTodo(description: string) {
    if (!editing) return;
    const success = await runMutation(() => api.updateTodo(session, editing.id, description), "Task updated.", editing.id);
    if (success) setEditorOpen(false);
  }

  async function deleteTodo(todo: Todo) {
    if (!window.confirm(`Delete “${todo.description}”? This can't be undone.`)) return;
    const success = await runMutation(() => api.deleteTodo(session, todo.id), "Task deleted.", todo.id);
    if (success && pageData.items.length === 1 && page > 1) setPage(page - 1);
  }

  const dateLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  return (
    <div className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-[248px_1fr]">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[270px] flex-col bg-ink px-5 py-6 text-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:w-auto ${mobileNav ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="flex items-center justify-between px-2"><Brand compact /><button onClick={() => setMobileNav(false)} className="rounded-lg p-2 text-white/60 lg:hidden"><X size={19} /></button></div>
        <nav className="mt-11 space-y-1.5" aria-label="Primary navigation">
          <NavItem active={view === "my-day"} href="/" onSelect={() => navigate("my-day")} icon={<LayoutGrid size={18} />} label="My day" badge={view === "my-day" ? pageData.totalCount || undefined : undefined} />
          <NavItem active={view === "all"} href="/all" onSelect={() => navigate("all")} icon={<ListTodo size={18} />} label="All tasks" badge={view === "all" ? pageData.totalCount || undefined : undefined} />
          <NavItem active={view === "upcoming"} href="/upcoming" onSelect={() => navigate("upcoming")} icon={<CalendarDays size={18} />} label="Upcoming" badge={view === "upcoming" ? pageData.totalCount || undefined : undefined} />
        </nav>
        <div className="my-7 h-px bg-white/9" />
        <p className="px-3 text-[10px] font-bold uppercase tracking-[.18em] text-white/30">A small reminder</p>
        <div className="relative mt-3 overflow-hidden rounded-2xl border border-white/10 bg-white/[.055] p-4">
          <Sparkles size={17} className="mb-5 text-coral" />
          <p className="text-sm font-semibold leading-5">Progress is built one clear step at a time.</p>
          <span className="absolute -bottom-8 -right-7 size-24 rounded-full border border-coral/20" />
        </div>
        <div className="mt-auto pt-7">
          <button onClick={onLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-white/8">
            <span className="grid size-9 place-items-center rounded-xl bg-mint text-xs font-bold uppercase text-ink">{initials}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{fullName}</span><span className="block truncate text-[11px] text-white/40">{session.email}</span></span>
            <LogOut size={16} className="text-white/38" />
          </button>
        </div>
      </aside>
      {mobileNav && <button className="fixed inset-0 z-30 bg-ink/35 backdrop-blur-sm lg:hidden" onClick={() => setMobileNav(false)} aria-label="Close navigation" />}

      <main className="min-w-0 px-4 pb-16 pt-5 sm:px-7 lg:px-10 xl:px-14">
        <div className="mx-auto max-w-[1160px]">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileNav(true)} className="icon-button lg:hidden" aria-label="Open navigation"><Menu size={20} /></button>
              <div><p className="text-xs font-semibold text-muted">{view === "my-day" ? dateLabel : viewMeta.headerNote}</p><h1 className="mt-0.5 text-2xl font-semibold tracking-[-.035em] sm:text-3xl">{view === "my-day" ? `Good ${greeting()}, ${fullName}.` : viewMeta.header}</h1></div>
            </div>
            <button onClick={openCreate} className="button-primary flex items-center gap-2 px-3.5 sm:px-5"><Plus size={18} /><span className="hidden sm:inline">New task</span></button>
          </header>

          <section className="mt-8 grid gap-3 sm:grid-cols-3">
            <StatCard icon={<Target size={19} />} value={pageData.totalCount} label="Total tasks" note="across your workspace" tone="forest" />
            <StatCard icon={<CircleDot size={19} />} value={openInView} label="Still in motion" note={`${dueToday} due today · this page`} tone="coral" />
            <StatCard icon={<CheckCircle2 size={19} />} value={completedInView} label="Completed" note="on this page" tone="blue" />
          </section>

          <button onClick={openCreate} className="group mt-5 flex w-full items-center gap-4 rounded-2xl border border-line bg-white p-3.5 text-left shadow-[0_5px_22px_rgba(31,54,47,.045)] transition hover:-translate-y-0.5 hover:border-forest/25 hover:shadow-[0_10px_30px_rgba(31,54,47,.08)] sm:p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-forest text-white transition group-hover:rotate-90"><Plus size={20} /></span>
            <span className="flex-1 text-sm font-medium text-muted">What would make today feel meaningful?</span>
            <span className="hidden rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[11px] font-bold text-muted sm:inline">NEW TASK</span>
          </button>

          <section className="mt-9">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div><p className="text-xs font-bold uppercase tracking-[.16em] text-forest">{viewMeta.eyebrow}</p><h2 className="mt-1 text-2xl font-semibold tracking-[-.035em]">{viewMeta.listTitle}</h2></div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="relative block min-w-0 sm:w-64"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks…" className="field h-11 bg-white pl-10" /></label>
                <label className="relative block"><Settings2 size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" /><select value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className="field h-11 appearance-none bg-white pl-10 pr-9 text-sm font-semibold"><option value="created-desc">Newest first</option><option value="created-asc">Oldest first</option><option value="dueDate-asc">Due date</option><option value="priority-desc">Highest priority</option><option value="description-asc">A to Z</option></select><ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" /></label>
              </div>
            </div>

            {view !== "upcoming" && <div className="mt-5 flex gap-1 rounded-xl border border-line bg-white p-1 sm:w-fit">
              {(["all", "open", "completed"] as StatusFilter[]).map((item) => <button key={item} onClick={() => setStatus(item)} className={`flex-1 rounded-lg px-4 py-2 text-xs font-bold capitalize transition sm:flex-none ${status === item ? "bg-ink text-white shadow-sm" : "text-muted hover:bg-paper hover:text-ink"}`}>{item}</button>)}
            </div>}

            <div className="mt-4 space-y-2.5">
              {loading ? Array.from({ length: 4 }, (_, index) => <TaskSkeleton key={index} />) : visibleTodos.length ? visibleTodos.map((todo) => (
                <TaskCard key={todo.id} todo={todo} busy={mutationBusy && activeId === todo.id} onToggle={() => void runMutation(() => todo.isCompleted ? api.reopenTodo(session, todo.id) : api.completeTodo(session, todo.id), todo.isCompleted ? "Task moved back to open." : "One step closer. Task completed!", todo.id)} onEdit={() => openEdit(todo)} onCopy={() => void runMutation(() => api.copyTodo(session, todo.id), "Task duplicated.", todo.id)} onDelete={() => void deleteTodo(todo)} />
              )) : <EmptyState hasSearch={Boolean(debouncedQuery) || (status !== "all" && view !== "upcoming")} onCreate={openCreate} />}
            </div>

            {!loading && pageData.totalCount > pageData.pageSize && <footer className="mt-6 flex items-center justify-between"><p className="text-xs font-medium text-muted">Page <span className="font-bold text-ink">{page}</span> of {totalPages}</p><div className="flex gap-2"><button disabled={!pageData.hasPreviousPage} onClick={() => setPage((value) => value - 1)} className="page-button"><ArrowLeft size={16} /> Previous</button><button disabled={!pageData.hasNextPage} onClick={() => setPage((value) => value + 1)} className="page-button">Next <ArrowRight size={16} /></button></div></footer>}
          </section>
        </div>
      </main>

      <TaskEditor open={editorOpen} todo={editing} busy={mutationBusy} onClose={() => !mutationBusy && setEditorOpen(false)} onCreate={createTodo} onUpdate={updateTodo} />
    </div>
  );
}

function NavItem({ icon, label, href, onSelect, active = false, badge }: { icon: React.ReactNode; label: string; href: string; onSelect: () => void; active?: boolean; badge?: number }) {
  return <a href={href} onClick={(event) => { event.preventDefault(); onSelect(); }} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${active ? "bg-white text-ink shadow-lg" : "text-white/52 hover:bg-white/7 hover:text-white"}`}>{icon}<span className="flex-1">{label}</span>{badge !== undefined && <span className={`rounded-md px-1.5 py-0.5 text-[10px] ${active ? "bg-paper text-muted" : "bg-white/10"}`}>{badge}</span>}</a>;
}

function StatCard({ icon, value, label, note, tone }: { icon: React.ReactNode; value: number; label: string; note: string; tone: "forest" | "coral" | "blue" }) {
  const colors = { forest: "bg-mint/45 text-forest", coral: "bg-coral/15 text-[#b95d38]", blue: "bg-blue-100 text-blue-700" };
  return <article className="rounded-2xl border border-line bg-white p-4 shadow-[0_4px_18px_rgba(31,54,47,.035)] sm:p-5"><div className={`mb-5 grid size-9 place-items-center rounded-xl ${colors[tone]}`}>{icon}</div><div className="flex items-end gap-3"><strong className="text-3xl font-semibold tracking-[-.04em]">{value}</strong><div className="pb-0.5"><p className="text-xs font-bold text-ink">{label}</p><p className="mt-0.5 text-[10px] text-muted">{note}</p></div></div></article>;
}

function TaskSkeleton() { return <div className="flex animate-pulse gap-4 rounded-2xl border border-line bg-white p-4"><div className="size-6 rounded-lg bg-sand" /><div className="flex-1"><div className="h-4 w-2/3 rounded bg-sand" /><div className="mt-3 h-3 w-1/3 rounded bg-paper" /></div></div>; }

function EmptyState({ hasSearch, onCreate }: { hasSearch: boolean; onCreate: () => void }) {
  return <div className="rounded-3xl border border-dashed border-[#c8d0cc] bg-white/60 px-6 py-14 text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-mint/45 text-forest"><Inbox size={25} /></span><h3 className="mt-5 text-lg font-semibold">{hasSearch ? "Nothing matches that view" : "A beautifully clear slate"}</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">{hasSearch ? "Try another search or filter to bring your tasks back into view." : "Capture your first intention and give today a direction."}</p>{!hasSearch && <button onClick={onCreate} className="button-primary mt-5 inline-flex items-center gap-2"><Plus size={17} /> Add your first task</button>}</div>;
}

function greeting() { const hour = new Date().getHours(); return hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"; }
function startOfTomorrow() { const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() + 1); return date.toISOString(); }
function viewFromPath(pathname: string): WorkspaceView { return pathname === "/upcoming" ? "upcoming" : pathname === "/all" ? "all" : "my-day"; }
function pathForView(view: WorkspaceView) { return view === "upcoming" ? "/upcoming" : view === "all" ? "/all" : "/"; }
function getViewMeta(view: WorkspaceView) {
  if (view === "all") return { header: "All tasks", headerNote: "Everything in one place", eyebrow: "Your workspace", listTitle: "Everything on your list" };
  if (view === "upcoming") return { header: "Upcoming", headerNote: "Plan what’s ahead", eyebrow: "On the horizon", listTitle: "What’s coming next" };
  return { header: "My day", headerNote: "Make today count", eyebrow: "Your focus", listTitle: "Tasks worth doing" };
}
