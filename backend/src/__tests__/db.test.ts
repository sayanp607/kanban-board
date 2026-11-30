/**
 * db.test.ts — Unit tests for database helper functions.
 *
 * Uses an in-memory SQLite database (no filesystem) so tests are
 * fast, isolated, and require zero setup.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { DatabaseSync } from "node:sqlite";
import {
  initSchema,
  dbCreateTask,
  dbGetTaskById,
  dbGetAllTasks,
  dbUpdateTask,
  dbDeleteTask,
  dbGetMaxPosition,
  dbRenameAssignee,
} from "../db.lib.js";
import { Task } from "../types.js";

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  initSchema(db);
  return db;
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-test-1",
    title: "Test Task",
    description: "A test description",
    priority: "medium",
    assignee: "Alice",
    status: "Backlog",
    position: 1000,
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe("initSchema", () => {
  it("creates the tasks table without errors", () => {
    const db = makeDb();
    // If table exists, getAllTasks returns an array (not throws)
    const tasks = dbGetAllTasks(db);
    expect(Array.isArray(tasks)).toBe(true);
  });

  it("is idempotent — calling twice does not throw", () => {
    const db = new DatabaseSync(":memory:");
    expect(() => {
      initSchema(db);
      initSchema(db); // second call uses CREATE TABLE IF NOT EXISTS
    }).not.toThrow();
  });
});

describe("dbCreateTask", () => {
  it("inserts a task and returns it", () => {
    const db = makeDb();
    const task = makeTask();
    const result = dbCreateTask(db, task);
    expect(result.id).toBe(task.id);
    expect(result.title).toBe("Test Task");
  });

  it("persists to the database — readable via getTaskById", () => {
    const db = makeDb();
    const task = makeTask();
    dbCreateTask(db, task);
    const fetched = dbGetTaskById(db, task.id);
    expect(fetched).not.toBeNull();
    expect(fetched!.title).toBe(task.title);
    expect(fetched!.assignee).toBe("Alice");
  });

  it("throws on duplicate id (PRIMARY KEY constraint)", () => {
    const db = makeDb();
    const task = makeTask();
    dbCreateTask(db, task);
    expect(() => dbCreateTask(db, task)).toThrow();
  });
});

describe("dbGetAllTasks", () => {
  it("returns tasks ordered by position ascending", () => {
    const db = makeDb();
    dbCreateTask(db, makeTask({ id: "t1", position: 3000 }));
    dbCreateTask(db, makeTask({ id: "t2", position: 1000 }));
    dbCreateTask(db, makeTask({ id: "t3", position: 2000 }));

    const tasks = dbGetAllTasks(db);
    expect(tasks.map((t) => t.id)).toEqual(["t2", "t3", "t1"]);
  });

  it("returns empty array when no tasks exist", () => {
    const db = makeDb();
    expect(dbGetAllTasks(db)).toEqual([]);
  });
});

describe("dbUpdateTask", () => {
  it("updates specified fields and refreshes updatedAt", () => {
    const db = makeDb();
    const task = makeTask({ updatedAt: "2024-01-01T00:00:00.000Z" });
    dbCreateTask(db, task);

    const updated = dbUpdateTask(db, task.id, { title: "Updated Title", priority: "high" });
    expect(updated).not.toBeNull();
    expect(updated!.title).toBe("Updated Title");
    expect(updated!.priority).toBe("high");
    expect(updated!.assignee).toBe("Alice"); // unchanged field preserved
    expect(updated!.updatedAt).not.toBe("2024-01-01T00:00:00.000Z"); // refreshed
  });

  it("does not change the task id even if passed in updates", () => {
    const db = makeDb();
    const task = makeTask();
    dbCreateTask(db, task);
    const updated = dbUpdateTask(db, task.id, { id: "hacked-id" } as any);
    expect(updated!.id).toBe(task.id);
  });

  it("returns null for a non-existent task id", () => {
    const db = makeDb();
    const result = dbUpdateTask(db, "non-existent", { title: "Ghost" });
    expect(result).toBeNull();
  });
});

describe("dbDeleteTask", () => {
  it("deletes an existing task and returns true", () => {
    const db = makeDb();
    const task = makeTask();
    dbCreateTask(db, task);
    expect(dbDeleteTask(db, task.id)).toBe(true);
    expect(dbGetTaskById(db, task.id)).toBeNull();
  });

  it("returns false when deleting a non-existent id", () => {
    const db = makeDb();
    expect(dbDeleteTask(db, "ghost-id")).toBe(false);
  });
});

describe("dbGetMaxPosition", () => {
  it("returns 0 when no tasks exist in the column", () => {
    const db = makeDb();
    expect(dbGetMaxPosition(db, "Backlog")).toBe(0);
  });

  it("returns the highest position in a given column", () => {
    const db = makeDb();
    dbCreateTask(db, makeTask({ id: "t1", status: "Backlog", position: 1000 }));
    dbCreateTask(db, makeTask({ id: "t2", status: "Backlog", position: 5000 }));
    dbCreateTask(db, makeTask({ id: "t3", status: "Todo", position: 9000 }));

    expect(dbGetMaxPosition(db, "Backlog")).toBe(5000);
    expect(dbGetMaxPosition(db, "Todo")).toBe(9000);
  });
});

describe("dbRenameAssignee", () => {
  it("renames all tasks with the given assignee", () => {
    const db = makeDb();
    dbCreateTask(db, makeTask({ id: "t1", assignee: "Alice" }));
    dbCreateTask(db, makeTask({ id: "t2", assignee: "Alice", position: 2000 }));
    dbCreateTask(db, makeTask({ id: "t3", assignee: "Bob", position: 3000 }));

    const renamed = dbRenameAssignee(db, "Alice", "Alicia");
    expect(renamed).toHaveLength(2);
    expect(renamed.every((t) => t.assignee === "Alicia")).toBe(true);

    // Bob is untouched
    const bob = dbGetTaskById(db, "t3");
    expect(bob!.assignee).toBe("Bob");
  });

  it("returns empty array when assignee not found", () => {
    const db = makeDb();
    const result = dbRenameAssignee(db, "Nobody", "Someone");
    expect(result).toEqual([]);
  });

  it("updates updatedAt for renamed tasks", () => {
    const db = makeDb();
    const before = new Date(Date.now() - 5000).toISOString();
    dbCreateTask(db, makeTask({ id: "t1", assignee: "Alice", updatedAt: before }));

    dbRenameAssignee(db, "Alice", "Alicia");
    const task = dbGetTaskById(db, "t1");
    expect(task!.updatedAt > before).toBe(true);
  });

  it("handles single-task assignees correctly", () => {
    const db = makeDb();
    dbCreateTask(db, makeTask({ id: "t1", assignee: "Solo" }));
    const result = dbRenameAssignee(db, "Solo", "SoloRenamed");
    expect(result).toHaveLength(1);
    expect(result[0].assignee).toBe("SoloRenamed");
  });
});
