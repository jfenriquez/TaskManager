import type { Task } from "@/src/types/task.types";

export type LabCategory = { id: string; name: string; color: string };

export const labCategories: LabCategory[] = [
  { id: "c1", name: "Trabajo", color: "#3b82f6" },
  { id: "c2", name: "Estudio", color: "#8b5cf6" },
  { id: "c3", name: "Cuidado personal", color: "#10b981" },
  { id: "c4", name: "Hogar", color: "#f59e0b" },
];

export const mockTasks: Task[] = [
  {
    id: "t1",
    title: "Preparar reporte semanal",
    description: "Resumir avances y bloqueos del sprint.",
    priority: "HIGH",
    completed: false,
    timerMinutes: 45,
    timerStartedAt: null,
    timerEndsAt: null,
    timerRemainingSeconds: 45 * 60,
    timerRunning: false,
    categoryId: "c1",
  },
  {
    id: "t2",
    title: "Estudiar 30 min para certificación",
    description: "Repasar módulo de autenticación.",
    priority: "MEDIUM",
    completed: false,
    timerMinutes: 30,
    timerStartedAt: null,
    timerEndsAt: null,
    timerRemainingSeconds: 18 * 60,
    timerRunning: false,
    categoryId: "c2",
  },
  {
    id: "t3",
    title: "Ordenar escritorio",
    description: null,
    priority: "LOW",
    completed: true,
    timerMinutes: 10,
    timerStartedAt: null,
    timerEndsAt: null,
    timerRemainingSeconds: 0,
    timerRunning: false,
    categoryId: "c4",
  },
  {
    id: "t4",
    title: "Caminar 20 minutos",
    description: "Pausa activa después del almuerzo.",
    priority: "MEDIUM",
    completed: false,
    timerMinutes: 20,
    timerStartedAt: null,
    timerEndsAt: null,
    timerRemainingSeconds: 20 * 60,
    timerRunning: false,
    categoryId: "c3",
  },
  {
    id: "t5",
    title: "Responder correos pendientes",
    description: "Máximo 15 minutos, solo urgentes.",
    priority: "HIGH",
    completed: false,
    timerMinutes: 15,
    timerStartedAt: null,
    timerEndsAt: null,
    timerRemainingSeconds: 0,
    timerRunning: false,
    categoryId: "c1",
  },
];

export const mockGoal = {
  title: "Terminar el MVP del dashboard",
  completed: false,
};
