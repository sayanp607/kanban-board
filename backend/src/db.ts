import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { Task, COLUMNS } from "./types.js";

const DB_DIR = path.resolve(process.cwd(), "data");
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const DB_FILE = path.join(DB_DIR, "kanban.sqlite");
const db = new DatabaseSync(DB_FILE);

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    priority TEXT NOT NULL,
    assignee TEXT NOT NULL,
    status TEXT NOT NULL,
    position REAL NOT NULL,
    updatedAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
  CREATE INDEX IF NOT EXISTS idx_tasks_position ON tasks(position);
`);

// Seed initial realistic tasks if table is empty
const countStmt = db.prepare("SELECT COUNT(*) as count FROM tasks");
const row = countStmt.get() as { count: number };

if (row.count === 0) {
  const initialTasks: Task[] = [
    {
      id: "task-1",
      title: "Design system token refresh",
      description: "Audit current color palette and typography tokens across the web app.",
      priority: "medium",
      assignee: "Alice Smith",
      status: "Backlog",
      position: 1000,
      updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    },
    {
      id: "task-2",
      title: "Audit accessibility for modal dialogues",
      description: "Ensure focus trap and aria-labelledby are correctly bound for screen readers.",
      priority: "low",
      assignee: "Bob Jones",
      status: "Backlog",
      position: 2000,
      updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
    {
      id: "task-3",
      title: "Implement real-time collaboration endpoint",
      description: "Setup Server-Sent Events (SSE) route at /api/events for pushing live state updates.",
      priority: "high",
      assignee: "Sayan Roy",
      status: "Todo",
      position: 1000,
      updatedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
    {
      id: "task-4",
      title: "Optimistic UI mutation & rollback logic",
      description: "Snapshot previous client state before dispatching drag-and-drop mutations.",
      priority: "high",
      assignee: "Sarah Connor",
      status: "In Progress",
      position: 1000,
      updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
    {
      id: "task-5",
      title: "URL search & filter synchronization",
      description: "Reflect search queries and active assignee/priority filters in URL search params.",
      priority: "medium",
      assignee: "Alex Rivera",
      status: "In Progress",
      position: 2000,
      updatedAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    },
    {
      id: "task-6",
      title: "Initialize monorepo & project scaffold",
      description: "Scaffold React + Vite + TypeScript frontend and Node.js Express backend.",
      priority: "low",
      assignee: "Sayan Roy",
      status: "Done",
      position: 1000,
      updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    },
  ];

  const insert = db.prepare(`
    INSERT INTO tasks (id, title, description, priority, assignee, status, position, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const t of initialTasks) {
    insert.run(
      t.id,
      t.title,
      t.description,
      t.priority,
      t.assignee,
      t.status,
      t.position,
      t.updatedAt
    );
  }
}

export function getAllTasks(): Task[] {
  const stmt = db.prepare("SELECT * FROM tasks ORDER BY position ASC");
  return stmt.all() as unknown as Task[];
}

export function getTaskById(id: string): Task | null {
  const stmt = db.prepare("SELECT * FROM tasks WHERE id = ?");
  const result = stmt.get(id);
  return result ? (result as unknown as Task) : null;
}

export function createTask(task: Task): Task {
  const insert = db.prepare(`
    INSERT INTO tasks (id, title, description, priority, assignee, status, position, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insert.run(
    task.id,
    task.title,
    task.description,
    task.priority,
    task.assignee,
    task.status,
    task.position,
    task.updatedAt
  );
  return task;
}

export function updateTask(id: string, updates: Partial<Task>): Task | null {
  const existing = getTaskById(id);
  if (!existing) return null;

  const updated: Task = {
    ...existing,
    ...updates,
    id: existing.id, // prevent id change
    updatedAt: new Date().toISOString(),
  };

  const stmt = db.prepare(`
    UPDATE tasks 
    SET title = ?, description = ?, priority = ?, assignee = ?, status = ?, position = ?, updatedAt = ?
    WHERE id = ?
  `);

  stmt.run(
    updated.title,
    updated.description,
    updated.priority,
    updated.assignee,
    updated.status,
    updated.position,
    updated.updatedAt,
    id
  );

  return updated;
}

export function deleteTask(id: string): boolean {
  const stmt = db.prepare("DELETE FROM tasks WHERE id = ?");
  const result = stmt.run(id);
  return Number(result.changes) > 0;
}

export function getMaxPosition(status: string): number {
  const stmt = db.prepare("SELECT MAX(position) as maxPos FROM tasks WHERE status = ?");
  const res = stmt.get(status) as { maxPos: number | null };
  return res && res.maxPos !== null ? res.maxPos : 0;
}

export function renameAssignee(oldName: string, newName: string): Task[] {
  const now = new Date().toISOString();
  const findStmt = db.prepare("SELECT id FROM tasks WHERE assignee = ?");
  const matchingIds = (findStmt.all(oldName) as Array<{ id: string }>).map((r) => r.id);

  if (matchingIds.length === 0) return [];

  const updateStmt = db.prepare(
    "UPDATE tasks SET assignee = ?, updatedAt = ? WHERE assignee = ?"
  );
  updateStmt.run(newName, now, oldName);

  const selectUpdated = db.prepare("SELECT * FROM tasks WHERE assignee = ? ORDER BY position ASC");
  return (selectUpdated.all(newName) as unknown as Task[]).filter((t) =>
    matchingIds.includes(t.id)
  );
}
