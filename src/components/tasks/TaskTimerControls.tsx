"use client";

import React from "react";
import { motion } from "framer-motion";
import { FaPlay, FaPause, FaClock, FaHourglassHalf } from "react-icons/fa";
import { RiResetLeftLine } from "react-icons/ri";

type Timer = {
  remainingMs: number;
  running: boolean;
};

type Task = {
  id: string;
  timerMinutes?: number | null;
  timerStartedAt?: string | null;
  timerEndsAt?: string | null;
};

type Props = {
  task: Task;
  timer: Timer;
  formatRemaining: (ms: number) => string;
  handleStartTimer: (taskId: string) => void;
  handlePauseTimer: (taskId: string) => void;
  handleStopTimer: (taskId: string) => void;
};

export default function TaskTimerControls({
  task,
  timer,
  formatRemaining,
  handleStartTimer,
  handlePauseTimer,
  handleStopTimer,
}: Props) {
  const timeText =
    timer.remainingMs > 0 ? formatRemaining(timer.remainingMs) : "--:--";

  const isFinished = timer.remainingMs === 0;

  const hasActiveTimer = timer.running || timer.remainingMs > 0;

  const totalMs = (() => {
    if (task.timerMinutes && task.timerMinutes > 0) {
      return task.timerMinutes * 60 * 1000;
    }
    if (timer.running && task.timerStartedAt && task.timerEndsAt) {
      const start = new Date(task.timerStartedAt).getTime();
      const end = new Date(task.timerEndsAt).getTime();
      if (end > start) return end - start;
    }
    return null;
  })();

  const progress =
    totalMs && totalMs > 0
      ? Math.min(100, Math.max(0, (timer.remainingMs / totalMs) * 100))
      : null;

  const isCritical = progress !== null && progress <= 10;
  const isLow = progress !== null && progress <= 25 && !isCritical;

  const barColor = isCritical
    ? "bg-error"
    : isLow
      ? "bg-warning"
      : "bg-primary";

  return (
    <div
      className={`relative overflow-hidden rounded-lg border-2 p-2 sm:p-2.5 transition-all ${
        isFinished ? "border-base-300 bg-base-200/60" : "border-primary/25 bg-base-100"
      }`}
      title="Temporizador"
      role={hasActiveTimer ? "progressbar" : undefined}
      aria-label={hasActiveTimer ? "Tiempo restante del temporizador" : undefined}
      aria-valuemin={hasActiveTimer ? 0 : undefined}
      aria-valuemax={hasActiveTimer ? 100 : undefined}
      aria-valuenow={hasActiveTimer && progress !== null ? Math.round(progress) : undefined}
    >
      <div className="flex items-center gap-2">
        <FaClock
          className={`w-4 h-4 flex-shrink-0 ${
            isFinished ? "text-base-content/50" : "text-primary"
          }`}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] sm:text-xs text-base-content/70 truncate">
              Tiempo restante
            </span>
            {task.timerMinutes ? (
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs text-base-content/55 flex-shrink-0">
                <motion.span
                  className="inline-flex"
                  animate={timer.running ? { rotate: [0, 180, 180, 0] } : { rotate: 0 }}
                  transition={
                    timer.running
                      ? { duration: 4, times: [0, 0.45, 0.55, 1], repeat: Infinity, ease: "easeInOut" }
                      : undefined
                  }
                >
                  <FaHourglassHalf className="w-2.5 h-2.5" />
                </motion.span>
                {task.timerMinutes}m
              </span>
            ) : null}
          </div>
          <motion.span
            key={timeText}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className={`block font-mono text-sm font-semibold leading-tight ${
              isFinished ? "text-base-content/50" : "text-base-content"
            }`}
          >
            {timeText}
          </motion.span>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {!timer.running ? (
            <motion.button
              whileTap={{ scale: 0.94 }}
              whileHover={{ scale: 1.04 }}
              className="btn btn-xs btn-primary btn-square"
              onClick={() => handleStartTimer(task.id)}
              aria-label="Empezar temporizador"
              title="Empezar"
            >
              <FaPlay className="w-3 h-3" />
            </motion.button>
          ) : (
            <motion.button
              whileTap={{ scale: 0.94 }}
              whileHover={{ scale: 1.04 }}
              className="btn btn-xs btn-warning btn-square"
              onClick={() => handlePauseTimer(task.id)}
              aria-label="Pausar temporizador"
              title="Pausar"
            >
              <FaPause className="w-3 h-3" />
            </motion.button>
          )}

          <motion.button
            whileTap={{ scale: 0.94 }}
            whileHover={{ scale: 1.04 }}
            className="btn btn-xs btn-ghost btn-square text-base-content/70"
            onClick={() => handleStopTimer(task.id)}
            aria-label="Reiniciar temporizador"
            title="Reiniciar"
          >
            <RiResetLeftLine className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      </div>

      {hasActiveTimer && (
        <div className="absolute inset-x-0 bottom-0 h-1.5 overflow-hidden bg-base-300/60">
          <motion.div
            className={`relative h-full rounded-r-full ${barColor} ${isCritical ? "animate-pulse" : ""}`}
            initial={false}
            animate={{ width: progress !== null ? `${progress}%` : "100%" }}
            transition={{ ease: "linear", duration: 0.9 }}
          >
            {timer.running && (
              <motion.span
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                animate={{ x: ["-100%", "100%"] }}
                transition={{ repeat: Infinity, duration: 1.6, ease: "linear" }}
              />
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}
