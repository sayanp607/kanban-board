import { Router, Request, Response, NextFunction } from "express";
import crypto from "node:crypto";
import { COLUMNS, Task } from "./types.js";
import * as db from "./db.js";
import { sseManager } from "./sse.js";

export const router = Router();

// Simulated failure configuration
// Can be triggered via header: 'x-simulate-failure: true' or query param: '?fail=true'
// or by setting the global simulated failure mode.
let simulatedFailureMode = false;

export function setSimulatedFailureMode(enabled: boolean) {
  simulatedFailureMode = enabled;
}

export function getSimulatedFailureMode(): boolean {
  return simulatedFailureMode;
}

// Middleware to inject simulated failures for optimistic rollback testing
const failureSimulationMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const headerFail = req.headers["x-simulate-failure"] === "true";
  const queryFail = req.query.fail === "true" || req.query.fail === "1";
  
  // Exclude GET /api/events and GET /api/board from failing randomly so the app can always load
  const isMutation = req.method === "POST" || req.method === "PATCH" || req.method === "DELETE";

  if (isMutation && (headerFail || queryFail || simulatedFailureMode)) {
    console.warn(`[Chaos Engine] Simulating API failure (500) for ${req.method} ${req.path}`);
    res.status(500).json({
      error: "Simulated API failure to test client optimistic rollback.",
      timestamp: new Date().toISOString(),
    });
    return;
  }
  next();
};

router.use(failureSimulationMiddleware);

// GET /api/board - Returns board columns and all tasks
router.get("/board", (_req: Request, res: Response) => {
  const tasks = db.getAllTasks();
  res.json({
    columns: COLUMNS,
    tasks,
  });
});

// GET /api/events - Server-Sent Events stream
router.get("/events", (req: Request, res: Response) => {
  const clientId = (req.query.clientId as string) || crypto.randomUUID();
  sseManager.addClient(clientId, res);

  req.on("close", () => {
    sseManager.removeClient(clientId);
  });
});

// POST /api/tasks - Create a new task
router.post("/tasks", (req: Request, res: Response) => {
  const senderId = (req.headers["x-client-id"] as string) || undefined;
  const { title, description, priority, assignee, status, position } = req.body;

  if (!title || !status) {
    res.status(400).json({ error: "Title and status are required." });
    return;
  }

  const validStatus = COLUMNS.includes(status) ? status : "Backlog";
  const finalPosition =
    typeof position === "number" ? position : db.getMaxPosition(validStatus) + 1000;

  const newTask: Task = {
    id: `task-${crypto.randomUUID().slice(0, 8)}`,
    title: String(title).trim(),
    description: String(description || "").trim(),
    priority: priority === "high" || priority === "low" ? priority : "medium",
    assignee: String(assignee || "Unassigned").trim(),
    status: validStatus,
    position: finalPosition,
    updatedAt: new Date().toISOString(),
  };

  db.createTask(newTask);

  // Broadcast to all active clients via SSE
  sseManager.broadcast({
    type: "TASK_CREATED",
    task: newTask,
    senderId,
  });

  res.status(201).json(newTask);
});

// PATCH /api/tasks/:id - Update task details or position/status
router.patch("/tasks/:id", (req: Request, res: Response) => {
  const id = String(req.params.id);
  const senderId = (req.headers["x-client-id"] as string) || undefined;
  const existing = db.getTaskById(id);

  if (!existing) {
    res.status(404).json({ error: `Task with id ${id} not found.` });
    return;
  }

  const updates = req.body;
  const updatedTask = db.updateTask(id, updates);

  if (!updatedTask) {
    res.status(500).json({ error: "Failed to update task." });
    return;
  }

  // Broadcast to all active clients via SSE
  sseManager.broadcast({
    type: "TASK_UPDATED",
    task: updatedTask,
    senderId,
  });

  res.json(updatedTask);
});

// DELETE /api/tasks/:id - Delete a task
router.delete("/tasks/:id", (req: Request, res: Response) => {
  const id = String(req.params.id);
  const senderId = (req.headers["x-client-id"] as string) || undefined;
  const existing = db.getTaskById(id);

  if (!existing) {
    res.status(404).json({ error: `Task with id ${id} not found.` });
    return;
  }

  const deleted = db.deleteTask(id);
  if (!deleted) {
    res.status(500).json({ error: "Failed to delete task." });
    return;
  }

  // Broadcast deletion
  sseManager.broadcast({
    type: "TASK_DELETED",
    id,
    senderId,
  });

  res.json({ success: true, id });
});

// PATCH /api/assignees/rename - Rename an assignee across all tasks
router.patch("/assignees/rename", (req: Request, res: Response) => {
  const senderId = (req.headers["x-client-id"] as string) || undefined;
  const { oldName, newName } = req.body;

  if (!oldName || !newName || !String(newName).trim()) {
    res.status(400).json({ error: "oldName and newName are required." });
    return;
  }

  const updatedTasks = db.renameAssignee(String(oldName).trim(), String(newName).trim());

  for (const task of updatedTasks) {
    sseManager.broadcast({
      type: "TASK_UPDATED",
      task,
      senderId,
    });
  }

  res.json({ updatedCount: updatedTasks.length, tasks: updatedTasks });
});

// Optional dev route to toggle chaos failure mode on/off
router.post("/chaos/toggle", (req: Request, res: Response) => {
  const enable = req.body.enabled !== undefined ? Boolean(req.body.enabled) : !simulatedFailureMode;
  setSimulatedFailureMode(enable);
  res.json({ simulatedFailureMode: enable });
});

router.get("/chaos/status", (_req: Request, res: Response) => {
  res.json({ simulatedFailureMode });
});
