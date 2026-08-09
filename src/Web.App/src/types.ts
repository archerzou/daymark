export type Priority = 0 | 1 | 2 | 3 | 4;

export interface Todo {
  id: string;
  userId: string;
  description: string;
  dueDate: string | null;
  labels: string[];
  priority: Priority;
  isCompleted: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface PagedTodos {
  items: Todo[];
  page: number;
  pageSize: number;
  totalCount: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface Session extends Tokens {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface CreateTodoInput {
  description: string;
  dueDate: string | null;
  labels: string[];
  priority: Priority;
}

export type StatusFilter = "all" | "open" | "completed";
export type SortOption = "created-desc" | "created-asc" | "dueDate-asc" | "priority-desc" | "description-asc";
export type WorkspaceView = "my-day" | "all" | "upcoming";
