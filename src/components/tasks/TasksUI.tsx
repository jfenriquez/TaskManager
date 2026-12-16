"use client";

import { useAuth } from "@/src/hooks/useAuth";
import { Tasks } from "@prisma/client";
import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { FaPlus, FaVolumeUp, FaStop } from "react-icons/fa";
import { useTasks } from "@/src/hooks/useTasks";
import { useTimer } from "@/src/hooks/useTimer";
import { useNotifications } from "@/src/hooks/useNotifications";
import {
  calculateStats,
  filterTasks,
  promptForTimerMinutes,
} from "@/src/utils/taskUtils";
import TaskHeader from "@/src/components/tasks/TaskHeader";
import TaskList from "@/src/components/tasks/TaskList";
import TaskModal from "@/src/components/tasks/TaskModal";
import { Task, NewTaskForm, FilterType } from "@/src/types/task.types";

import { getCategories, getTasksByDate } from "@/src/actions/taskActions";
import { getMonthlyGoal } from "@/src/actions/goalActions";
import { useSpeech } from "@/src/hooks/useSpeech";
import { buildTtsSegments } from "@/src/utils/ttsSegments";
import MonthlyGoal from "@/src/components/goal/MonthlyGoal";
import { mapPrismaTaskToTask } from "@/src/utils/mapTask";
import { useAppDispatch } from "@/src/store/hooks";
import { setTotalMinutes } from "@/src/store/taskTimeSlice";

interface TasksProps {
  data?: Tasks[];
}

