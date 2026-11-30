import React from "react";
import { Droppable } from "@hello-pangea/dnd";
import { ColumnStatus, Task } from "../types";
import { TaskCard } from "./TaskCard";
import { Plus } from "lucide-react";

interface ColumnProps {
  status: ColumnStatus;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onDeleteTask: (id: string, e: React.MouseEvent) => void;
  onAddTaskToColumn: (status: ColumnStatus) => void;
}

export const Column: React.FC<ColumnProps> = ({
  status,
  tasks,
  onTaskClick,
  onDeleteTask,
  onAddTaskToColumn,
}) => {
  const renderCountBadge = (col: ColumnStatus, count: number) => {
    switch (col) {
      case "Backlog":
        return (
          <span className="w-6 h-6 rounded-full bg-[#E63946] text-white text-xs font-bold flex items-center justify-center">
            {count}
          </span>
        );
      case "Todo":
        return (
          <span className="w-6 h-6 bg-[#F4C430] text-zinc-900 text-xs font-bold flex items-center justify-center">
            {count}
          </span>
        );
      case "In Progress":
        return (
          <div className="relative w-7 h-6 flex items-center justify-center">
            <svg viewBox="0 0 28 24" className="w-7 h-6 fill-[#1D8FE1]">
              <polygon points="14,0 28,24 0,24" />
            </svg>
            <span className="absolute bottom-0.5 text-[11px] font-bold text-white leading-none">
              {count}
            </span>
          </div>
        );
      case "Done":
        return (
          <span className="w-6 h-6 bg-zinc-900 text-white text-xs font-bold flex items-center justify-center">
            {count}
          </span>
        );
    }
  };

  const getTopBarColor = (col: ColumnStatus) => {
    switch (col) {
      case "Backlog":
        return "bg-[#E63946]";
      case "Todo":
        return "bg-[#F4C430]";
      case "In Progress":
        return "bg-[#1D8FE1]";
      case "Done":
        return "bg-zinc-900";
    }
  };

  return (
    <div className="flex-1 min-w-[270px] max-w-[330px] flex flex-col bg-white border-2 border-zinc-900 flex-shrink-0">
      {/* Thick Bauhaus Colored Top Bar */}
      <div className={`h-1.5 w-full ${getTopBarColor(status)}`} />

      {/* Column Header */}
      <div className="px-4 py-3.5 border-b border-zinc-900 flex items-center justify-between bg-white">
        <h2 className="font-display text-sm font-bold text-zinc-900 tracking-[0.14em] uppercase">
          {status === "Todo" ? "TO DO" : status}
        </h2>
        {renderCountBadge(status, tasks.length)}
      </div>

      {/* Droppable Task Area */}
      <Droppable droppableId={status}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`p-3.5 flex-1 flex flex-col min-h-[380px] transition-colors overflow-y-auto max-h-[calc(100vh-225px)] ${
              snapshot.isDraggingOver ? "bg-[#F4F1E8]" : "bg-white"
            }`}
          >
            {tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                onClick={onTaskClick}
                onDelete={onDeleteTask}
              />
            ))}
            {provided.placeholder}

            {/* Dashed "+ ADD TASK" button matching screenshot */}
            <button
              onClick={() => onAddTaskToColumn(status)}
              className="mt-1 w-full py-3 px-3 border-2 border-dashed border-zinc-300 hover:border-zinc-900 hover:bg-[#FAF8F2] text-zinc-400 hover:text-zinc-900 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          </div>
        )}
      </Droppable>
    </div>
  );
};
