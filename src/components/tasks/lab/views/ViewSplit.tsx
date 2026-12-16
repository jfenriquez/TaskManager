"use client";

import React, { useMemo, useState } from "react";
import type { Task } from "@/src/types/task.types";
import type { LabCategory } from "../mockTasks";

type Props = { tasks: Task[]; categories: LabCategory[]; onToggle: (id: string) => void; onDelete: (id: string) => void };

export default function ViewSplit({ tasks, categories, onToggle, onDelete }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(tasks[0]?.id ?? null);
  const selected = tasks.find((t) => t.id === selectedId) ?? tasks[0] ?? null;
  const stats = useMemo(() => ({ total: tasks.length, done: tasks.filter((t) => t.completed).length }), [tasks]);
  const pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-4">
      <div className="card bg-base-100 border border-base-300 shadow-sm">
        <div className="card-body p-4 gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-lg">Mis tareas <span className="text-base-content/50 font-normal text-sm">(split)</span></h2>
              <p className="text-xs text-base-content/60">{stats.done}/{stats.total} completadas</p>
            </div>
            <div className="flex items-center gap-2 text-xs w-40">
              <progress className="progress progress-primary flex-1" value={pct} max={100} />
              <span>{pct}%</span>
            </div>
          </div>
          <div className="space-y-2">
            {tasks.map((task) => {
              const cat = categories.find((c) => c.id === task.categoryId);
              const active = selected?.id === task.id;
              return (
                <button key={task.id} onClick={() => setSelectedId(task.id)} className={`w-full text-left card border ${active ? "border-primary bg-primary/5" : "border-base-300 bg-base-100"} hover:border-primary/50`}>
                  <div className="card-body p-3 flex-row items-center gap-3">
                    <input type="checkbox" className="checkbox checkbox-sm checkbox-primary" checked={task.completed} onChange={(e) => { e.stopPropagation(); onToggle(task.id); }} onClick={(e) => e.stopPropagation()} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate ${task.completed ? "line-through text-base-content/40" : "text-base-content"}`}>{task.title}</p>
                      <div className="flex gap-2 mt-1 items-center">
                        {task.priority && <span className={`badge badge-xs ${task.priority === "HIGH" ? "badge-error" : task.priority === "MEDIUM" ? "badge-warning" : "badge-success"}`}>{task.priority}</span>}
                        {cat && <span className="text-xs text-base-content/60">{cat.name}</span>}
                      </div>
                    </div>
                    {task.timerMinutes ? <span className="text-xs text-base-content/50">{task.timerMinutes}m</span> : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <aside className="card bg-base-100 border border-base-300 shadow-sm h-fit">
        <div className="card-body p-4 gap-3">
          {!selected ? <p className="text-sm text-base-content/60">Selecciona una tarea.</p> : (
            <>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-base-content">{selected.title}</h3>
                <button className="btn btn-ghost btn-xs text-error" onClick={() => onDelete(selected.id)}>Eliminar</button>
              </div>
              <p className="text-sm text-base-content/70">{selected.description || "Sin descripción."}</p>
              <div className="divider my-0" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-base-content/60">Estado</span><span className={selected.completed ? "text-success" : "text-warning"}>{selected.completed ? "Completada" : "Pendiente"}</span></div>
                <div className="flex justify-between"><span className="text-base-content/60">Prioridad</span><span>{selected.priority ?? "Sin prioridad"}</span></div>
                <div className="flex justify-between"><span className="text-base-content/60">Categoría</span><span>{categories.find((c) => c.id === selected.categoryId)?.name ?? "Sin categoría"}</span></div>
                <div className="flex justify-between"><span className="text-base-content/60">Timer</span><span>{selected.timerMinutes ? `${selected.timerMinutes} min` : "Sin timer"}</span></div>
              </div>
              <div className="divider my-0" />
              <button className={`btn btn-sm ${selected.completed ? "btn-outline" : "btn-primary"}`} onClick={() => onToggle(selected.id)}>
                {selected.completed ? "Marcar pendiente" : "Marcar completada"}
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
