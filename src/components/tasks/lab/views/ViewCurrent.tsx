"use client";

import React, { useMemo, useState } from "react";
import type { Task, FilterType } from "@/src/types/task.types";
import { calculateStats, filterTasks } from "@/src/utils/taskUtils";
import TaskHeader from "@/src/components/tasks/TaskHeader";
import TaskStatsComponent from "@/src/components/tasks/TaskStats";
import TaskFilter from "@/src/components/tasks/TaskFilter";
import TaskList from "@/src/components/tasks/TaskList";
import type { LabCategory } from "../mockTasks";

type Props = {
  tasks: Task[];
  categories: LabCategory[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
};

export default function ViewCurrent({ tasks, categories, onToggle, onDelete }: Props) {
  const [filter, setFilter] = useState<FilterType>("active");
  const stats = useMemo(() => calculateStats(tasks), [tasks]);
  const filtered = useMemo(() => filterTasks(tasks, filter), [tasks, filter]);
  const counts = Object.fromEntries(tasks.map((t) => [t.id, { remainingMs: (t.timerRemainingSeconds ?? 0) * 1000, running: !!t.timerRunning }]));

  return (
    <div className="space-y-4">
      <div className="card bg-base-100 shadow-sm border border-base-300">
        <div className="card-body p-4">
          <TaskHeader userName="Usuario Demo" stats={stats} onRequestNotifications={() => alert("Simulado: permiso de notificaciones")} />
          <div className="mb-4">
            <div className="card bg-base-100 border border-base-300">
              <div className="card-body p-3 flex-row items-center justify-between gap-2">
                <button className="btn btn-ghost btn-sm btn-square">◀</button>
                <span className="text-sm font-medium capitalize">martes, 15 de diciembre de 2026</span>
                <button className="btn btn-ghost btn-sm btn-square">▶</button>
              </div>
            </div>
          </div>
          <div className="mb-4 rounded-2xl border border-primary/20 bg-base-100 p-4">
            <p className="text-xs text-base-content/60 mb-1">Objetivo de Diciembre</p>
            <p className="font-medium">Terminar el MVP del dashboard</p>
          </div>
          <TaskStatsComponent stats={stats} />
          <div className="card bg-base-100 shadow-lg mt-2">
            <div className="card-body p-4 sm:p-6">
              <TaskFilter
                filter={filter}
                onFilterChange={setFilter}
                onAddTask={() => alert("Demo: abre modal de nueva tarea")}
                onReadTasks={() => alert("Demo: lectura de tareas")}
                isReading={false}
              />
              <TaskList
                tasks={filtered}
                counts={counts}
                categories={categories}
                formatRemaining={(ms) => {
                  const s = Math.max(0, Math.ceil(ms / 1000));
                  const m = Math.floor(s / 60);
                  const sec = s % 60;
                  return `${m}:${String(sec).padStart(2, "0")}`;
                }}
                onToggleComplete={onToggle}
                onEdit={(t) => alert(`Demo: editar "${t.title}"`)}
                onDelete={onDelete}
                onStartTimer={() => {}}
                onPauseTimer={() => {}}
                onStopTimer={() => {}}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
