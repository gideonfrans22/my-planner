"use client";

import { postgrestFetch, type Task } from "@/lib/postgrest";
import { useEffect, useMemo, useState } from "react";

const taskSelect = "id,title,notes,due_at,completed_at,priority";

export function TasksPanel({ showToday }: { showToday?: boolean }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const rows = await postgrestFetch<Task[]>(
      `tasks?select=${taskSelect}&order=due_at.asc.nullslast,created_at.desc`,
    );
    setTasks(rows);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    postgrestFetch<Task[]>(
      `tasks?select=${taskSelect}&order=due_at.asc.nullslast,created_at.desc`,
    )
      .then((rows) => {
        if (!active) return;
        setTasks(rows);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const todayItems = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return tasks.filter((task) => task.due_at?.slice(0, 10) === today && !task.completed_at);
  }, [tasks]);

  async function addTask() {
    if (!title.trim()) return;
    await postgrestFetch("tasks", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([{ title: title.trim(), due_at: dueAt || null }]),
    });
    setTitle("");
    setDueAt("");
    await load();
  }

  async function toggleDone(task: Task) {
    await postgrestFetch(`tasks?id=eq.${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ completed_at: task.completed_at ? null : new Date().toISOString() }),
    });
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-4">
        <h2 className="mb-3 font-medium">{showToday ? "Add task for today" : "Add task"}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="rounded-md border px-3 py-2 text-sm"
          />
          <input
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            type="datetime-local"
            className="rounded-md border px-3 py-2 text-sm"
          />
          <button onClick={addTask} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">
            Save task
          </button>
        </div>
      </div>

      {showToday && (
        <div className="rounded-lg border bg-card p-4">
          <h2 className="mb-3 font-medium">Due today</h2>
          <p className="text-sm text-muted-foreground">{todayItems.length} tasks due today.</p>
        </div>
      )}

      <div className="rounded-lg border bg-card p-4">
        <h2 className="mb-3 font-medium">Task list</h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : (
          <ul className="space-y-2">
            {tasks.map((task) => (
              <li key={task.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div>
                  <p className={task.completed_at ? "line-through text-muted-foreground" : ""}>{task.title}</p>
                  {task.due_at && <p className="text-xs text-muted-foreground">Due: {new Date(task.due_at).toLocaleString()}</p>}
                </div>
                <button onClick={() => toggleDone(task)} className="rounded-md border px-2 py-1">
                  {task.completed_at ? "Undo" : "Complete"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
