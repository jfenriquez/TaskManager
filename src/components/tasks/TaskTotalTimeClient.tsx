"use client";

import { useEffect, useState } from "react";
import PlaylistPlayer from "../AudioPlayer";

import {
  FaClock,
  FaHourglassHalf,
  FaFlag,
  FaCalendarCheck,
} from "react-icons/fa";
import { useUserTimezone } from "@/src/hooks/useUserTimezone";
import TimezoneSelector from "../TimezoneSelector";
import { useAppDispatch, useAppSelector } from "@/src/store/hooks";
import { setTotalMinutes } from "@/src/store/taskTimeSlice";

export default function TaskTotalClient({ minutes: initialMinutes }: { minutes: number }) {
  const dispatch = useAppDispatch();
  const totalMinutes = useAppSelector((s) => s.taskTime.totalMinutes);

  // Inicializa Redux con el valor del servidor
  useEffect(() => {
    if (initialMinutes > 0) {
      dispatch(setTotalMinutes(initialMinutes));
    }
  }, [initialMinutes, dispatch]);

  const minutes = totalMinutes > 0 ? totalMinutes : initialMinutes;

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  function formatMinutes(m: number) {
    const h = Math.floor(m / 60);
    const min = m % 60;

    if (h === 0) return `${min} min`;
    if (min === 0) return `${h} h`;
    return `${h} h ${min} min`;
  }

  const { timezone } = useUserTimezone();
  function getEstimatedFinishTime() {
    const finish = new Date(now.getTime() + minutes * 60 * 1000);

    let hours = finish.getHours();
    const minutesFinish = finish.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";

    hours = hours % 12 || 12;

    const padded = (n: number) => n.toString().padStart(2, "0");

    return `${hours}:${padded(minutesFinish)} ${ampm}`;
  }

  const finishTime = getEstimatedFinishTime();

  return (
    <div className="space-y-4">
      {/* Stats Cards */}
      <div className="space-y-3">
        {/* Reloj en vivo */}
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4">
            <div className="flex items-center gap-3">
              <div className="bg-success/10 p-3 rounded-lg">
                <FaClock className="text-success text-xl" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-base-content/80 font-medium">
                  Hora actual
                </p>
                <p className="text-lg font-bold text-success">
                  {now.toLocaleTimeString("es-CO")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Hora de finalización */}
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4">
            <div className="flex items-center gap-3">
              <div className="bg-info/10 p-3 rounded-lg">
                <FaFlag className="text-info text-xl" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-base-content/80 font-medium">
                  Terminarías a las
                </p>
                <p className="text-lg font-bold text-info">{finishTime}</p>
                <p className="text-xs text-base-content/70 mt-0.5">
                  Si empiezas ahora
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tiempo total estimado */}
        <div className="card bg-base-100 border border-base-300 shadow-sm">
          <div className="card-body p-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-3 rounded-lg">
                <FaHourglassHalf className="text-primary text-xl" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-base-content/80 font-medium">
                  Tiempo total estimado
                </p>
                <p className="text-base font-bold text-primary">
                  {formatMinutes(minutes)}
                </p>
                <p className="text-xs text-base-content/70 mt-0.5">
                  {minutes} minutos
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Audio Player */}
      <div>
        <PlaylistPlayer />
      </div>

      {/* Zona horaria */}
      <div className="space-y-2">
        <TimezoneSelector />
        <p className="text-sm text-base-content/70">
          Mostrando tareas para:{" "}
          {new Date().toLocaleDateString("es-ES", {
            timeZone: timezone,
          })}
        </p>
      </div>

      {/* Mensaje motivacional */}
      <div className="alert alert-success shadow-sm">
        <FaCalendarCheck className="text-lg" />
        <div className="flex-1">
          <p className="text-sm font-semibold">¡Puedes hacerlo!</p>
          <p className="text-xs opacity-80">
            Mantén el enfoque y completa tus tareas
          </p>
        </div>
      </div>
    </div>
  );
}
