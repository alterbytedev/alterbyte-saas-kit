"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, Badge, Board } from "@/components/ui";
import { moveItem } from "@/lib/reorder";

const columns = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "Doing", limit: 3 },
  { id: "check", title: "To check", limit: 2 },
  { id: "done", title: "Done" },
];

interface Task {
  id: string;
  title: string;
  status: string;
  area: string;
  who: string;
}

const initial: Task[] = [
  { id: "1", title: "Compare prices of three carriers", status: "todo", area: "Transport", who: "AO" },
  { id: "2", title: "Order safety vests, size L", status: "todo", area: "Warehouse", who: "IS" },
  { id: "3", title: "Write the plan for the summer peak", status: "todo", area: "Planning", who: "DR" },
  { id: "4", title: "Replace the scanner at gate 1", status: "doing", area: "Warehouse", who: "KM" },
  { id: "5", title: "Answer the audit questions", status: "doing", area: "Finance", who: "LH" },
  { id: "6", title: "Check the lease of Hamburg", status: "check", area: "Finance", who: "AO" },
  { id: "7", title: "Train two new colleagues", status: "done", area: "People", who: "IS" },
];

const access = {
  getId: (task: Task) => task.id,
  getList: (task: Task) => task.status,
  withList: (task: Task, status: string) => ({ ...task, status }),
};

/** In your feature, `onMove` also calls a server action that saves the status and the place. */
export function TaskBoard() {
  const [tasks, setTasks] = useState(initial);
  return (
    <Board
      label="Tasks by state"
      columns={columns}
      items={tasks}
      getId={access.getId}
      getColumn={access.getList}
      getName={(task) => task.title}
      onMove={(id, to) => setTasks((prev) => moveItem(prev, id, to, access))}
    >
      {(task) => (
        <>
          <p className="font-medium text-pretty">{task.title}</p>
          <p className="mt-2 flex items-center justify-between">
            <Badge variant="secondary">{task.area}</Badge>
            <Avatar size="sm"><AvatarFallback>{task.who}</AvatarFallback></Avatar>
          </p>
        </>
      )}
    </Board>
  );
}
