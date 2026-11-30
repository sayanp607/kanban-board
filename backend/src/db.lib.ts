/**
 * db.lib.ts — Pure, testable database logic.
 *
 * Accepts any DatabaseSync instance (file-backed or :memory:) so tests
 * can pass an in-memory DB without touching the filesystem.
 */
import { DatabaseSync } from "node:sqlite";
import { Task } from "./types.js";

export function initSchema(db: DatabaseSync): void {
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
}

export function dbGetAllTasks(db: DatabaseSync): Task[] {
  const stmt = db.prepare("SELECT * FROM tasks ORDER BY position ASC");
  return stmt.all() as unknown as Task[];
}

export function dbGetTaskById(db: DatabaseSync, id: string): Task | null {
  const stmt = db.prepare("SELECT * FROM tasks WHERE id = ?");
  const result = stmt.get(id);
  return result ? (result as unknown as Task) : null;
}

export function dbCreateTask(db: DatabaseSync, task: Task): Task {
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

export function dbUpdateTask(
  db: DatabaseSync,
  id: string,
  updates: Partial<Task>
): Task | null {
  const existing = dbGetTaskById(db, id);
  if (!existing) return null;

  const updated: Task = {
    ...existing,
    ...updates,
    id: existing.id,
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

export function dbDeleteTask(db: DatabaseSync, id: string): boolean {
  const stmt = db.prepare("DELETE FROM tasks WHERE id = ?");
  const result = stmt.run(id);
  return Number(result.changes) > 0;
}

export function dbGetMaxPosition(db: DatabaseSync, status: string): number {
  const stmt = db.prepare(
    "SELECT MAX(position) as maxPos FROM tasks WHERE status = ?"
  );
  const res = stmt.get(status) as { maxPos: number | null };
  return res && res.maxPos !== null ? res.maxPos : 0;
}

export function dbRenameAssignee(
  db: DatabaseSync,
  oldName: string,
  newName: string
): Task[] {
  const now = new Date().toISOString();
  const findStmt = db.prepare("SELECT id FROM tasks WHERE assignee = ?");
  const matchingIds = (findStmt.all(oldName) as Array<{ id: string }>).map(
    (r) => r.id
  );

  if (matchingIds.length === 0) return [];

  const updateStmt = db.prepare(
    "UPDATE tasks SET assignee = ?, updatedAt = ? WHERE assignee = ?"
  );
  updateStmt.run(newName, now, oldName);

  const selectUpdated = db.prepare(
    "SELECT * FROM tasks WHERE assignee = ? ORDER BY position ASC"
  );
  return (selectUpdated.all(newName) as unknown as Task[]).filter((t) =>
    matchingIds.includes(t.id)
  );
}
