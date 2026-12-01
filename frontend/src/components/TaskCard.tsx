import React from "react";
import { Draggable } from "@hello-pangea/dnd";
import { Task } from "../types";
import { Trash2, GripVertical, Edit3 } from "lucide-react";

interface TaskCardProps {
  task: Task;
  index: number;
  onClick: (task: Task) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarColor(name: string): string {
  const palette = [
    "bg-[#E63946] text-white",
    "bg-[#1D8FE1] text-white",
    "bg-[#F4C430] text-zinc-900",
    "bg-zinc-900 text-white",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  index,
  onClick,
  onDelete,
}) => {
  const triangleClass =
    task.priority === "high"
      ? "corner-triangle-high"
      : task.priority === "medium"
      ? "corner-triangle-medium"
      : "corner-triangle-low";

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onClick(task)}
          className={`group relative bg-[#F7F5EE] border-[1.5px] border-zinc-900 p-3.5 mb-3 transition-all select-none cursor-grab active:cursor-grabbing ${
            snapshot.isDragging
              ? "shadow-[5px_5px_0px_0px_#18181b] -translate-y-0.5 z-50 bg-white"
              : "hover:shadow-[3px_3px_0px_0px_#18181b] hover:-translate-x-[1px] hover:-translate-y-[1px]"
          }`}
        >
          {/* Top-right Bauhaus priority corner triangle */}
          <div
            className={`absolute top-0 right-0 w-0 h-0 ${triangleClass}`}
            title={`Priority: ${task.priority}`}
          />

          {/* Top-right actions (always visible for discoverability) */}
          <div className="flex items-start justify-between gap-2 mb-2 pr-3">
            <h3 className="text-[13px] font-bold tracking-[0.03em] text-zinc-900 leading-snug line-clamp-2">
              {task.title}
            </h3>

            <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity flex-shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClick(task);
                }}
                className="p-1 text-zinc-500 hover:text-[#1D8FE1] transition-colors"
                title="Edit task"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => onDelete(task.id, e)}
                className="p-1 text-zinc-500 hover:text-[#E63946] transition-colors"
                title="Delete task"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <div
                className="p-1 text-zinc-400 group-hover:text-zinc-900 transition-colors"
                title="Drag anywhere on card to reorder or move"
              >
                <GripVertical className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Description preview if present */}
          {task.description && (
            <p className="text-[11px] font-medium tracking-[0.01em] text-zinc-600 line-clamp-2 leading-relaxed mb-3">
              {task.description}
            </p>
          )}

          {/* Bottom row: Black Priority Tag + Colored Initials Circle */}
          <div className="flex items-center justify-between pt-2">
            <span className="bg-zinc-900 text-white text-[9px] font-bold uppercase tracking-widest px-2 py-1">
              {task.priority}
            </span>

            <div className="flex items-center gap-2">
              <span
                className="text-[10px] font-medium text-zinc-500 hidden sm:inline truncate max-w-[90px]"
                title={task.assignee}
              >
                {task.assignee}
              </span>
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] border border-zinc-900 ${getAvatarColor(
                  task.assignee || "Unassigned"
                )}`}
                title={`Assigned to: ${task.assignee || "Unassigned"}`}
              >
                {getInitials(task.assignee || "?")}
              </div>
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
};
