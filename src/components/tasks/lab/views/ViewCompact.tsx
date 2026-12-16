"use client";

import React, { useMemo, useState } from "react";
import type { Task, FilterType } from "@/src/types/task.types";
import type { LabCategory } from "../mockTasks";

type Props = { tasks: Task[]; categories: LabCategory[]; onToggle: (id: string) => void; onDelete: (id: string) => void; onAdd: (title: string) => void };

export default function ViewCompact({ tasks, categories, onToggle, onDelete, onAdd }: Props) {
  const [filter, setFilter] = useState<FilterType>("active");
  const [q, setQ] = useState("");
  const [title, setTitle] = useState("");
  const stats = useMemo(() => ({ total: tasks.length, done: tasks.filter(t => t.completed).length, active: tasks.filter(t => !t.completed).length }), [tasks]);
  const list = tasks.filter(t => (filter === "all" ? true : filter === "active" ? !t.completed : t.completed) && t.title.toLowerCase().includes(q.toLowerCase()));
  const pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <div className="card bg-base-100 border border-base-300 shadow-sm">
      <div className="card-body p-4 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-lg">Mis tareas <span className="text-base-content/50 font-normal text-sm">(compacta)</span></h2>
            <p className="text-xs text-base-content/60">{stats.done}/{stats.total} completadas · {stats.active} pendientes</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <progress className="progress progress-primary w-28" value={pct} max={100} />
            <span>{pct}%</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <input className="input input-bordered input-xs flex-1 min-w-[160px]" placeholder="Buscar..." value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="join">
            {(["all","active","completed"] as FilterType[]).map(f => (
              <button key={f} className={`btn btn-xs join-item ${filter===f?"btn-primary":"btn-ghost"}`} onClick={()=>setFilter(f)}>{f==="all"?"Todas":f==="active"?"Activas":"Hechas"}</button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <input className="input input-bordered input-sm flex-1" placeholder="Nueva tarea rápida..." value={title} onChange={(e)=>setTitle(e.target.value)} onKeyDown={(e)=>{if(e.key==="Enter"&&title.trim()){onAdd(title.trim());setTitle("");}}} />
          <button className="btn btn-primary btn-sm" onClick={()=>{if(title.trim()){onAdd(title.trim());setTitle("");}}}>+</button>
        </div>

        <div className="divide-y divide-base-200 border border-base-200 rounded-lg overflow-hidden">
          {list.length===0 ? <div className="p-6 text-center text-sm text-base-content/60">Sin tareas.</div> : list.map(task => {
            const cat = categories.find(c=>c.id===task.categoryId);
            return (
              <div key={task.id} className="flex items-center gap-3 px-3 py-2 bg-base-100 hover:bg-base-200/50">
                <input type="checkbox" className="checkbox checkbox-xs checkbox-primary" checked={task.completed} onChange={()=>onToggle(task.id)} />
                <span className={`flex-1 text-sm truncate ${task.completed?"line-through text-base-content/40":"text-base-content"}`}>{task.title}</span>
                {cat && <span className="w-2 h-2 rounded-full flex-shrink-0" style={{backgroundColor:cat.color}} title={cat.name} />}
                {task.priority==="HIGH" && <span className="text-error text-xs font-semibold">!</span>}
                {task.timerMinutes ? <span className="text-xs text-base-content/50">{task.timerMinutes}m</span> : null}
                <button className="btn btn-ghost btn-xs text-error px-1" onClick={()=>onDelete(task.id)}>✕</button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
