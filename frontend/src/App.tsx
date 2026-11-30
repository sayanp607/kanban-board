import React, { useState, useMemo } from "react";
import { useBoard } from "./hooks/useBoard";
import { useUrlState } from "./hooks/useUrlState";
import { Header } from "./components/Header";
import { FilterBar } from "./components/FilterBar";
import { Board } from "./components/Board";
import { TaskModal } from "./components/TaskModal";
import { Toast } from "./components/Toast";
import { ColumnStatus, Task } from "./types";
import { Loader2 } from "lucide-react";

export const App: React.FC = () => {
  const {
    tasks,
    loading,
    isConnected,
    toasts,
    simulatedFailure,
    activeEditingTaskIdRef,
    moveTask,
    updateTask,
    createTask,
    deleteTask,
    removeToast,
    toggleSimulatedFailure,
  } = useBoard();

  const { filters, updateFilter, resetFilters } = useUrlState();

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTask, setModalTask] = useState<Task | null>(null);
  const [defaultColumn, setDefaultColumn] = useState<ColumnStatus>("Backlog");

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
      await updateTask(modalTask.id, data);
    } else {
      await createTask(data);
    }
  };

  const handleDeleteTask = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this task?")) {
      await deleteTask(id);
    }
  };

  const completedTasks = useMemo(
    () => tasks.filter((t) => t.status === "Done").length,
    [tasks]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F2] text-zinc-900 relative overflow-x-hidden">
      {/* Subtle Bauhaus pastel background shapes */}
      <div
        className="pointer-events-none fixed -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#F5DFD9]/60 -z-0"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed bottom-10 -left-20 w-[300px] h-[300px] rounded-full bg-[#E5EEF8]/60 -z-0"
        aria-hidden="true"
      />

      {/* Top Header */}
      <Header
        isConnected={isConnected}
        simulatedFailure={simulatedFailure}
        totalTasks={tasks.length}
        completedTasks={completedTasks}
        onToggleSimulatedFailure={toggleSimulatedFailure}
        onNewTaskClick={() => handleOpenCreateModal("Backlog")}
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
            onDeleteTask={handleDeleteTask}
            onAddTaskToColumn={handleOpenCreateModal}
          />
        </div>
      )}

      {/* Create / Edit Modal */}
      <TaskModal
        isOpen={isModalOpen}
        task={modalTask}
        defaultStatus={defaultColumn}
        onClose={handleCloseModal}
        onSave={handleSaveModal}
        onDelete={modalTask ? async (id) => { await deleteTask(id); } : undefined}
      />

      {/* Toast Alerts Container */}
      <Toast toasts={toasts} onClose={removeToast} />
    </div>
  );
};

export default App;
