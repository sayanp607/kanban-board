import { useState, useEffect, useCallback } from "react";
import { FilterState } from "../types";

export function useUrlState() {
  // Initialize state from existing URL query params on page load/refresh
  const [filters, setFiltersState] = useState<FilterState>(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      search: params.get("search") || params.get("q") || "",
      priority: params.get("priority") || "all",
      assignee: params.get("assignee") || "all",
    };
  });

  // Keep URL in sync with filters state
  const syncUrl = useCallback((newFilters: FilterState) => {
    const params = new URLSearchParams();

    if (newFilters.search.trim()) {
      params.set("search", newFilters.search.trim());
    }
    if (newFilters.priority && newFilters.priority !== "all") {
      params.set("priority", newFilters.priority);
    }
    if (newFilters.assignee && newFilters.assignee !== "all") {
      params.set("assignee", newFilters.assignee);
    }

    const queryString = params.toString();
    const newRelativePathQuery = queryString
      ? `${window.location.pathname}?${queryString}`
      : window.location.pathname;

    window.history.replaceState(null, "", newRelativePathQuery);
  }, []);

  const setFilters = useCallback(
    (updater: FilterState | ((prev: FilterState) => FilterState)) => {
      setFiltersState((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        syncUrl(next);
        return next;
      });
    },
    [syncUrl]
  );

  const updateFilter = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    [setFilters]
  );

  const resetFilters = useCallback(() => {
    setFilters({
      search: "",
      priority: "all",
      assignee: "all",
    });
  }, [setFilters]);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      setFiltersState({
        search: params.get("search") || "",
        priority: params.get("priority") || "all",
        assignee: params.get("assignee") || "all",
      });
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  return {
    filters,
    setFilters,
    updateFilter,
    resetFilters,
  };
}
