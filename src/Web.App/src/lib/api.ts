import { createSession, saveSession } from "./auth";
import type { CreateTodoInput, PagedTodos, Session, SortOption, Tokens } from "../types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

interface ProblemDetails {
  title?: string;
  detail?: string;
  errors?: Array<{ description?: string }> | Record<string, string[]>;
}

async function readError(response: Response): Promise<string> {
  try {
    const problem = (await response.json()) as ProblemDetails;
    if (Array.isArray(problem.errors) && problem.errors[0]?.description) {
      return problem.errors[0].description;
    }
    if (problem.errors && !Array.isArray(problem.errors)) {
      const first = Object.values(problem.errors).flat()[0];
      if (first) return first;
    }
    return problem.detail ?? problem.title ?? "Something went wrong.";
  } catch {
    return response.status >= 500 ? "The server is unavailable. Please try again." : "Something went wrong.";
  }
}

async function send<T>(
  path: string,
  init: RequestInit = {},
  session?: Session | null,
  retry = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (session?.accessToken) headers.set("Authorization", `Bearer ${session.accessToken}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError("We couldn't reach the API. Is the stack running?", 0);
  }

  if (response.status === 401 && retry && session?.refreshToken) {
    const refreshed = await refreshTokens(session.refreshToken);
    const nextSession = createSession(refreshed, {
      firstName: session.firstName,
      lastName: session.lastName,
    });
    saveSession(nextSession);
    Object.assign(session, nextSession);
    return send<T>(path, init, nextSession, false);
  }

  if (!response.ok) throw new ApiError(await readError(response), response.status);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function refreshTokens(refreshToken: string): Promise<Tokens> {
  return send<Tokens>("/users/refresh-token", {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  }, null, false);
}

export const api = {
  register: (input: { email: string; firstName: string; lastName: string; password: string }) =>
    send<string>("/users/register", { method: "POST", body: JSON.stringify(input) }),

  login: (email: string, password: string) =>
    send<Tokens>("/users/login", { method: "POST", body: JSON.stringify({ email, password }) }),

  getTodos: (session: Session, options: { search: string; sort: SortOption; page: number; pageSize: number; dueFrom?: string; isCompleted?: boolean }) => {
    const [sortColumn, sortOrder] = options.sort.split("-");
    const query = new URLSearchParams({
      userId: session.userId,
      page: String(options.page),
      pageSize: String(options.pageSize),
      sortColumn,
      sortOrder,
    });
    if (options.search.trim()) query.set("search", options.search.trim());
    if (options.dueFrom) query.set("dueFrom", options.dueFrom);
    if (options.isCompleted !== undefined) query.set("isCompleted", String(options.isCompleted));
    return send<PagedTodos>(`/todos?${query}`, {}, session);
  },

  createTodo: (session: Session, input: CreateTodoInput) =>
    send<string>("/todos", {
      method: "POST",
      headers: { "Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({ ...input, userId: session.userId }),
    }, session),

  updateTodo: (session: Session, id: string, description: string) =>
    send<void>(`/todos/${id}`, {
      method: "PUT",
      body: JSON.stringify({ description }),
    }, session),

  completeTodo: (session: Session, id: string) =>
    send<void>(`/todos/${id}/complete`, { method: "PUT" }, session),

  reopenTodo: (session: Session, id: string) =>
    send<void>(`/todos/${id}/reopen`, { method: "PUT" }, session),

  copyTodo: (session: Session, id: string) =>
    send<string>(`/todos/${id}/copy`, {
      method: "POST",
      body: JSON.stringify({ userId: session.userId, todoId: id }),
    }, session),

  deleteTodo: (session: Session, id: string) =>
    send<void>(`/todos/${id}`, { method: "DELETE" }, session),
};
