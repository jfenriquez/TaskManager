"use client";

import React, { useMemo, useState } from "react";
import { FaBell, FaPlus, FaSearch } from "react-icons/fa";
import type { Task, FilterType } from "@/src/types/task.types";
import type { LabCategory } from "../mockTasks";

type Props = {
  tasks: Task[];
  categories: LabCategory[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (title: string) => void;
};

type SortType = "priority" | "pending" | "timer";
const priorityWeight = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const;

export default function ViewFocus({ tasks, categories, onToggle, onDelete, onAdd }: Props) {
  const [filter, setFilter] = useState<FilterType>("active");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortType>("priority");
  const [categoryId, setCategoryId] = useState("all");
  const [quickTitle, setQuickTitle] = useState("");
  const [showTime, setShowTime] = useState(false);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    return { total, completed, active: total - completed };
  }, [tasks]);

  const filtered = useMemo(() => {
    let list = [...tasks];
    if (filter === "active") list = list.filter((t) => !t.completed);
    if (filter === "completed") list = list.filter((t) => t.completed);
    if (categoryId !== "all") list = list.filter((t) => t.categoryId === categoryId);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((t) => t.title.toLowerCase().includes(q) || (t.description ?? "").toLowerCase().includes(q));
    }
    list.sort((a, b) => {
      if (sort === "pending") return Number(a.completed) - Number(b.completed);
      if (sort === "timer") return (b.timerMinutes ?? 0) - (a.timerMinutes ?? 0);
      return (priorityWeight[a.priority ?? "MEDIUM"] - priorityWeight[b.priority ?? "MEDIUM"]);
    });
    return list;
  }, [tasks, filter, categoryId, query, sort]);

  const progress = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;
  const totalMinutes = tasks.filter((t) => !t.completed).reduce((s, t) => s + (t.timerMinutes ?? 0), 0);
  const finish = new Date(Date.now() + totalMinutes * 60000);
  const finishLabel = finish.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });

  const submitQuickAdd = () => {
    const v = quickTitle.trim();
    if (!v) return;
    onAdd(v);
    setQuickTitle("");
  };

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-4">
      <div className="space-y-4">
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4 sm:p-5 gap-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <p className="text-xs text-base-content/60 uppercase tracking-wide">martes, 15 de diciembre de 2026</p>
                <h2 className="text-2xl font-bold text-base-content">Mis tareas</h2>
                <p className="text-sm text-base-content/70 mt-1">{stats.completed}/{stats.total} completadas · {stats.active} pendientes</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="badge badge-outline gap-1">🔥 Racha 4 días</div>
                <div className="text-xs text-base-content/50 hidden sm:block">Alt+N nueva · Alt+L leer</div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-base-content/60 mb-1">
                <span>Progreso del día</span>
                <span>{progress}%</span>
              </div>
              <progress className="progress progress-primary w-full" value={progress} max={100} />
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <label className="input input-bordered input-sm flex items-center gap-2 flex-1">
                  <FaSearch className="text-base-content/50" size={12} />
                  <input className="grow" placeholder="Buscar tarea..." value={query} onChange={(e) => setQuery(e.target.value)} />
                </label>
                <select className="select select-bordered select-sm" value={sort} onChange={(e) => setSort(e.target.value as SortType)}>
                  <option value="priority">Orden: prioridad</option>
                  <option value="pending">Orden: pendientes primero</option>
                  <option value="timer">Orden: mayor tiempo</option>
                </select>
                <select className="select select-bordered select-sm" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="all">Todas las categorías</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
                <div className="join">
                  {(["all", "active", "completed"] as FilterType[]).map((f) => (
                    <button key={f} className={`btn btn-sm join-item ${filter === f ? "btn-primary" : "btn-ghost"}`} onClick={() => setFilter(f)}>
                      {f === "all" ? "Todas" : f === "active" ? "Activas" : "Completadas"}
                    </button>
                  ))}
                </div>
                <div className="text-xs text-base-content/60">{filtered.length} tareas</div>
              </div>

              <div className="flex gap-2">
                <input
                  className="input input-bordered input-sm flex-1"
                  placeholder="Agregar tarea rápida y Enter..."
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") submitQuickAdd(); }}
                />
                <button className="btn btn-primary btn-sm gap-2" onClick={submitQuickAdd}><FaPlus size={12} /> Agregar</button>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="card bg-base-100 border border-dashed border-base-300">
              <div className="card-body items-center text-center py-10">
                <p className="text-base-content/70">No hay tareas para este filtro.</p>
                <button className="btn btn-primary btn-sm mt-2" onClick={() => { setFilter("all"); setQuery(""); setCategoryId("all"); }}>Limpiar filtros</button>
              </div>
            </div>
          ) : (
            filtered.map((task) => {
              const cat = categories.find((c) => c.id === task.categoryId);
              const border = task.completed ? "border-success" : task.priority === "HIGH" ? "border-error" : task.priority === "MEDIUM" ? "border-warning" : "border-info";
              return (
                <div key={task.id} className={`card bg-base-100 border border-base-300 border-l-4 ${border} shadow-sm`}>
                  <div className="card-body p-3 sm:p-4">
                    <div className="flex items-start gap-3">
                      <input type="checkbox" className="checkbox checkbox-primary checkbox-sm mt-1" checked={task.completed} onChange={() => onToggle(task.id)} />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className={`font-medium break-words ${task.completed ? "line-through text-base-content/40" : "text-base-content"}`}>{task.title}</p>
                          {task.priority && (
                            <span className={`badge badge-sm ${task.priority === "HIGH" ? "badge-error" : task.priority === "MEDIUM" ? "badge-warning" : "badge-success"}`}>
                              {task.priority === "HIGH" ? "Alta" : task.priority === "MEDIUM" ? "Media" : "Baja"}
                            </span>
                          )}
                          {cat && <span className="badge badge-sm text-white" style={{ backgroundColor: cat.color }}>{cat.name}</span>}
                          {task.timerMinutes ? <span className="badge badge-ghost badge-sm">⏱ {task.timerMinutes} min</span> : null}
                        </div>
                        {task.description && <p className="text-sm text-base-content/60 mt-1">{task.description}</p>}
                      </div>
                      <button className="btn btn-ghost btn-xs text-error" onClick={() => onDelete(task.id)} aria-label="Eliminar">✕</button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <aside className="space-y-4">
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4 gap-3">
            <h3 className="font-semibold text-base-content">Tiempo</h3>
            <div className="flex items-center justify-between text-sm"><span className="text-base-content/70">Hora actual</span><span className="font-mono font-semibold">5:42 PM</span></div>
            <div className="flex items-center justify-between text-sm"><span className="text-base-content/70">Tiempo restante</span><span className="font-semibold">{totalMinutes} min</span></div>
            <div className="flex items-center justify-between text-sm"><span className="text-base-content/70">Terminarías a las</span><span className="font-semibold text-info">{finishLabel}</span></div>
            <div className="divider my-0"></div>
            <button className="btn btn-ghost btn-sm justify-start px-0" onClick={() => setShowTime((v) => !v)}>
              {showTime ? "Ocultar opciones" : "Mostrar opciones"}
            </button>
            {showTime && (
              <div className="space-y-2 text-sm text-base-content/70">
                <div className="p-3 rounded-lg bg-base-200">Zona horaria: America/Bogota (ajustable en Perfil)</div>
                <div className="p-3 rounded-lg bg-base-200">Reproductor: disponible en el panel principal</div>
              </div>
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4 gap-3">
            <h3 className="font-semibold text-base-content">Notificaciones</h3>
            <p className="text-sm text-base-content/70">Actívalas para recibir aviso al terminar un temporizador.</p>
            <button className="btn btn-outline btn-sm gap-2" onClick={() => alert("Demo: solicitar permiso")}>
              <FaBell size={12} /> Activar notificaciones
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
