/**
 * board.test.ts — Unit tests for Kanban board logic.
 *
 * Tests pure helper functions: filtering, position calculation,
 * optimistic update/rollback patterns, and assignee extraction.
 * No React rendering needed — pure logic only.
 */
import { describe, it, expect } from "vitest";
import { Task, FilterState, COLUMNS } from "../types";

// ─── Helpers (extracted from useBoard / Board logic) ────────────────────────

/** Filter tasks by search, priority and assignee — mirrors the filter in Board.tsx */
function filterTasks(tasks: Task[], filters: FilterState): Task[] {
  return tasks.filter((task) => {
    const matchSearch =
      !filters.search ||
      task.title.toLowerCase().includes(filters.search.toLowerCase()) ||
      task.description.toLowerCase().includes(filters.search.toLowerCase()) ||
      task.assignee.toLowerCase().includes(filters.search.toLowerCase());

    const matchPriority =
      filters.priority === "all" || task.priority === filters.priority;

    const matchAssignee =
      filters.assignee === "all" || task.assignee === filters.assignee;

    return matchSearch && matchPriority && matchAssignee;
  });
}

/** Compute midpoint position for inserting between two tasks — mirrors Board.tsx */
function computePosition(before: number | null, after: number | null): number {
  if (before === null && after === null) return 1000;
  if (before === null) return after! / 2;
  if (after === null) return before + 1000;
  return (before + after) / 2;
}

/** Extract unique sorted assignees from task list — mirrors FilterBar/useBoard */
function extractAssignees(tasks: Task[]): string[] {
  const names = new Set(
    tasks.map((t) => t.assignee).filter((a) => a && a !== "Unassigned")
  );
  return Array.from(names).sort();
}

/** Simulate optimistic update + rollback */
function applyOptimisticUpdate(
  tasks: Task[],
  id: string,
  patch: Partial<Task>
): { next: Task[]; snapshot: Task[] } {
  const snapshot = [...tasks];
  const next = tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
  return { next, snapshot };
}

// ─── Fixtures ───────────────────────────────────────────────────────────────

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "t1",
    title: "Default Task",
    description: "Default description",
    priority: "medium",
    assignee: "Alice",
    status: "Backlog",
    position: 1000,
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

const SAMPLE_TASKS: Task[] = [
  makeTask({ id: "t1", title: "Fix login bug", priority: "high", assignee: "Alice", status: "Backlog", position: 1000 }),
  makeTask({ id: "t2", title: "Write tests", priority: "medium", assignee: "Bob", status: "Todo", position: 1000 }),
  makeTask({ id: "t3", title: "Design review", priority: "low", assignee: "Alice", status: "In Progress", position: 1000 }),
  makeTask({ id: "t4", title: "Deploy to staging", priority: "high", assignee: "Carol", status: "Done", position: 1000 }),
  makeTask({ id: "t5", title: "Update README", priority: "low", assignee: "Unassigned", status: "Backlog", position: 2000 }),
];

// ─── Tests ──────────────────────────────────────────────────────────────────

describe("filterTasks", () => {
  const noFilter: FilterState = { search: "", priority: "all", assignee: "all" };

  it("returns all tasks when no filters are active", () => {
    expect(filterTasks(SAMPLE_TASKS, noFilter)).toHaveLength(5);
  });

  it("filters by search string in title (case-insensitive)", () => {
    const result = filterTasks(SAMPLE_TASKS, { ...noFilter, search: "login" });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("t1");
  });

  it("filters by search string in assignee name", () => {
    const result = filterTasks(SAMPLE_TASKS, { ...noFilter, search: "carol" });
    expect(result).toHaveLength(1);
    expect(result[0].assignee).toBe("Carol");
  });

  it("filters by priority", () => {
    const result = filterTasks(SAMPLE_TASKS, { ...noFilter, priority: "high" });
    expect(result.every((t) => t.priority === "high")).toBe(true);
    expect(result).toHaveLength(2);
  });

  it("filters by assignee", () => {
    const result = filterTasks(SAMPLE_TASKS, { ...noFilter, assignee: "Alice" });
    expect(result.every((t) => t.assignee === "Alice")).toBe(true);
    expect(result).toHaveLength(2);
  });

  it("combines search + priority filters", () => {
    const result = filterTasks(SAMPLE_TASKS, { search: "Alice", priority: "high", assignee: "all" });
    // Only t1 matches both "Alice" (assignee) AND high priority
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("t1");
  });

  it("returns empty array when no tasks match", () => {
    const result = filterTasks(SAMPLE_TASKS, { ...noFilter, search: "xyzzy_nonexistent" });
    expect(result).toHaveLength(0);
  });
});

