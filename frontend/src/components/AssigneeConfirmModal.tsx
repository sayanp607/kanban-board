import React, { useState } from "react";
import { UserCheck, UserPlus, X } from "lucide-react";

export interface PendingAssigneeChange {
  taskId: string;
  oldName: string;
  newName: string;
  isNewName: boolean;
  otherTaskCount: number;
  taskData: {
    title: string;
    description: string;
    priority: "low" | "medium" | "high";
    assignee: string;
    status: "Backlog" | "Todo" | "In Progress" | "Done";
  };
}

interface AssigneeConfirmModalProps {
  pending: PendingAssigneeChange | null;
  onCancel: () => void;
  onRenameAll: (pending: PendingAssigneeChange) => Promise<void>;
  onCreateNew: (pending: PendingAssigneeChange) => Promise<void>;
}

export const AssigneeConfirmModal: React.FC<AssigneeConfirmModalProps> = ({
  pending,
  onCancel,
  onRenameAll,
  onCreateNew,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);

  if (!pending) return null;

  const handleRename = async () => {
    try {
      setIsProcessing(true);
      await onRenameAll(pending);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreate = async () => {
    try {
      setIsProcessing(true);
      await onCreateNew(pending);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/55 backdrop-blur-[2px]"
      onClick={() => !isProcessing && onCancel()}
    >
      <div
        className="w-full max-w-md min-w-0 bg-[#FAF8F2] border-2 border-zinc-900 shadow-[6px_6px_0px_0px_#18181b] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="assignee-confirm-title"
      >
        {/* Bauhaus Yellow Top Bar */}
        <div className="h-1.5 w-full bg-[#F4C430]" />

        {/* Header */}
        <div className="px-5 py-3.5 border-b-2 border-zinc-900 bg-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#1D8FE1] inline-block" />
            <h3
              id="assignee-confirm-title"
              className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-900"
            >
              Assignee Changed
            </h3>
          </div>
          <button
            onClick={onCancel}
            disabled={isProcessing}
            className="p-1 border border-transparent hover:border-zinc-900 text-zinc-500 hover:text-zinc-900 transition-colors disabled:opacity-50"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3.5 text-xs">
          <p className="text-zinc-700 font-medium leading-relaxed">
            You changed the assignee from{" "}
            <span className="px-1.5 py-0.5 bg-white border border-zinc-900 font-bold text-zinc-900">
              {pending.oldName}
            </span>{" "}
            to{" "}
            <span className="px-1.5 py-0.5 bg-[#F4C430] border border-zinc-900 font-bold text-zinc-900">
              {pending.newName}
            </span>
            .
          </p>

          <p className="text-zinc-600 leading-relaxed">
            {pending.otherTaskCount > 0 ? (
              <>
                <strong>{pending.otherTaskCount}</strong> other{" "}
                {pending.otherTaskCount === 1 ? "task is" : "tasks are"} currently
                assigned to <strong>{pending.oldName}</strong>. Did you want to
                fix a typo everywhere or add a new person?
              </>
            ) : (
              <>
                This is the only task assigned to{" "}
                <strong>{pending.oldName}</strong>. Confirm whether you want to
                rename it or create a new assignee.
              </>
            )}
          </p>

          {/* Action choices */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleRename}
              disabled={isProcessing}
              className="w-full p-3 bg-white hover:bg-[#F4C430] border-2 border-zinc-900 shadow-[3px_3px_0px_0px_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-left transition-all disabled:opacity-50"
            >
              <div className="flex items-center gap-2 font-bold text-zinc-900 uppercase tracking-wider text-[11px]">
                <UserCheck className="w-4 h-4 text-[#1D8FE1]" />
                <span>
                  Rename &ldquo;{pending.oldName}&rdquo; &rarr; &ldquo;{pending.newName}&rdquo; Everywhere
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 mt-1">
                Updates {pending.otherTaskCount > 0 ? `all ${pending.otherTaskCount + 1} tasks` : "this task"} to &ldquo;{pending.newName}&rdquo; (replaces the old name).
              </p>
            </button>

            <button
              type="button"
              onClick={handleCreate}
              disabled={isProcessing}
              className="w-full p-3 bg-white hover:bg-[#E5EEF8] border-2 border-zinc-900 shadow-[3px_3px_0px_0px_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-left transition-all disabled:opacity-50"
            >
              <div className="flex items-center gap-2 font-bold text-zinc-900 uppercase tracking-wider text-[11px]">
                <UserPlus className="w-4 h-4 text-[#E63946]" />
                <span>
                  {pending.isNewName
                    ? `Create "${pending.newName}" as New Assignee`
                    : `Reassign Only This Task to "${pending.newName}"`}
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 mt-1">
                {pending.otherTaskCount > 0
                  ? `Only assigns "${pending.newName}" to this task and keeps "${pending.oldName}" on other tasks.`
                  : `Assigns "${pending.newName}" to this task as a separate assignee.`}
              </p>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t-2 border-zinc-900 bg-white flex justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            className="px-4 py-1.5 bg-white hover:bg-zinc-100 border-2 border-zinc-900 text-zinc-900 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
