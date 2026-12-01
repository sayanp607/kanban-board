export type Priority = "low" | "medium" | "high";

export type ColumnStatus = "Backlog" | "Todo" | "In Progress" | "Done";

export const COLUMNS: ColumnStatus[] = [
  "Backlog",
  "Todo",
  "In Progress",
  "Done",
];

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  assignee: string;
  status: string; // column the task belongs to
  position: number; // order within the column
  updatedAt: string; // ISO timestamp
}

export type BoardEvent =
  | { type: "TASK_CREATED"; task: Task; senderId?: string }
  | { type: "TASK_UPDATED"; task: Task; senderId?: string }
  | { type: "TASK_DELETED"; id: string; senderId?: string }
  | { type: "BOARD_RESET"; tasks: Task[]; senderId?: string }
  | { type: "CONNECTED"; clientId: string; onlineCount?: number }
  | { type: "PRESENCE"; onlineCount: number };

export interface FilterState {
  search: string;
  priority: string; // "all" | "low" | "medium" | "high"
  assignee: string; // "all" | string
}

export interface ToastMessage {
  id: string;
  type: "error" | "success" | "info";
  title: string;
  message: string;
}
