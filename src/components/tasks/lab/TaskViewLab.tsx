"use client";

import React, { useMemo, useState } from "react";
import type { Task } from "@/src/types/task.types";
import { labCategories, mockTasks } from "./mockTasks";
import ViewCurrent from "./views/ViewCurrent";
import ViewFocus from "./views/ViewFocus";
import ViewCompact from "./views/ViewCompact";
import ViewSplit from "./views/ViewSplit";

type StyleKey = "current" | "focus" | "compact" | "split";

const styleOptions: { value: StyleKey; label: string; description: string }[] = [
  { value: "current", label: "Actual (baseline)", description: "Replica la estructura actual para comparar." },
  { value: "focus", label: "Focus (recomendada)", description: "Lista como foco, header limpio, búsqueda/orden y panel de tiempo simplificado." },
  { value: "compact", label: "Compacta", description: "Máxima densidad para revisar muchas tareas rápido." },
  { value: "split", label: "Split", description: "Lista + panel de detalle lateral." },
];

export default function TaskViewLab() {
  const [style, setStyle] = useState<StyleKey>("focus");
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const categories = labCategories;

  const selected = useMemo(() => styleOptions.find((o) => o.value === style)!, [style]);

  const onToggle = (id: string) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  const onDelete = (id: string) => setTasks((prev) => prev.filter((t) => t.id !== id));
  const onAdd = (title: string) =>
    setTasks((prev) => [
      { id: `t-${Date.now()}`, title, description: "", priority: "MEDIUM", completed: false, timerMinutes: 25, timerStartedAt: null, timerEndsAt: null, timerRemainingSeconds: 25 * 60, timerRunning: false, categoryId: "c1" },
      ...prev,
    ]);
  const reset = () => setTasks(mockTasks);

  return (
    <div className="min-h-screen bg-base-200">
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 py-6 max-w-7xl space-y-4">
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4 sm:p-5 gap-4">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-base-content/50">Playground</p>
                <h1 className="text-2xl font-bold text-base-content">UI Lab · Vista de tareas</h1>
                <p className="text-sm text-base-content/70 mt-1">Prueba estilos sin afectar la vista real. Datos locales (mock).</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
                <label className="form-control w-full sm:w-80">
                  <div className="label py-1"><span className="label-text font-medium">Estilo de vista</span></div>
                  <select className="select select-bordered select-sm" value={style} onChange={(e) => setStyle(e.target.value as StyleKey)}>
                    {styleOptions.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </label>
                <button className="btn btn-ghost btn-sm" onClick={reset}>Reset mocks</button>
              </div>
            </div>
            <div className="alert bg-base-200 border-base-300 py-2 text-sm">
              <span><span className="font-medium">{selected.label}:</span> {selected.description}</span>
            </div>
          </div>
        </div>

        {style === "current" && <ViewCurrent tasks={tasks} categories={categories} onToggle={onToggle} onDelete={onDelete} />}
        {style === "focus" && <ViewFocus tasks={tasks} categories={categories} onToggle={onToggle} onDelete={onDelete} onAdd={onAdd} />}
        {style === "compact" && <ViewCompact tasks={tasks} categories={categories} onToggle={onToggle} onDelete={onDelete} onAdd={onAdd} />}
        {style === "split" && <ViewSplit tasks={tasks} categories={categories} onToggle={onToggle} onDelete={onDelete} />}
      </div>
    </div>
  );
}
