import React, { useState } from "react";
import { UserX, UserPlus, X } from "lucide-react";
import { ColumnStatus, Task } from "../types";

export interface PendingUnassignedTask {
  title: string;
  description: string;
  priority: Task["priority"];
  assignee: string;
  status: ColumnStatus;
}

interface UnassignedConfirmModalProps {
  pendingTask: PendingUnassignedTask | null;
  onBackToEdit: () => void;
  onConfirmUnassigned: (taskData: PendingUnassignedTask) => Promise<void>;
}

export const UnassignedConfirmModal: React.FC<UnassignedConfirmModalProps> = ({
  pendingTask,
  onBackToEdit,
  onConfirmUnassigned,
}) => {
  const [isCreating, setIsCreating] = useState(false);

  if (!pendingTask) return null;

  const handleConfirm = async () => {
    try {
      setIsCreating(true);
      await onConfirmUnassigned(pendingTask);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/55 backdrop-blur-[2px]"
      onClick={() => !isCreating && onBackToEdit()}
    >
      <div
        className="w-full max-w-md min-w-0 bg-[#FAF8F2] border-2 border-zinc-900 shadow-[6px_6px_0px_0px_#18181b] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="unassigned-confirm-title"
      >
        {/* Bauhaus Yellow Top Bar */}
        <div className="h-1.5 w-full bg-[#F4C430]" />

        {/* Header */}
        <div className="px-5 py-3.5 border-b-2 border-zinc-900 bg-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#F4C430] border border-zinc-900 inline-block" />
            <h3
              id="unassigned-confirm-title"
              className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-900"
            >
              No Assignee Selected
            </h3>
          </div>
          <button
            onClick={onBackToEdit}
            disabled={isCreating}
            className="p-1 border border-transparent hover:border-zinc-900 text-zinc-500 hover:text-zinc-900 transition-colors disabled:opacity-50"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3 text-xs">
          <p className="text-zinc-700 font-medium leading-relaxed">
            You left the <strong className="text-zinc-900">Assignee</strong>{" "}
            field empty for{" "}
            <span className="px-1.5 py-0.5 bg-white border border-zinc-900 font-bold text-zinc-900">
              {pendingTask.title}
            </span>
            .
          </p>
          <p className="text-zinc-600 leading-relaxed">
            Are you sure you want to create this task as{" "}
            <strong>Unassigned</strong>, or would you like to add an assignee?
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t-2 border-zinc-900 bg-white flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onBackToEdit}
            disabled={isCreating}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white hover:bg-[#F4C430] border-2 border-zinc-900 text-zinc-900 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Assignee</span>
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isCreating}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white border-2 border-zinc-900 shadow-[2px_2px_0px_0px_#1D8FE1] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50"
          >
            <UserX className="w-3.5 h-3.5" />
            <span>{isCreating ? "Creating..." : "Keep Unassigned"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
