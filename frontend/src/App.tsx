import React, { useState, useMemo } from "react";
import { useBoard } from "./hooks/useBoard";
import { useUrlState } from "./hooks/useUrlState";
import { Header } from "./components/Header";
import { FilterBar } from "./components/FilterBar";
import { Board } from "./components/Board";
import { TaskModal } from "./components/TaskModal";
import { DeleteConfirmModal } from "./components/DeleteConfirmModal";
import {
  AssigneeConfirmModal,
  PendingAssigneeChange,
} from "./components/AssigneeConfirmModal";
import {
  UnassignedConfirmModal,
  PendingUnassignedTask,
} from "./components/UnassignedConfirmModal";
import { FeedbackAnimation } from "./components/FeedbackAnimation";
import { Toast } from "./components/Toast";
import { BauhausCursor } from "./components/BauhausCursor";
import { ColumnStatus, Task } from "./types";
import { Loader2 } from "lucide-react";

export const App: React.FC = () => {
  const {
    tasks,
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
  } = useBoard();

  const { filters, updateFilter, resetFilters } = useUrlState();

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTask, setModalTask] = useState<Task | null>(null);
  const [defaultColumn, setDefaultColumn] = useState<ColumnStatus>("Backlog");
  const [taskPendingDelete, setTaskPendingDelete] = useState<Task | null>(null);
  const [pendingAssigneeChange, setPendingAssigneeChange] =
    useState<PendingAssigneeChange | null>(null);
  const [pendingUnassignedTask, setPendingUnassignedTask] =
    useState<PendingUnassignedTask | null>(null);

  // Derive unique assignees from all tasks
  const assignees = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) {
      if (t.assignee && t.assignee.trim()) {
        set.add(t.assignee.trim());
      }
    }
    return Array.from(set).sort();
  }, [tasks]);

  // Combined search and filters evaluation
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // 1. Search by title
      if (
        filters.search &&
        !task.title.toLowerCase().includes(filters.search.toLowerCase())
      ) {
        return false;
      }
      // 2. Filter by priority
      if (filters.priority !== "all" && task.priority !== filters.priority) {
        return false;
      }
      // 3. Filter by assignee
      if (filters.assignee !== "all" && task.assignee !== filters.assignee) {
        return false;
      }
      return true;
    });
  }, [tasks, filters]);

  // Modal Handlers
  const handleOpenCreateModal = (status: ColumnStatus = "Backlog") => {
    setModalTask(null);
    setDefaultColumn(status);
    activeEditingTaskIdRef.current = null;
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setModalTask(task);
    activeEditingTaskIdRef.current = task.id; // locks task from SSE background overwrite
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setModalTask(null);
    activeEditingTaskIdRef.current = null;
  };

  const handleSaveModal = async (data: {
    title: string;
    description: string;
    priority: Task["priority"];
    assignee: string;
    status: ColumnStatus;
  }) => {
    if (modalTask) {
      const oldName = modalTask.assignee.trim();
      const newName = data.assignee.trim();
      const isNewName = !assignees.some(
        (a) => a.toLowerCase() === newName.toLowerCase()
      );
      const otherTaskCount = tasks.filter(
        (t) => t.id !== modalTask.id && t.assignee === oldName
      ).length;

      if (
        oldName &&
        oldName !== "Unassigned" &&
        newName !== oldName
      ) {
        setPendingAssigneeChange({
          taskId: modalTask.id,
          oldName,
          newName,
          isNewName,
          otherTaskCount,
          taskData: data,
        });
        return false;
      }

      await updateTask(modalTask.id, data);
    } else {
      const trimmedAssignee = data.assignee.trim();
      if (!trimmedAssignee || trimmedAssignee === "Unassigned") {
        setPendingUnassignedTask({
          ...data,
          assignee: "Unassigned",
        });
        return false;
      }
      await createTask(data);
    }
  };

  const handleConfirmUnassigned = async (taskData: PendingUnassignedTask) => {
    setPendingUnassignedTask(null);
    handleCloseModal();
    try {
      await createTask(taskData);
    } catch {
      // Error toast & rollback already handled inside useBoard
    }
  };

  const handleRenameAssigneeAll = async (pending: PendingAssigneeChange) => {
    await updateTask(pending.taskId, pending.taskData);
    await renameAssignee(pending.oldName, pending.newName);
    if (filters.assignee === pending.oldName) {
      updateFilter("assignee", pending.newName);
    }
    setPendingAssigneeChange(null);
    handleCloseModal();
  };

  const handleCreateNewAssignee = async (pending: PendingAssigneeChange) => {
    await updateTask(pending.taskId, pending.taskData);
    setPendingAssigneeChange(null);
    handleCloseModal();
  };

  const handleRequestDeleteTask = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = tasks.find((t) => t.id === id);
    if (target) {
      setTaskPendingDelete(target);
    }
  };

  const handleConfirmDelete = async (task: Task) => {
    setTaskPendingDelete(null);
    if (modalTask?.id === task.id) {
      handleCloseModal();
    }
    try {
      await deleteTask(task.id);
    } catch {
      // Error toast & rollback already handled inside useBoard
    }
  };

  const completedTasks = useMemo(
    () => tasks.filter((t) => t.status === "Done").length,
    [tasks]
  );

  const handleExport = (format: "json" | "csv") => {
    const dateTag = new Date().toISOString().slice(0, 10);
    let content = "";
    let mimeType = "";
    let filename = "";

    if (format === "json") {
      content = JSON.stringify(tasks, null, 2);
      mimeType = "application/json;charset=utf-8";
      filename = `kanban-board-${dateTag}.json`;
    } else {
      const escapeCsv = (val: string | number) => {
        const str = String(val ?? "");
        return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
      };
      const headers = ["id", "title", "description", "priority", "assignee", "status", "position", "updatedAt"];
      const rows = tasks.map((t) =>
        [t.id, t.title, t.description, t.priority, t.assignee, t.status, t.position, t.updatedAt]
          .map(escapeCsv)
          .join(",")
      );
      content = [headers.join(","), ...rows].join("\r\n");
      mimeType = "text/csv;charset=utf-8";
      filename = `kanban-board-${dateTag}.csv`;
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F2] text-zinc-900 relative overflow-x-hidden">
      <BauhausCursor />
      {/* Subtle Bauhaus pastel background shapes */}
      <div
        className="pointer-events-none fixed -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#FAD4C8] z-0"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed bottom-10 -left-20 w-[300px] h-[300px] rounded-full bg-[#D4E6FA] z-0"
        aria-hidden="true"
      />

      {/* Top Header */}
      <Header
        isConnected={isConnected}
        onlineCount={onlineCount}
        simulatedFailure={simulatedFailure}
        totalTasks={tasks.length}
        completedTasks={completedTasks}
        onToggleSimulatedFailure={toggleSimulatedFailure}
        onNewTaskClick={() => handleOpenCreateModal("Backlog")}
        onExport={handleExport}
      />

      {/* URL-synchronized Search & Filters */}
      <FilterBar
        filters={filters}
        assignees={assignees}
        totalTasks={tasks.length}
        filteredTasks={filteredTasks.length}
        onUpdateFilter={updateFilter}
        onResetFilters={resetFilters}
      />

      {/* Main Board View */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 z-10">
          <Loader2 className="w-8 h-8 text-zinc-900 animate-spin" />
          <p className="text-xs text-zinc-600 font-bold uppercase tracking-widest">
            Loading Kanban board...
          </p>
        </div>
      ) : (
        <div className="relative z-10 flex-1 flex flex-col">
          <Board
            tasks={tasks}
            filteredTasks={filteredTasks}
            onMoveTask={moveTask}
            onTaskClick={handleOpenEditModal}
            onDeleteTask={handleRequestDeleteTask}
            onAddTaskToColumn={handleOpenCreateModal}
          />
        </div>
      )}

      {/* Create / Edit Modal */}
      <TaskModal
        isOpen={isModalOpen}
        task={modalTask}
        defaultStatus={defaultColumn}
        assignees={assignees}
        onClose={handleCloseModal}
        onSave={handleSaveModal}
        onDelete={
          modalTask
            ? async (id) => {
                const target = tasks.find((t) => t.id === id) || modalTask;
                setTaskPendingDelete(target);
              }
            : undefined
        }
      />

      {/* Custom Bauhaus Delete Confirmation Popup */}
      <DeleteConfirmModal
        task={taskPendingDelete}
        onCancel={() => setTaskPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Assignee Rename vs Create New Confirmation Popup */}
      <AssigneeConfirmModal
        pending={pendingAssigneeChange}
        onCancel={() => setPendingAssigneeChange(null)}
        onRenameAll={handleRenameAssigneeAll}
        onCreateNew={handleCreateNewAssignee}
      />

      {/* Empty Assignee Confirmation Popup on New Task Creation */}
      <UnassignedConfirmModal
        pendingTask={pendingUnassignedTask}
        onBackToEdit={() => setPendingUnassignedTask(null)}
        onConfirmUnassigned={handleConfirmUnassigned}
      />

      {/* Joy (Create) / Sorrow (Delete) Micro-Animation */}
      <FeedbackAnimation event={feedbackEvent} />

      {/* Toast Alerts Container */}
      <Toast toasts={toasts} onClose={removeToast} />
    </div>
  );
};

export default App;
