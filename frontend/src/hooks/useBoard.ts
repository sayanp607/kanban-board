import { useState, useEffect, useRef, useCallback } from "react";
import { Task, COLUMNS, ColumnStatus, ToastMessage, BoardEvent } from "../types";
import { FeedbackEvent } from "../components/FeedbackAnimation";
import {
  fetchBoard,
  createTaskApi,
  updateTaskApi,
  deleteTaskApi,
  renameAssigneeApi,
  CLIENT_ID,
  API_BASE,
  isLocalSimulatedFailure,
  setLocalSimulatedFailure,
} from "../api";

export function useBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [feedbackEvent, setFeedbackEvent] = useState<FeedbackEvent | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const [simulatedFailure, setSimulatedFailureState] = useState<boolean>(
    isLocalSimulatedFailure()
  );

  const triggerFeedback = useCallback((type: FeedbackEvent["type"]) => {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setFeedbackEvent({
      id: `${type}-${Date.now()}`,
      type,
    });
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackEvent(null);
      feedbackTimerRef.current = null;
    }, 1600);
  }, []);

  // Keep a ref of tasks for synchronous reading inside async handlers / event callbacks
  const tasksRef = useRef<Task[]>([]);
  tasksRef.current = tasks;

  // Track tasks actively locked by the user (e.g. currently open in modal or dragging)
  const activeEditingTaskIdRef = useRef<string | null>(null);

  // Toast notification helper
  const addToast = useCallback(
    (type: ToastMessage["type"], title: string, message: string) => {
      const id = "toast-" + Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleSimulatedFailure = useCallback(() => {
    setSimulatedFailureState((prev) => {
      const next = !prev;
      setLocalSimulatedFailure(next);
      addToast(
        next ? "error" : "info",
        next ? "Simulated API Failure Enabled" : "Simulated API Failure Disabled",
        next
          ? "Mutations will now intentionally fail with HTTP 500 to test optimistic rollback."
          : "Mutations will now succeed normally."
      );
      return next;
    });
  }, [addToast]);

  // Initial fetch
  useEffect(() => {
    let mounted = true;
    fetchBoard()
      .then((data) => {
        if (mounted) {
          setTasks(data.tasks);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load initial board:", err);
        if (mounted) {
          setLoading(false);
          addToast("error", "Failed to Load Board", err.message);
        }
      });

    return () => {
      mounted = false;
    };
  }, [addToast]);

  // Server-Sent Events (SSE) live subscription
  useEffect(() => {
    const sseUrl = `${API_BASE}/events?clientId=${CLIENT_ID}`;
    const eventSource = new EventSource(sseUrl);

    eventSource.onopen = () => {
      console.log("[SSE] Connected to real-time event stream.");
      setIsConnected(true);
    };

    eventSource.onmessage = (e) => {
      try {
        const payload: BoardEvent = JSON.parse(e.data);

        if (payload.type === "CONNECTED") {
          if (typeof payload.onlineCount === "number") {
            setOnlineCount(payload.onlineCount);
          }
          return;
        }

        if (payload.type === "PRESENCE") {
          setOnlineCount(payload.onlineCount);
          return;
        }

        // Echo Cancellation: Skip self-originated updates
        if ("senderId" in payload && payload.senderId === CLIENT_ID) {
          return;
        }

        switch (payload.type) {
          case "TASK_CREATED": {
            setTasks((prev) => {
              // Avoid duplicate if already present
              if (prev.some((t) => t.id === payload.task.id)) return prev;
              return [...prev, payload.task];
            });
            break;
          }
          case "TASK_UPDATED": {
            // Avoid overwriting a task if the local user is actively editing it right now
            if (activeEditingTaskIdRef.current === payload.task.id) {
              console.warn(
                `[SSE] Skipped updating task ${payload.task.id} because user is actively editing it.`
              );
              return;
            }

            setTasks((prev) =>
              prev.map((t) => {
                if (t.id !== payload.task.id) return t;
                // Only update if incoming event has a newer or equal timestamp
                if (
                  new Date(payload.task.updatedAt).getTime() >=
                  new Date(t.updatedAt).getTime()
                ) {
                  return payload.task;
                }
                return t;
              })
            );
            break;
          }
          case "TASK_DELETED": {
            setTasks((prev) => prev.filter((t) => t.id !== payload.id));
            break;
          }
        }
      } catch (err) {
        // Heartbeat or comment line, safely ignore
      }
    };

    eventSource.onerror = () => {
      setIsConnected(false);
    };

    return () => {
      eventSource.close();
    };
  }, []);

  // 1. Optimistic Task Movement (Drag & Drop)
  const moveTask = useCallback(
    async (taskId: string, targetStatus: ColumnStatus, newPosition: number) => {
      // Step A: Take snapshot of existing state before mutation
      const snapshot = [...tasksRef.current];

      const targetTask = snapshot.find((t) => t.id === taskId);
      if (!targetTask) return;

      const previousStatus = targetTask.status;
      const previousPosition = targetTask.position;

      // Check if unchanged
      if (previousStatus === targetStatus && previousPosition === newPosition) {
        return;
      }

      // Step B: Optimistically update UI state immediately
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === taskId) {
            return {
              ...t,
              status: targetStatus,
              position: newPosition,
              updatedAt: new Date().toISOString(),
            };
          }
          return t;
        })
      );

      // Step C: Persist change to the API
      try {
        await updateTaskApi(taskId, {
          status: targetStatus,
          position: newPosition,
        });
      } catch (err: any) {
        // Step D: Rollback immediately if API call fails
        console.error("API update failed, rolling back task movement:", err);
        setTasks(snapshot);
        addToast(
          "error",
          "Action Failed (Rolled Back)",
          err.message || "Failed to persist task position to backend."
        );
      }
    },
    [addToast]
  );

  // 2. Optimistic Task Update (Edit details in Modal)
  const updateTask = useCallback(
    async (taskId: string, updates: Partial<Task>) => {
      const snapshot = [...tasksRef.current];

      // Optimistic update
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === taskId) {
            return {
              ...t,
              ...updates,
              updatedAt: new Date().toISOString(),
            };
          }
          return t;
        })
      );

      try {
        await updateTaskApi(taskId, updates);
        triggerFeedback("updated");
        addToast("success", "Task Updated", "Task details updated successfully.");
      } catch (err: any) {
        // Rollback
        setTasks(snapshot);
        addToast(
          "error",
          "Update Failed (Rolled Back)",
          err.message || "Failed to update task. Restored previous values."
        );
        throw err;
      }
    },
    [addToast, triggerFeedback]
  );

  // 3. Optimistic Task Creation
  const createTask = useCallback(
    async (taskData: Omit<Task, "id" | "position" | "updatedAt"> & { position?: number }) => {
      // Generate temporary optimistic task ID
      const tempId = `temp-${Date.now()}`;
      const optimisticTask: Task = {
        id: tempId,
        title: taskData.title,
        description: taskData.description,
        priority: taskData.priority,
        assignee: taskData.assignee,
        status: taskData.status,
        position: taskData.position ?? 99999,
        updatedAt: new Date().toISOString(),
      };

      const snapshot = [...tasksRef.current];

      // Optimistic insert
      setTasks((prev) => [...prev, optimisticTask]);

      try {
        const created = await createTaskApi(taskData);
        // Replace temporary task with confirmed server task
        setTasks((prev) => prev.map((t) => (t.id === tempId ? created : t)));
        triggerFeedback("created");
        addToast("success", "Task Created", `"${created.title}" added to ${created.status}.`);
      } catch (err: any) {
        // Rollback
        setTasks(snapshot);
        addToast(
          "error",
          "Creation Failed (Rolled Back)",
          err.message || "Could not create task on server."
        );
        throw err;
      }
    },
    [addToast, triggerFeedback]
  );

  // 4. Optimistic Task Deletion
  const deleteTask = useCallback(
    async (taskId: string) => {
      const snapshot = [...tasksRef.current];
      const taskToDelete = snapshot.find((t) => t.id === taskId);

      // Optimistic removal
      setTasks((prev) => prev.filter((t) => t.id !== taskId));

      try {
        await deleteTaskApi(taskId);
        triggerFeedback("deleted");
        addToast(
          "success",
          "Task Deleted",
          taskToDelete ? `Deleted "${taskToDelete.title}"` : "Task deleted."
        );
      } catch (err: any) {
        // Rollback
        setTasks(snapshot);
        addToast(
          "error",
          "Delete Failed (Rolled Back)",
          err.message || "Could not delete task on server."
        );
        throw err;
      }
    },
    [addToast, triggerFeedback]
  );

  // 5. Optimistic Assignee Rename across all tasks
  const renameAssignee = useCallback(
    async (oldName: string, newName: string) => {
      const snapshot = [...tasksRef.current];

      setTasks((prev) =>
        prev.map((t) =>
          t.assignee === oldName
            ? { ...t, assignee: newName, updatedAt: new Date().toISOString() }
            : t
        )
      );

      try {
        const res = await renameAssigneeApi(oldName, newName);
        triggerFeedback("updated");
        addToast(
          "success",
          "Assignee Renamed",
          `Updated "${oldName}" to "${newName}" across ${res.updatedCount} task(s).`
        );
      } catch (err: any) {
        setTasks(snapshot);
        addToast(
          "error",
          "Rename Failed (Rolled Back)",
          err.message || "Could not rename assignee."
        );
        throw err;
      }
    },
    [addToast, triggerFeedback]
  );

  return {
    tasks,
    columns: COLUMNS,
    loading,
    isConnected,
    onlineCount,
    toasts,
    feedbackEvent,
    simulatedFailure,
    activeEditingTaskIdRef,
    moveTask,
    updateTask,
    createTask,
    deleteTask,
    renameAssignee,
    removeToast,
    toggleSimulatedFailure,
  };
}