export default function TasksUI({ data = [] }: TasksProps) {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const userId = user?.id;
  const {
    speakSegments,
    stop,
    isSpeaking,
    progress: speechProgress,
    error: speechError,
    clearError: clearSpeechError,
  } = useSpeech();

  // Estados locales
  const [filter, setFilter] = useState<FilterType>("active");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const [categories, setCategories] = useState<
    { id: string; name: string; color: string }[]
  >([]);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  // Atajo de teclado: Alt + N (o Ctrl/Cmd + Alt + N) abre el formulario de nueva tarea
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey) return;
      if (event.code !== "KeyN") return;

      event.preventDefault();
      event.stopPropagation();
      setShowAddModal(true);
      setShowEditModal(false);
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, []);

  const [newTask, setNewTask] = useState<NewTaskForm>({
    title: "",
    description: "",
    timerMinutes: "",
    priority: "MEDIUM",
    categoryId: "",
  });
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const {
    tasks,
    replaceTasks,
    isPending,
    handleAddTask,
    deleteTask,
    toggleComplete,
    handleUpdateTask,
    deleteAll,
    handleStartTimer: startTimer,
    handlePauseTimer,
    handleStopTimer: stopTimer,
  } = useTasks(data);

  // Date navigation
  const [selectedDate, setSelectedDate] = useState("");
  const [todayDate, setTodayDate] = useState("");
  const [dateLoading, setDateLoading] = useState(false);

  useEffect(() => {
    const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: browserTz });
    setTodayDate(today);
    if (!selectedDate) setSelectedDate(today);
  }, []);

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("es", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const shiftDate = (dateStr: string, delta: number) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    dt.setUTCDate(dt.getUTCDate() + delta);
    return dt.toISOString().slice(0, 10);
  };

  const goNextDay = () => setSelectedDate((prev) => shiftDate(prev, 1));
  const goPrevDay = () => setSelectedDate((prev) => shiftDate(prev, -1));
  const goToday = () => { if (todayDate) setSelectedDate(todayDate); };

  const isToday = Boolean(
    selectedDate && todayDate && selectedDate === todayDate
  );

  const fetchTasksForDate = useCallback(async (dateStr: string) => {
    if (!dateStr) return;
    setDateLoading(true);
    try {
      const fetched = await getTasksByDate(dateStr);
      replaceTasks(fetched.map(mapPrismaTaskToTask));
    } catch (err) {
      console.error("Error fetching tasks for date:", err);
    } finally {
      setDateLoading(false);
    }
  }, [replaceTasks]);

  useEffect(() => {
    if (selectedDate) fetchTasksForDate(selectedDate);
  }, [selectedDate, fetchTasksForDate]);

  const {
    ensureNotificationPermission,
    showNotification,
    playSound,
    vibrate,
    requestPermission,
  } = useNotifications();

  const handleTimerEnd = useCallback((taskId: string) => {
    playSound("coin");
    vibrate([200, 100, 200]);

    const task = tasks.find((t) => t.id === taskId);
    ensureNotificationPermission().then((granted) => {
      if (granted) {
        showNotification(
          "Temporizador finalizado",
          task ? `${task.title} ha terminado` : "Un temporizador terminó"
        );
      }
    });

    stopTimer(taskId);
  }, [tasks, stopTimer, playSound, vibrate, ensureNotificationPermission, showNotification]);

  const { counts, formatRemaining, markStoppedByUser } = useTimer({
    tasks,
    onTimerEnd: handleTimerEnd,
  });

  // Dynamic document title when timer is running and page is hidden
  const baseTitleRef = useRef("");
  useEffect(() => {
    baseTitleRef.current = document.title;
  }, []);

  useEffect(() => {
    const baseTitle = baseTitleRef.current;

    const updateTitle = () => {
      const runningEntry = Object.entries(counts).find(([, s]) => s.running);
      if (runningEntry && document.visibilityState === "hidden") {
        document.title = `${formatRemaining(runningEntry[1].remainingMs)} - ${baseTitle}`;
      } else {
        document.title = baseTitle;
      }
    };

    updateTitle();
    document.addEventListener("visibilitychange", updateTitle);

    return () => {
      document.title = baseTitle;
      document.removeEventListener("visibilitychange", updateTitle);
    };
  }, [counts, formatRemaining]);

  // Manejadores
  const handleStartTimerWithPrompt = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    let minutes: number | undefined = undefined;
    if (!task.timerMinutes) {
      const result = promptForTimerMinutes();
      if (result === null) return;
      minutes = result;
    }

    playSound("start");
    ensureNotificationPermission().then((granted) => {
      if (granted) {
        showNotification(
          "Temporizador iniciado",
          `Tarea iniciada: ${task.title}`
        );
      }
    });
    vibrate(100);

    startTimer(taskId, minutes);
  };

  const handlePauseTimerWithSound = (taskId: string) => {
    playSound("reset");
    handlePauseTimer(taskId);
  };

  const handleStopTimerWithSound = (taskId: string) => {
    markStoppedByUser(taskId);
    stopTimer(taskId);
  };

  const onAddTask = () => {
    if (!newTask.title || newTask.title.trim() === "") {
      alert("El título es obligatorio");
      return;
    }
    handleAddTask(newTask, selectedDate);
    setNewTask({
      title: "",
      description: "",
      timerMinutes: "",
      priority: "MEDIUM",
      categoryId: "",
    });
    setShowAddModal(false);
  };

  const onSaveEdit = () => {
    if (editingTask) {
      handleUpdateTask(editingTask);
      setEditingTask(null);
      setShowEditModal(false);
    }
  };

  const handleNewTaskChange = (
    field: string,
    value: string | number | null
  ) => {
    setNewTask((prev) => ({ ...prev, [field]: value }));
  };

  const handleEditTaskChange = (
    field: string,
    value: string | number | null
  ) => {
    if (editingTask) {
      setEditingTask((prev) => (prev ? { ...prev, [field]: value } : null));
    }
  };

  const startEdit = (task: Task) => {
    setEditingTask({ ...task });
    setShowEditModal(true);
  };

  const handleRequestNotifications = async () => {
    const result = await requestPermission();
    alert("Estado actual: " + result);
  };

  // Lee en voz alta las tareas pendientes y el objetivo mensual
  const readTasksAndGoal = useCallback(async () => {
    if (isSpeaking) {
      stop();
      return;
    }

    let goalText = "No tienes un objetivo mensual definido.";
    try {
      const goal = await getMonthlyGoal();
      if (goal?.title) {
        goalText = `Tu objetivo de este mes es: ${goal.title}. ${
          goal.completed ? "Ya está cumplido." : "Todavía está pendiente."
        }`;
      }
    } catch {
      goalText = "No se pudo leer el objetivo mensual.";
    }

    const segments = await buildTtsSegments({
      userId,
      tasks,
      isToday,
      goalText,
    });

    const fallbackText = segments
      .map((segment) => segment.text)
      .join(" ");

    await speakSegments(segments, fallbackText);
  }, [tasks, isSpeaking, stop, speakSegments, isToday, userId]);

  // Atajo de teclado: Alt + L (o Ctrl/Cmd + Alt + L) lee tareas y objetivo
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey) return;
      if (event.code !== "KeyL") return;

      event.preventDefault();
      event.stopPropagation();
      void readTasksAndGoal();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [readTasksAndGoal]);

  // Sincroniza el total de minutos con Redux
  useEffect(() => {
    const total = tasks
      .filter((t) => !t.completed && t.timerMinutes)
      .reduce((sum, t) => sum + (t.timerMinutes ?? 0), 0);
    dispatch(setTotalMinutes(total));
  }, [tasks, dispatch]);

  // Cálculos
  const stats = useMemo(() => calculateStats(tasks), [tasks]);
  const filteredTasks = useMemo(
    () => filterTasks(tasks, filter),
    [tasks, filter]
  );

  return (
    <div className="min-h-screen bg-base-200 transition-colors duration-200">
      <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 md:py-8 max-w-7xl">
        {/* Header con mejor responsividad */}
        <div className="mb-4">
          <TaskHeader
            userName={user?.name ?? undefined}
            stats={stats}
            onRequestNotifications={handleRequestNotifications}
          />
        </div>

        {/* Monthly Goal — objetivo mensual */}
        <div className="mb-4">
          <MonthlyGoal />
        </div>

        {/* Card principal con mejor padding responsive */}
        <div className="card bg-base-100 shadow-lg sm:shadow-xl transition-colors duration-200">
          <div className="card-body p-4 sm:p-6">
            {/* Bloque compacto: fecha + stats + acciones */}
            <div className="rounded-xl border border-base-300 bg-base-200/40 p-3 sm:p-4 mb-4 space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
                <div className="flex items-center gap-2 min-w-0 lg:max-w-[460px] w-full">
                  <button
                    className="btn btn-ghost btn-sm btn-square"
                    onClick={goPrevDay}
                    aria-label="Día anterior"
                  >
                    ◀
                  </button>
                  <div className="flex items-center gap-2 flex-1 justify-center min-w-0">
                    {dateLoading ? (
                      <span className="loading loading-spinner loading-sm" />
                    ) : (
                      <span className="text-sm sm:text-base font-semibold capitalize truncate text-center text-base-content">
                        {formatDisplayDate(selectedDate)}
                      </span>
                    )}
                    {!isToday && todayDate && (
                      <button
                        className="btn btn-outline btn-xs whitespace-nowrap"
                        onClick={goToday}
                      >
                        Hoy
                      </button>
                    )}
                  </div>
                  <button
                    className="btn btn-ghost btn-sm btn-square"
                    onClick={goNextDay}
                    aria-label="Día siguiente"
                  >
                    ▶
                  </button>
                </div>

                <div className="join">
                  <button
                    className={`btn btn-sm join-item gap-2 ${filter === "all" ? "btn-info" : "btn-ghost"}`}
                    onClick={() => setFilter("all")}
                  >
                    Todas
                    <span className={`badge badge-sm ${filter === "all" ? "border-0 bg-info-content/20 text-info-content" : "badge-info badge-outline"}`}>{stats.total}</span>
                  </button>
                  <button
                    className={`btn btn-sm join-item gap-2 ${filter === "active" ? "btn-warning" : "btn-ghost"}`}
                    onClick={() => setFilter("active")}
                  >
                    Activas
                    <span className={`badge badge-sm ${filter === "active" ? "border-0 bg-warning-content/20 text-warning-content" : "badge-warning badge-outline"}`}>{stats.active}</span>
                  </button>
                  <button
                    className={`btn btn-sm join-item gap-2 ${filter === "completed" ? "btn-success" : "btn-ghost"}`}
                    onClick={() => setFilter("completed")}
                  >
                    Completadas
                    <span className={`badge badge-sm ${filter === "completed" ? "border-0 bg-success-content/20 text-success-content" : "badge-success badge-outline"}`}>{stats.completed}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    className={`btn btn-sm gap-2 ${isSpeaking ? "btn-error" : "btn-outline"}`}
                    onClick={readTasksAndGoal}
                    title="Leer tareas pendientes y objetivo en voz alta (Alt + L)"
                  >
                    {isSpeaking ? <FaStop size={14} /> : <FaVolumeUp size={14} />}
                    {isSpeaking ? "Detener" : "Leer"}
                  </button>
                  <button className="btn btn-primary btn-sm gap-2" onClick={() => setShowAddModal(true)}>
                    <FaPlus size={14} />
                    Nueva Tarea
                  </button>
                </div>
              </div>
            </div>

            {isSpeaking && speechProgress.total > 0 && (
              <p className="mb-4 text-xs text-base-content/60">
                {speechProgress.done === 0
                  ? `Preparando audio (${speechProgress.total} segmentos)…`
                  : `Leyendo ${speechProgress.done}/${speechProgress.total}…`}
              </p>
            )}

            {speechError && (
              <div className="alert alert-warning mb-4">
                <span className="text-sm">
                  No se pudo usar ElevenLabs: {speechError}. Se usó la voz del
                  navegador.
                </span>
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={clearSpeechError}
                >
                  Cerrar
                </button>
              </div>
            )}

            {/* Lista de tareas */}
            <TaskList
              tasks={filteredTasks}
              counts={counts}
              categories={categories}
              formatRemaining={formatRemaining}
              onToggleComplete={toggleComplete}
              onEdit={startEdit}
              onDelete={deleteTask}
              onStartTimer={handleStartTimerWithPrompt}
              onPauseTimer={handlePauseTimerWithSound}
              onStopTimer={handleStopTimerWithSound}
            />
          </div>
        </div>

        {/* Modales con mejor comportamiento responsive */}
        <TaskModal
          isOpen={showAddModal}
          mode="add"
          task={newTask}
          categories={categories}
          isPending={isPending}
          onClose={() => setShowAddModal(false)}
          onSave={onAddTask}
          onChange={handleNewTaskChange}
        />

        {editingTask && (
          <TaskModal
            isOpen={showEditModal}
            mode="edit"
            task={editingTask}
            categories={categories}
            onClose={() => setShowEditModal(false)}
            onSave={onSaveEdit}
            onChange={handleEditTaskChange}
          />
        )}
      </div>
    </div>
  );
}
