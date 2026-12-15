// src/components/tasks/TasksTable.tsx
"use client";

import { Tasks } from "@prisma/client";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useState, useTransition, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { format, parse, isValid } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowUp, ArrowDown, Download, Upload, Trash2 } from "lucide-react";
import * as XLSX from "xlsx";
import { updateTask, deleteTaskXid, deleteAllTasks, getCategories } from "@/src/actions/taskActions";

import StreakBadge from "@/src/components/streak/StreakBadge";
interface TasksTableProps {
  tasks?: Tasks[];
  onImportTasks?: (tasks: Partial<Tasks>[]) => Promise<void>;
}

const normalizeText = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export default function TasksTable({
  tasks = [],
  onImportTasks,
}: TasksTableProps) {
  const router = useRouter();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<
    { id: string; name: string; color: string }[]
  >([]);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  const getPriorityBadge = (priority: string | null) => {
    const p = priority || "MEDIUM";
    switch (p.toUpperCase()) {
      case "HIGH":
        return "badge badge-error text-white";
      case "MEDIUM":
        return "badge badge-warning text-white";
      case "LOW":
        return "badge badge-success text-white";
      default:
        return "badge badge-ghost";
    }
  };

  const formatTime = (minutes: number | null) => {
    if (!minutes) return "—";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  // Función para mostrar toast
  const showToast = (message: string, type: "success" | "error") => {
    const toast = document.createElement("div");
    toast.className = "toast toast-top toast-end z-50";
    const alert = document.createElement("div");
    alert.className = `alert alert-${type === "success" ? "success" : "error"} shadow-lg`;
    const span = document.createElement("span");
    span.textContent = message;
    alert.appendChild(span);
    toast.appendChild(alert);
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
  };

  // Exportar a Excel
  const handleExportExcel = () => {
    const rows = table.getRowModel().rows;
    const exportData = rows.map((row) => {
      const cat = categories.find((c) => c.id === row.original.categoryId);
      return {
        Tarea: row.original.title,
        Descripción: row.original.description || "",
        Completada: row.original.completed ? "Sí" : "No",
        Prioridad: row.original.priority || "MEDIUM",
        Categoría: cat?.name ?? "",
        "Tiempo estimado": formatTime(row.original.timerMinutes),
        "Fecha de ejecución": row.original.ExecutionDate
          ? format(new Date(row.original.ExecutionDate), "dd/MM/yyyy")
          : "",
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    ws["!cols"] = [
      { wch: 30 },
      { wch: 40 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
      { wch: 15 },
      { wch: 18 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Tareas");
    const fileName = `mis-tareas-${format(new Date(), "yyyy-MM-dd")}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  // Parsear tiempo desde formato "Xh Ym" o "Xm"
  const parseTime = (timeStr: unknown): number | null => {
    if (timeStr === null || timeStr === undefined || timeStr === "") return null;
    if (typeof timeStr === "number" && Number.isFinite(timeStr)) {
      // Excel puede entregar minutos como número
      return Math.max(0, Math.round(timeStr));
    }
    const raw = String(timeStr).trim();
    if (!raw || raw === "—") return null;

    const hourMatch = raw.match(/(\d+)\s*h/i);
    const minMatch = raw.match(/(\d+)\s*m/i);
    if (hourMatch || minMatch) {
      const hours = hourMatch ? parseInt(hourMatch[1], 10) : 0;
      const minutes = minMatch ? parseInt(minMatch[1], 10) : 0;
      return hours * 60 + minutes;
    }

    // Soporta "HH:mm" o número en string
    const hm = raw.match(/^(\d{1,2}):(\d{1,2})$/);
    if (hm) return parseInt(hm[1], 10) * 60 + parseInt(hm[2], 10);
    const asNum = Number(raw.replace(",", "."));
    if (Number.isFinite(asNum)) return Math.max(0, Math.round(asNum));
    return null;
  };

  // Parsear fecha desde Excel (serial, Date o string en formatos comunes)
  const parseDate = (value: unknown): Date | null => {
    if (value === null || value === undefined || value === "") return null;

    if (value instanceof Date) {
      return isValid(value) ? value : null;
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      // Excel serial date -> JS Date (usa UTC internamente para evitar desfases)
      const parsed = XLSX.SSF.parse_date_code(value);
      if (!parsed) return null;
      const d = new Date(parsed.y, parsed.m - 1, parsed.d, parsed.H || 0, parsed.M || 0, parsed.S || 0);
      return isValid(d) ? d : null;
    }

    const raw = String(value).trim();
    if (!raw) return null;

    // ISO / datetime-local / yyyy-mm-dd...
    const native = new Date(raw);
    if (isValid(native) && /^\d{4}-\d{2}-\d{2}/.test(raw)) return native;

    const normalizedRaw = raw.replace(/\s+/g, " ").replace(/\./g, "/");
    const formats = [
      "dd/MM/yyyy",
      "d/M/yyyy",
      "dd/MM/yy",
      "d/M/yy",
      "dd-MM-yyyy",
      "d-M-yyyy",
      "dd-MM-yy",
      "d-M-yy",
      "yyyy/MM/dd",
      "dd/MM/yyyy HH:mm",
      "d/M/yyyy HH:mm",
      "dd-MM-yyyy HH:mm",
      "yyyy-MM-dd HH:mm",
      "dd/MM/yyyy H:mm",
      "d/M/yyyy H:mm",
      "dd/MM/yy HH:mm",
      "d/M/yy HH:mm",
      "dd/MM/yyyy HH:mm:ss",
      "d/M/yyyy HH:mm:ss",
    ].flatMap((fmt) => {
      if (!fmt.includes(":")) return [fmt];
      const h = fmt.includes("HH") ? "hh" : "h";
      return [fmt, fmt.replace(/H{1,2}/, h) + " a"];
    });

    for (const fmt of formats) {
      const d = parse(normalizedRaw, fmt, new Date());
      if (isValid(d)) return d;
    }

    // Último intento: Date nativo para otros formatos (ej. "Mar 1, 2026")
    if (isValid(native)) return native;

    const monthNames = [
      "enero", "febrero", "marzo", "abril", "mayo", "junio",
      "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
    ];
    const textMatch = normalizedRaw.match(/(\d{1,2})\s+(de\s+)?([a-záéíóú]+)\s+(de\s+)?(\d{4})/i);
    if (textMatch) {
      const month = monthNames.findIndex(
        (m) => m.startsWith(normalizeText(textMatch[3]).slice(0, 3))
      );
      if (month >= 0) {
        const d = new Date(parseInt(textMatch[5], 10), month, parseInt(textMatch[1], 10));
        if (isValid(d)) return d;
      }
    }

    return null;
  };

  // Importar desde Excel
  const handleImportExcel = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array", cellDates: true });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: null });

      const categoryByName = new Map(
        categories.map((c) => [normalizeText(c.name), c.id])
      );

      const pick = (row: Record<string, unknown>, keys: string[]) => {
        const normalizedKeys = new Map(Object.keys(row).map((k) => [normalizeText(k), k]));
        for (const key of keys) {
          const realKey = normalizedKeys.get(normalizeText(key));
          if (realKey && row[realKey] !== null && row[realKey] !== undefined && row[realKey] !== "") {
            return row[realKey];
          }
        }
        return null;
      };

      const importedTasks: Partial<Tasks>[] = jsonData.map((row: unknown) => {
        const rowData = row as Record<string, unknown>;
        const catName = pick(rowData, ["Categoría", "Categoria", "Category"]);
        const catKey = catName ? normalizeText(catName) : "";
        const catId = catKey ? categoryByName.get(catKey) ?? null : null;
        const completedValue = pick(rowData, ["Completada", "Completado", "Completed"]);
        const priorityValue = pick(rowData, ["Prioridad", "Priority"]);

        let priority: "HIGH" | "MEDIUM" | "LOW" = "MEDIUM";
        const p = normalizeText(priorityValue);
        if (p === "high" || p === "alta" || p === "alta prioridad") priority = "HIGH";
        else if (p === "low" || p === "baja") priority = "LOW";

        return {
          title: String(pick(rowData, ["Tarea", "Task", "Título", "Titulo"]) ?? ""),
          description: (pick(rowData, ["Descripción", "Descripcion", "Description"]) as string | null) || null,
          completed:
            ["sí", "si", "true", "1", "completada", "completado", "yes"].includes(normalizeText(completedValue)) ||
            completedValue === true,
          priority,
          timerMinutes: parseTime(pick(rowData, ["Tiempo estimado", "Tiempo", "Time", "Duración", "Duracion"])),
          ExecutionDate: parseDate(
            pick(rowData, [
              "Fecha de ejecución",
              "Fecha de ejecucion",
              "Fecha ejecución",
              "Fecha",
              "Date",
              "ExecutionDate",
            ])
          ),
          categoryId: catId,
        };
      });

      // Filtrar tareas sin título
      const validTasks = importedTasks.filter(
        (task) => task.title && task.title.trim() !== ""
      );

      if (validTasks.length === 0) {
        showToast("No se encontraron tareas válidas en el archivo", "error");
        return;
      }

      // Llamar a la función de importación si existe
      if (onImportTasks) {
        startTransition(async () => {
          try {
            await onImportTasks(validTasks);
            showToast(
              `${validTasks.length} tarea(s) importada(s) correctamente`,
              "success"
            );
          } catch (error) {
            showToast("Error al importar las tareas", "error");
          }
        });
      } else {
        showToast(
          "La funcionalidad de importación no está configurada",
          "error"
        );
      }
    } catch (error) {
      console.error("Error al procesar el archivo:", error);
      showToast("Error al leer el archivo Excel", "error");
    } finally {
      // Limpiar el input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleToggleComplete = async (taskId: string, completed: boolean) => {
    startTransition(async () => {
      try {
        await updateTask({
          task: { id: taskId, completed: !completed },
        });
        showToast(
          !completed
            ? "Tarea marcada como completada"
            : "Tarea marcada como pendiente",
          "success"
        );
      } catch (error) {
        showToast("Error al actualizar el estado de la tarea", "error");
      }
    });
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("¿Estás seguro de que deseas eliminar esta tarea?")) {
      return;
    }

    startTransition(async () => {
      try {
        await deleteTaskXid(taskId);
        showToast("Tarea eliminada correctamente", "success");
      } catch (error) {
        showToast("Error al eliminar la tarea", "error");
      }
    });
  };

  const handleDeleteAllTasks = () => {
    if (tasks.length === 0) return;
    if (!confirm("¿Eliminar todas las tareas? Esta acción no se puede deshacer.")) return;

    startTransition(async () => {
      try {
        await deleteAllTasks();
        showToast("Todas las tareas fueron eliminadas", "success");
        router.refresh();
      } catch (error) {
        showToast("Error al eliminar las tareas", "error");
      }
    });
  };

  const columns: ColumnDef<Tasks>[] = [
    {
      accessorKey: "completed",
      header: "",
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={row.original.completed}
          className="checkbox checkbox-sm checkbox-primary"
          disabled={isPending}
          onChange={() =>
            handleToggleComplete(row.original.id, row.original.completed)
          }
        />
      ),
      size: 50,
      enableSorting: true,
    },
    {
      accessorKey: "title",
      header: "Tarea",
      cell: ({ row }) => (
        <div className="font-medium">{row.original.title}</div>
      ),
      enableSorting: true,
    },
    {
      accessorKey: "priority",
      header: "Prioridad",
      cell: ({ row }) => (
        <div className="text-center">
          <div className={getPriorityBadge(row.original.priority)}>
            {row.original.priority || "MEDIUM"}
          </div>
        </div>
      ),
      sortingFn: (rowA, rowB) => {
        const order = { HIGH: 3, MEDIUM: 2, LOW: 1 };
        return (
          (order[rowA.original.priority || "MEDIUM"] ?? 2) -
          (order[rowB.original.priority || "MEDIUM"] ?? 2)
        );
      },
    },
    {
      accessorKey: "categoryId",
      header: "Categoría",
      cell: ({ row }) => {
        const cat = categories.find((c) => c.id === row.original.categoryId);
        return cat ? (
          <div
            className="badge badge-sm"
            style={{ backgroundColor: cat.color, color: "#fff" }}
          >
            {cat.name}
          </div>
        ) : (
          <span className="text-base-content/60">—</span>
        );
      },
      enableSorting: true,
      sortingFn: (rowA, rowB) => {
        const a = categories.find((c) => c.id === rowA.original.categoryId)
          ?.name ?? "";
        const b = categories.find((c) => c.id === rowB.original.categoryId)
          ?.name ?? "";
        return a.localeCompare(b);
      },
    },
    {
      accessorKey: "timerMinutes",
      header: "Tiempo",
      cell: ({ row }) => {
        const value = row.original.timerMinutes ?? "";
        return (
          <div className="text-center">
            <input
              type="number"
              min="0"
              placeholder="min"
              defaultValue={value || ""}
              disabled={isPending}
              className="input input-bordered input-xs w-20 text-center font-mono"
              onBlur={(e) => {
                const newMinutes = e.target.value
                  ? parseInt(e.target.value, 10)
                  : null;
                if (newMinutes !== row.original.timerMinutes) {
                  startTransition(async () => {
                    try {
                      await updateTask({
                        task: { id: row.original.id, timerMinutes: newMinutes },
                      });
                      showToast("Tiempo actualizado correctamente", "success");
                    } catch (error) {
                      showToast("Error al actualizar el tiempo", "error");
                    }
                  });
                }
              }}
              onKeyDown={(e) =>
                e.key === "Enter" && (e.target as HTMLInputElement).blur()
              }
            />
          </div>
        );
      },
      sortingFn: "basic",
    },
    {
      accessorKey: "ExecutionDate",
      header: "Ejecución",
      cell: ({ row }) => {
        const dateValue = row.original.ExecutionDate
          ? format(new Date(row.original.ExecutionDate), "yyyy-MM-dd'T'HH:mm")
          : "";
        return (
          <div className="text-center">
            <input
              type="datetime-local"
              defaultValue={dateValue}
              disabled={isPending}
              className="input input-bordered input-sm w-full max-w-xs"
              onBlur={(e) => {
                const newDateStr = e.target.value;
                const newDate = newDateStr ? new Date(newDateStr) : null;

                const currentDate = row.original.ExecutionDate
                  ? new Date(row.original.ExecutionDate)
                  : null;

                const datesDiffer =
                  (newDate && !currentDate) ||
                  (!newDate && currentDate) ||
                  (newDate &&
                    currentDate &&
                    newDate.toISOString() !== currentDate.toISOString());

                if (datesDiffer) {
                  startTransition(async () => {
                    try {
                      await updateTask({
                        task: { id: row.original.id, ExecutionDate: newDate },
                      });
                      showToast("Fecha actualizada correctamente", "success");
                    } catch (error) {
                      showToast("Error al actualizar la fecha", "error");
                    }
                  });
                }
              }}
            />
          </div>
        );
      },
      sortingFn: "datetime",
    },
    {
      accessorKey: "description",
      header: "Descripción",
      cell: ({ row }) => (
        <p className="text-sm text-base-content/90 line-clamp-2 max-w-xs">
          {row.original.description || "Sin descripción"}
        </p>
      ),
      enableSorting: false,
    },
    {
      id: "actions",
      header: "Acciones",
      cell: ({ row }) => (
        <button
          onClick={() => handleDeleteTask(row.original.id)}
          disabled={isPending}
          className="btn btn-ghost btn-sm text-error hover:bg-error hover:text-white"
          title="Eliminar tarea"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ),
      enableSorting: false,
    },
  ];

  const table = useReactTable({
    data: tasks,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <StreakBadge />
      </div>
      {/* Input oculto para seleccionar archivo */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Botones Exportar e Importar */}
      <div className="flex flex-wrap justify-end gap-2">
        <button
          onClick={handleDeleteAllTasks}
          disabled={tasks.length === 0 || isPending}
          className="btn btn-outline btn-error btn-md gap-2 shadow-lg"
          title="Eliminar todas las tareas"
        >
          <Trash2 className="w-5 h-5" />
          Eliminar todo
        </button>

        <button
          onClick={handleImportExcel}
          disabled={isPending}
          className="btn btn-secondary btn-md gap-2 shadow-lg"
        >
          <Upload className="w-5 h-5" />
          Importar Excel
        </button>

        <button
          onClick={handleExportExcel}
          disabled={tasks.length === 0 || isPending}
          className="btn btn-primary btn-md gap-2 shadow-lg"
        >
          <Download className="w-5 h-5" />
          Exportar a Excel
        </button>
      </div>

      {/* Tabla Desktop */}
      <div className="overflow-x-auto">
        <table className="table table-zebra w-full hidden md:table">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="bg-base-300">
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="text-left">
                    {header.isPlaceholder ? null : (
                      <div
                        className={
                          header.column.getCanSort()
                            ? "cursor-pointer select-none flex items-center gap-1"
                            : ""
                        }
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                        {header.column.getIsSorted() === "asc" && (
                          <ArrowUp className="w-4 h-4" />
                        )}
                        {header.column.getIsSorted() === "desc" && (
                          <ArrowDown className="w-4 h-4" />
                        )}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="text-center py-8 text-base-content/80"
                >
                  No hay tareas aún. ¡Crea una nueva!
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-base-200 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Vista Móvil */}
        <div className="grid gap-4 md:hidden">
          {tasks.length === 0 ? (
            <div className="card bg-base-100 shadow-xl p-6 text-center">
              <p className="text-base-content/80">
                No hay tareas aún. ¡Crea una nueva!
              </p>
            </div>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className="card bg-base-100 shadow-lg border border-base-300"
              >
                <div className="card-body p-5">
                  <div className="flex items-start justify-between mb-3">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      className="checkbox checkbox-primary mt-1"
                      disabled={isPending}
                      onChange={() =>
                        handleToggleComplete(task.id, task.completed)
                      }
                    />
                    <div className={getPriorityBadge(task.priority)}>
                      {task.priority || "MEDIUM"}
                    </div>
                  </div>

                  <h3 className="font-bold text-lg mb-2">{task.title}</h3>

                  {task.description && (
                    <p className="text-sm text-base-content/90 mb-4">
                      {task.description}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-base-content/70">Categoría:</span>
                      <span className="ml-2">
                        {(() => {
                          const cat = categories.find(
                            (c) => c.id === task.categoryId
                          );
                          return cat ? (
                            <span
                              className="badge badge-sm"
                              style={{
                                backgroundColor: cat.color,
                                color: "#fff",
                              }}
                            >
                              {cat.name}
                            </span>
                          ) : (
                            "—"
                          );
                        })()}
                      </span>
                    </div>
                    <div>
                      <span className="text-base-content/70">Tiempo:</span>
                      <span className="ml-2 font-mono font-medium">
                        {formatTime(task.timerMinutes)}
                      </span>
                    </div>
                    <div>
                      <span className="text-base-content/70">Ejecución:</span>
                      <span className="ml-2">
                        {task.ExecutionDate
                          ? format(
                              new Date(task.ExecutionDate),
                              "dd MMM yyyy",
                              { locale: es }
                            )
                          : "—"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      disabled={isPending}
                      className="btn btn-ghost btn-sm text-error hover:bg-error hover:text-white flex-1"
                    >
                      <Trash2 className="w-4 h-4" />
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
