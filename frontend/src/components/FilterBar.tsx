import React from "react";
import { Search, Filter, User, X, RotateCcw } from "lucide-react";
import { FilterState } from "../types";

interface FilterBarProps {
  filters: FilterState;
  assignees: string[];
  totalTasks: number;
  filteredTasks: number;
  onUpdateFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  onResetFilters: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  assignees,
  totalTasks,
  filteredTasks,
  onUpdateFilter,
  onResetFilters,
}) => {
  const hasActiveFilters =
    filters.search.trim() !== "" ||
    filters.priority !== "all" ||
    filters.assignee !== "all";

  return (
    <div className="relative z-10 bg-[#F4F1E8] border-b border-zinc-300 px-4 sm:px-6 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search tasks by title..."
            value={filters.search}
            onChange={(e) => onUpdateFilter("search", e.target.value)}
            className="w-full bg-white border-[1.5px] border-zinc-900 pl-9 pr-8 py-1.5 text-xs font-medium text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#1D8FE1]/40 transition-colors"
          />
          {filters.search && (
            <button
              onClick={() => onUpdateFilter("search", "")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Dropdowns & Stats */}
        <div className="flex items-center gap-2.5 flex-wrap text-xs">
          {/* Priority Filter */}
          <div className="flex items-center gap-1.5 bg-white border-[1.5px] border-zinc-900 px-2.5 py-1 text-zinc-800">
            <Filter className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-zinc-500 font-semibold uppercase text-[10px] tracking-wider">
              Priority:
            </span>
            <select
              value={filters.priority}
              onChange={(e) => onUpdateFilter("priority", e.target.value)}
              className="bg-transparent text-zinc-900 font-bold focus:outline-none cursor-pointer pr-1"
            >
              <option value="all">All</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Assignee Filter */}
          <div className="flex items-center gap-1.5 bg-white border-[1.5px] border-zinc-900 px-2.5 py-1 text-zinc-800">
            <User className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-zinc-500 font-semibold uppercase text-[10px] tracking-wider">
              Assignee:
            </span>
            <select
              value={filters.assignee}
              onChange={(e) => onUpdateFilter("assignee", e.target.value)}
              className="bg-transparent text-zinc-900 font-bold focus:outline-none cursor-pointer pr-1 max-w-[140px] truncate"
            >
              <option value="all">All</option>
              {assignees.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {/* Reset button if filtered */}
          {hasActiveFilters && (
            <button
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-900 hover:bg-zinc-800 text-white font-bold uppercase text-[10px] tracking-wider transition-colors"
              title="Reset all search and filters"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}

          {/* Count Badge */}
          <span className="text-[11px] font-medium text-zinc-600 ml-auto md:ml-2">
            Showing <strong className="text-zinc-900 font-bold">{filteredTasks}</strong> of{" "}
            <strong className="text-zinc-900 font-bold">{totalTasks}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};
