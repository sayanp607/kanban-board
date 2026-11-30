import React from "react";
import { DragDropContext, DropResult } from "@hello-pangea/dnd";
import { ColumnStatus, COLUMNS, Task } from "../types";
import { Column } from "./Column";

interface BoardProps {
  tasks: Task[];
  filteredTasks: Task[];
  onMoveTask: (taskId: string, targetStatus: ColumnStatus, newPosition: number) => void;
  onTaskClick: (task: Task) => void;
  onDeleteTask: (id: string, e: React.MouseEvent) => void;
  onAddTaskToColumn: (status: ColumnStatus) => void;
}

export const Board: React.FC<BoardProps> = ({
  tasks,
  filteredTasks,
  onMoveTask,
  onTaskClick,
  onDeleteTask,
  onAddTaskToColumn,
}) => {
  const handleDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const targetStatus = destination.droppableId as ColumnStatus;

    // To determine new position cleanly, inspect destination column's current items
    // (sorted ascending by position)
    const columnTasks = tasks
      .filter((t) => t.status === targetStatus)
      .sort((a, b) => a.position - b.position);

    // If moving within same column, remove the dragged item from consideration
    const filteredCol =
      source.droppableId === destination.droppableId
        ? columnTasks.filter((t) => t.id !== draggableId)
        : columnTasks;

    let newPosition: number;

    if (filteredCol.length === 0) {
      // Empty column
      newPosition = 1000;
    } else if (destination.index === 0) {
      // Placed at the top
      newPosition = filteredCol[0].position / 2;
    } else if (destination.index >= filteredCol.length) {
      // Placed at the bottom
      newPosition = filteredCol[filteredCol.length - 1].position + 1000;
    } else {
      // Placed between two existing tasks
      const prevPos = filteredCol[destination.index - 1].position;
      const nextPos = filteredCol[destination.index].position;
      newPosition = (prevPos + nextPos) / 2;
    }

    onMoveTask(draggableId, targetStatus, newPosition);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 items-start gap-5">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks
              .filter((t) => t.status === col)
              .sort((a, b) => a.position - b.position);

            return (
              <Column
                key={col}
                status={col}
                tasks={colTasks}
                onTaskClick={onTaskClick}
                onDeleteTask={onDeleteTask}
                onAddTaskToColumn={onAddTaskToColumn}
              />
            );
          })}
        </div>
      </div>
    </DragDropContext>
  );
};
