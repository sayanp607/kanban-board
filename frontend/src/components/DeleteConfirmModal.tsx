import React, { useEffect, useState } from "react";
import { Task } from "../types";
import { AlertTriangle, Trash2, X } from "lucide-react";

interface DeleteConfirmModalProps {
  task: Task | null;
  onCancel: () => void;
  onConfirm: (task: Task) => Promise<void>;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  task,
  onCancel,
  onConfirm,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!task) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [task, isDeleting, onCancel]);

  if (!task) return null;

  const handleConfirm = async () => {
    try {
      setIsDeleting(true);
      await onConfirm(task);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/55 backdrop-blur-[2px]"
      onClick={() => !isDeleting && onCancel()}
    >
      <div
        className="w-full max-w-md bg-[#FAF8F2] border-2 border-zinc-900 shadow-[6px_6px_0px_0px_#18181b] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
      >
        {/* Red Bauhaus top bar */}
        <div className="h-1.5 w-full bg-[#E63946]" />

        {/* Header */}
        <div className="px-5 py-3.5 border-b-2 border-zinc-900 bg-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 bg-[#E63946] text-white flex items-center justify-center">
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
            <h3
              id="delete-modal-title"
              className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-900"
            >
              Confirm Deletion
            </h3>
          </div>
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="p-1 border border-transparent hover:border-zinc-900 text-zinc-500 hover:text-zinc-900 transition-colors disabled:opacity-50"
            aria-label="Close confirmation dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3">
          <p className="text-xs font-medium text-zinc-700 leading-relaxed">
            Are you sure you want to permanently remove this task from{" "}
            <span className="font-bold text-zinc-900 uppercase">
              {task.status}
            </span>
            ?
          </p>

          {/* Task preview box */}
          <div className="p-3 bg-[#F7F5EE] border-[1.5px] border-zinc-900">
            <div className="text-xs font-bold text-zinc-900 line-clamp-2">
              {task.title}
            </div>
            {task.assignee && (
              <div className="text-[11px] font-medium text-zinc-500 mt-1">
                Assignee: {task.assignee}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t-2 border-zinc-900 bg-white flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="px-4 py-2 bg-white hover:bg-zinc-100 border-2 border-zinc-900 text-zinc-900 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E63946] hover:bg-rose-600 text-white border-2 border-zinc-900 shadow-[2px_2px_0px_0px_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isDeleting ? "Deleting..." : "Yes, Delete"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
