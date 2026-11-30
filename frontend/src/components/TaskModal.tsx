import React, { useState, useEffect } from "react";
import { Task, ColumnStatus, COLUMNS, Priority } from "../types";
import { X, Trash2, Clock, User, Flag, AlignLeft, Layers, ChevronDown } from "lucide-react";

interface TaskModalProps {
  isOpen: boolean;
  task: Task | null;
  defaultStatus?: ColumnStatus;
  assignees?: string[];
  onClose: () => void;
  onSave: (taskData: {
    title: string;
    description: string;
    priority: Priority;
    assignee: string;
    status: ColumnStatus;
  }) => Promise<boolean | void>;
  onDelete?: (id: string) => Promise<void>;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  task,
  defaultStatus = "Backlog",
  assignees = [],
  onClose,
  onSave,
  onDelete,
}) => {
  const isEditing = Boolean(task);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [assignee, setAssignee] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filterByQuery, setFilterByQuery] = useState(false);
  const [status, setStatus] = useState<ColumnStatus>(defaultStatus);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setPriority(task.priority);
      setAssignee(task.assignee);
      setStatus(task.status as ColumnStatus);
    } else {
      setTitle("");
      setDescription("");
      setPriority("medium");
      setAssignee("");
      setStatus(defaultStatus);
    }
    setError(null);
    setShowSuggestions(false);
    setFilterByQuery(false);
  }, [task, defaultStatus, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const shouldClose = await onSave({
        title: title.trim(),
        description: description.trim(),
        priority,
        assignee: assignee.trim() || "Unassigned",
        status,
      });
      if (shouldClose !== false) {
        onClose();
      }
    } catch (err: any) {
      setError(err.message || "Failed to save task.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!task || !onDelete) return;
    onDelete(task.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg min-w-0 bg-[#FAF8F2] border-2 border-zinc-900 shadow-[4px_4px_0px_0px_#18181b] sm:shadow-[6px_6px_0px_0px_#18181b] overflow-x-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Bar */}
        <div className="h-1.5 w-full bg-[#1D8FE1]" />

        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b-2 border-zinc-900 bg-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#E63946] inline-block" />
            <h3 className="font-display text-sm font-bold text-zinc-900 uppercase tracking-widest">
              {isEditing ? "Task Details" : "Create New Task"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 border border-transparent hover:border-zinc-900 text-zinc-500 hover:text-zinc-900 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto overflow-x-hidden flex-1 text-xs min-w-0">
          {error && (
            <div className="p-3 bg-rose-100 border-2 border-[#E63946] text-zinc-900 font-semibold text-xs">
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-zinc-900 font-bold uppercase tracking-wider text-[11px] mb-1.5">
              Title <span className="text-[#E63946]">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Implement OAuth authentication"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-white border-[1.5px] border-zinc-900 px-3 py-2 text-zinc-900 placeholder-zinc-400 font-medium focus:outline-none focus:ring-2 focus:ring-[#1D8FE1]/40"
            />
          </div>

          {/* Status & Priority Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-900 font-bold uppercase tracking-wider text-[11px] mb-1.5 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-zinc-600" />
                <span>Column</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ColumnStatus)}
                className="w-full bg-white border-[1.5px] border-zinc-900 px-3 py-2 text-zinc-900 font-semibold focus:outline-none focus:ring-2 focus:ring-[#1D8FE1]/40"
              >
                {COLUMNS.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-zinc-900 font-bold uppercase tracking-wider text-[11px] mb-1.5 flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5 text-zinc-600" />
                <span>Priority</span>
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full bg-white border-[1.5px] border-zinc-900 px-3 py-2 text-zinc-900 font-semibold focus:outline-none focus:ring-2 focus:ring-[#1D8FE1]/40"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          {/* Assignee with dynamic suggestions dropdown */}
          <div className="relative">
            <label className="block text-zinc-900 font-bold uppercase tracking-wider text-[11px] mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-zinc-600" />
              <span>Assignee</span>
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Select existing or type new name..."
                value={assignee}
                onFocus={() => {
                  setFilterByQuery(false);
                  setShowSuggestions(true);
                }}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 120)}
                onChange={(e) => {
                  setAssignee(e.target.value);
                  setFilterByQuery(true);
                  setShowSuggestions(true);
                }}
                className="w-full bg-white border-[1.5px] border-zinc-900 pl-3 pr-8 py-2 text-zinc-900 placeholder-zinc-400 font-medium focus:outline-none focus:ring-2 focus:ring-[#1D8FE1]/40"
              />
              {assignees.length > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setFilterByQuery(false);
                    setShowSuggestions((prev) => !prev);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 p-0.5"
                  title="Show existing assignees"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              )}
            </div>

            {showSuggestions && (() => {
              const query = assignee.trim().toLowerCase();
              const matches = filterByQuery && query
                ? assignees.filter((name) => name.toLowerCase().includes(query))
                : assignees;

              if (matches.length === 0) return null;
              return (
                <ul className="absolute z-20 left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white border-2 border-zinc-900 shadow-[4px_4px_0px_0px_#18181b]">
                  {matches.map((name) => {
                    const isSelected = name.toLowerCase() === query;
                    return (
                      <li key={name}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setAssignee(name);
                            setFilterByQuery(false);
                            setShowSuggestions(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-[#F4C430] flex items-center justify-between transition-colors ${
                            isSelected ? "bg-[#F4F1E8]" : ""
                          }`}
                        >
                          <span>{name}</span>
                          <span className="text-[10px] font-bold uppercase text-zinc-500">
                            {isSelected ? "Selected" : "Existing"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              );
            })()}
          </div>

          {/* Description */}
          <div>
            <label className="block text-zinc-900 font-bold uppercase tracking-wider text-[11px] mb-1.5 flex items-center gap-1.5">
              <AlignLeft className="w-3.5 h-3.5 text-zinc-600" />
              <span>Description</span>
            </label>
            <textarea
              rows={4}
              placeholder="Describe requirements, acceptance criteria, or context..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white border-[1.5px] border-zinc-900 px-3 py-2 text-zinc-900 placeholder-zinc-400 font-medium focus:outline-none focus:ring-2 focus:ring-[#1D8FE1]/40 resize-none"
            />
          </div>

          {/* Metadata if editing */}
          {task && (
            <div className="pt-2 border-t border-zinc-300 text-[11px] text-zinc-500 font-medium flex items-center gap-2">
              <Clock className="w-3.5 h-3.5" />
              <span>Last updated: {new Date(task.updatedAt).toLocaleString()}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="pt-4 border-t-2 border-zinc-900 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            {/* Cancel + Save row — always full width on mobile */}
            <div className="flex items-center gap-2 w-full sm:order-2 sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex-1 sm:flex-none px-4 py-2 bg-white hover:bg-zinc-100 border-2 border-zinc-900 text-zinc-900 text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 sm:flex-none px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white border-2 border-zinc-900 shadow-[2px_2px_0px_0px_#1D8FE1] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : isEditing ? "Save Changes" : "Create Task"}
              </button>
            </div>

            {/* Delete button — below on mobile, left on desktop */}
            {isEditing && onDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-[#E63946] hover:text-white border-2 border-zinc-900 text-[#E63946] text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 w-full sm:order-1 sm:w-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            ) : (
              <div className="hidden sm:block sm:order-1" />
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