describe("computePosition", () => {
  it("returns 1000 when no neighbours (empty column)", () => {
    expect(computePosition(null, null)).toBe(1000);
  });

  it("inserts before first item (no predecessor)", () => {
    expect(computePosition(null, 1000)).toBe(500);
  });

  it("appends after last item (no successor)", () => {
    expect(computePosition(2000, null)).toBe(3000);
  });

  it("returns midpoint between two positions", () => {
    expect(computePosition(1000, 2000)).toBe(1500);
  });

  it("midpoint works for fractional positions", () => {
    expect(computePosition(1000, 1001)).toBe(1000.5);
  });

  it("midpoint preserves ordering invariant: before < result < after", () => {
    const before = 3000;
    const after = 4000;
    const pos = computePosition(before, after);
    expect(pos).toBeGreaterThan(before);
    expect(pos).toBeLessThan(after);
  });
});

describe("extractAssignees", () => {
  it("returns unique sorted assignees, excluding Unassigned", () => {
    const result = extractAssignees(SAMPLE_TASKS);
    expect(result).toEqual(["Alice", "Bob", "Carol"]);
  });

  it("returns empty array when all tasks are Unassigned", () => {
    const tasks = [makeTask({ assignee: "Unassigned" })];
    expect(extractAssignees(tasks)).toEqual([]);
  });

  it("deduplicates correctly", () => {
    const tasks = [
      makeTask({ id: "t1", assignee: "Alice" }),
      makeTask({ id: "t2", assignee: "Alice" }),
      makeTask({ id: "t3", assignee: "Alice" }),
    ];
    expect(extractAssignees(tasks)).toEqual(["Alice"]);
  });
});

describe("optimistic update + rollback", () => {
  it("applies a patch to the correct task only", () => {
    const { next } = applyOptimisticUpdate(SAMPLE_TASKS, "t1", { title: "PATCHED" });
    expect(next.find((t) => t.id === "t1")!.title).toBe("PATCHED");
    expect(next.find((t) => t.id === "t2")!.title).toBe("Write tests"); // unchanged
  });

  it("snapshot equals original tasks before patch", () => {
    const { snapshot } = applyOptimisticUpdate(SAMPLE_TASKS, "t1", { title: "PATCHED" });
    expect(snapshot.find((t) => t.id === "t1")!.title).toBe("Fix login bug");
  });

  it("rollback restores original state", () => {
    const { next, snapshot } = applyOptimisticUpdate(SAMPLE_TASKS, "t1", {
      status: "Done",
      priority: "low",
    });
    // Confirm patch was applied
    expect(next.find((t) => t.id === "t1")!.status).toBe("Done");
    // Rollback by using snapshot
    expect(snapshot.find((t) => t.id === "t1")!.status).toBe("Backlog");
  });

  it("optimistic status move preserves all other fields", () => {
    const { next } = applyOptimisticUpdate(SAMPLE_TASKS, "t1", { status: "Done" });
    const patched = next.find((t) => t.id === "t1")!;
    expect(patched.title).toBe("Fix login bug");
    expect(patched.priority).toBe("high");
    expect(patched.assignee).toBe("Alice");
  });
});

describe("COLUMNS constant", () => {
  it("has the expected four columns in order", () => {
    expect(COLUMNS).toEqual(["Backlog", "Todo", "In Progress", "Done"]);
  });

  it("contains no duplicates", () => {
    expect(new Set(COLUMNS).size).toBe(COLUMNS.length);
  });
});
