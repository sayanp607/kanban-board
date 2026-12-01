import React, { useState, useRef, useEffect } from "react";
import { Plus, Zap, ZapOff, Users, Download, FileJson, FileSpreadsheet } from "lucide-react";
import { CLIENT_ID } from "../api";

interface HeaderProps {
  isConnected: boolean;
  onlineCount: number;
  simulatedFailure: boolean;
  totalTasks: number;
  completedTasks: number;
  onToggleSimulatedFailure: () => void;
  onNewTaskClick: () => void;
  onExport: (format: "json" | "csv") => void;
}

export const Header: React.FC<HeaderProps> = ({
  isConnected,
  onlineCount,
  simulatedFailure,
  totalTasks,
  completedTasks,
  onToggleSimulatedFailure,
  onNewTaskClick,
  onExport,
}) => {
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const progressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <header className="border-b-2 border-zinc-900 bg-[#FAF8F2] sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Left: Bauhaus Geometric Logo + Title + Live Status */}
        <div className="flex items-center gap-4">
          {/* Red circle, Blue square, Yellow triangle */}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="w-4 h-4 rounded-full bg-[#E63946] inline-block" />
            <span className="w-4 h-4 bg-[#1D8FE1] inline-block" />
            <span
              className="w-0 h-0 inline-block"
              style={{
                borderLeft: "8px solid transparent",
                borderRight: "8px solid transparent",
                borderBottom: "15px solid #F4C430",
              }}
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display text-2xl font-bold text-zinc-900 tracking-[0.18em] uppercase">
              Kanban
            </h1>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider border border-zinc-900 ${
                isConnected
                  ? "bg-emerald-100 text-zinc-900"
                  : "bg-amber-100 text-zinc-900"
              }`}
              title={`Real-time SSE stream (${CLIENT_ID})`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected ? "bg-emerald-600 animate-pulse" : "bg-amber-500"
                }`}
              />
              {isConnected ? "Live" : "Syncing"}
            </span>

            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider border border-zinc-900 bg-[#D4E6FA] text-zinc-900"
              title="Active connected sessions watching this board"
            >
              <Users className="w-3 h-3" />
              <span>{onlineCount} online</span>
            </span>
          </div>
        </div>

        {/* Right: Stats (matching screenshot) + Controls */}
        <div className="flex items-center justify-between lg:justify-end gap-4 sm:gap-6 flex-wrap">
          {/* Progress Stats */}
          <div className="flex items-center justify-around sm:justify-start w-full sm:w-auto gap-6 sm:border-r sm:border-zinc-300 sm:pr-6">
            <div className="text-center">
              <div className="font-display text-xl font-bold text-zinc-900 leading-none">
                {totalTasks}
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mt-1">
                Total Tasks
              </div>
            </div>

            <div className="text-center">
              <div className="font-display text-xl font-bold text-zinc-900 leading-none">
                {completedTasks}
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mt-1">
                Completed
              </div>
            </div>

            <div className="text-center">
              <div className="font-display text-xl font-bold text-zinc-900 leading-none">
                {progressPercent}%
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mt-1">
                Progress
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Export Dropdown */}
            <div className="relative" ref={exportRef}>
              <button
                type="button"
                onClick={() => setExportOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wide border-2 border-zinc-900 bg-white hover:bg-[#F4C430] text-zinc-900 shadow-[2px_2px_0px_0px_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                title="Export board tasks as JSON or CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>

              {exportOpen && (
                <div className="absolute right-0 mt-1.5 w-40 bg-white border-2 border-zinc-900 shadow-[4px_4px_0px_0px_#18181b] z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      onExport("json");
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-zinc-900 hover:bg-[#D4E6FA] flex items-center gap-2 border-b border-zinc-200 transition-colors"
                  >
                    <FileJson className="w-3.5 h-3.5 text-[#1D8FE1]" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExportOpen(false);
                      onExport("csv");
                    }}
                    className="w-full px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-zinc-900 hover:bg-[#F4C430] flex items-center gap-2 transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#E63946]" />
                    <span>Export CSV</span>
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={onToggleSimulatedFailure}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wide border-2 border-zinc-900 transition-all ${
                simulatedFailure
                  ? "bg-[#E63946] text-white shadow-[2px_2px_0px_0px_#18181b]"
                  : "bg-white hover:bg-zinc-100 text-zinc-900 shadow-[2px_2px_0px_0px_#18181b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
              }`}
              title="Toggle simulated HTTP 500 failure to test optimistic rollback"
            >
              {simulatedFailure ? (
                <ZapOff className="w-3.5 h-3.5" />
              ) : (
                <Zap className="w-3.5 h-3.5 text-[#E63946]" />
              )}
              <span>500 Test: {simulatedFailure ? "ON" : "OFF"}</span>
            </button>

            <button
              onClick={onNewTaskClick}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold uppercase tracking-wider border-2 border-zinc-900 shadow-[2px_2px_0px_0px_#1D8FE1] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Task</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
