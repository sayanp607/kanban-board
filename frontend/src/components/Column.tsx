import React, { useState } from "react";
import { Droppable } from "@hello-pangea/dnd";
import { ColumnStatus, Task } from "../types";
import { TaskCard } from "./TaskCard";
import { Plus, ChevronDown, ChevronUp } from "lucide-react";

const MAX_VISIBLE_TASKS = 3;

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
  const [isExpanded, setIsExpanded] = useState(false);

  const hasMore = tasks.length > MAX_VISIBLE_TASKS;
  const visibleTasks = isExpanded ? tasks : tasks.slice(0, MAX_VISIBLE_TASKS);
  const hiddenCount = tasks.length - MAX_VISIBLE_TASKS;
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
    <div className="w-full flex flex-col bg-white border-2 border-zinc-900">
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
            className={`p-3.5 flex-1 flex flex-col min-h-[140px] lg:min-h-[380px] transition-colors lg:overflow-y-auto lg:max-h-[calc(100vh-225px)] ${
              snapshot.isDraggingOver ? "bg-[#F4F1E8]" : "bg-white"
            }`}
          >
            {visibleTasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                onClick={onTaskClick}
                onDelete={onDeleteTask}
              />
            ))}
            {provided.placeholder}

            {/* Expand / Collapse toggle when column has > 3 tasks */}
            {hasMore && (
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="mb-2.5 w-full py-2 px-3 bg-[#F4F1E8] hover:bg-zinc-900 hover:text-white border-[1.5px] border-zinc-900 text-zinc-900 text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Show Less</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>
                      +{hiddenCount} More {hiddenCount === 1 ? "Item" : "Items"}
                    </span>
                  </>
                )}
              </button>
            )}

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
