import { Task } from "./types";

// Persistent or session client ID to distinguish self-originated updates
function getOrCreateClientId(): string {
  let id = sessionStorage.getItem("kanban_client_id");
  if (!id) {
    id = "client-" + Math.random().toString(36).substring(2, 9);
    sessionStorage.setItem("kanban_client_id", id);
  }
  return id;
}

export const CLIENT_ID = getOrCreateClientId();

// Toggle simulated failure locally or remotely
let localSimulatedFailure = false;

export function setLocalSimulatedFailure(enabled: boolean) {
  localSimulatedFailure = enabled;
}

export function isLocalSimulatedFailure(): boolean {
  return localSimulatedFailure;
}

// Use VITE_API_URL when frontend and backend are hosted on separate domains (e.g. Vercel + Render),
// otherwise default to relative "/api" (Vite dev proxy / NGINX reverse proxy).
const rawApiUrl = import.meta.env.VITE_API_URL?.trim() || "";
export const API_BASE = rawApiUrl
  ? `${rawApiUrl.replace(/\/+$/, "")}/api`
  : "/api";

function getHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-client-id": CLIENT_ID,
  };
  if (localSimulatedFailure) {
    headers["x-simulate-failure"] = "true";
  }
  return headers;
}

export async function fetchBoard(): Promise<{ columns: string[]; tasks: Task[] }> {
  const res = await fetch(`${API_BASE}/board`);
  if (!res.ok) {
    throw new Error(`Failed to load board: ${res.statusText}`);
  }
  return res.json();
}

export async function createTaskApi(taskData: Partial<Task>): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(taskData),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Failed to create task (HTTP ${res.status})`);
  }
  return res.json();
}

export async function updateTaskApi(id: string, updates: Partial<Task>): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${id}`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Failed to update task (HTTP ${res.status})`);
  }
  return res.json();
}

export async function deleteTaskApi(id: string): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE}/tasks/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Failed to delete task (HTTP ${res.status})`);
  }
  return res.json();
}

export async function renameAssigneeApi(
  oldName: string,
  newName: string
): Promise<{ updatedCount: number; tasks: Task[] }> {
  const res = await fetch(`${API_BASE}/assignees/rename`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify({ oldName, newName }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Failed to rename assignee (HTTP ${res.status})`);
  }
  return res.json();
}
