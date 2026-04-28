"use client";

import { postgrestFetch, type Goal, type GoalCheckIn } from "@/lib/postgrest";
import { useEffect, useMemo, useState } from "react";

export function GoalsPanel() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [checkIns, setCheckIns] = useState<GoalCheckIn[]>([]);
  const [title, setTitle] = useState("");
  const [horizon, setHorizon] = useState<Goal["horizon"]>("weekly");

  async function load() {
    const [g, c] = await Promise.all([
      postgrestFetch<Goal[]>("goals?select=id,title,horizon,target_date,status&order=created_at.desc"),
      postgrestFetch<GoalCheckIn[]>(
        "goal_check_ins?select=id,goal_id,check_in_date,progress_percent,note&order=check_in_date.desc",
      ),
    ]);
    setGoals(g);
    setCheckIns(c);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      postgrestFetch<Goal[]>("goals?select=id,title,horizon,target_date,status&order=created_at.desc"),
      postgrestFetch<GoalCheckIn[]>(
        "goal_check_ins?select=id,goal_id,check_in_date,progress_percent,note&order=check_in_date.desc",
      ),
    ])
      .then(([g, c]) => {
        if (!active) return;
        setGoals(g);
        setCheckIns(c);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const monthlyCount = useMemo(
    () => goals.filter((g) => g.horizon === "monthly").length,
    [goals],
  );

  async function addGoal() {
    if (!title.trim()) return;
    await postgrestFetch("goals", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([{ title: title.trim(), horizon, status: "active" }]),
    });
    setTitle("");
    await load();
  }

  async function addCheckIn(goalId: string) {
    await postgrestFetch("goal_check_ins", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([
        {
          goal_id: goalId,
          check_in_date: new Date().toISOString().slice(0, 10),
          progress_percent: 50,
        },
      ]),
    });
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-4">
        <h2 className="font-medium">Monthly goals</h2>
        <p className="text-2xl font-semibold">{monthlyCount}</p>
      </div>
      <div className="rounded-lg border bg-card p-4 space-y-3">
        <h2 className="font-medium">Create goal</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Goal title" className="rounded-md border px-3 py-2 text-sm" />
          <select value={horizon} onChange={(e) => setHorizon(e.target.value as Goal["horizon"])} className="rounded-md border px-3 py-2 text-sm">
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="custom">Custom</option>
          </select>
          <button onClick={addGoal} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">Save</button>
        </div>
      </div>
      <div className="rounded-lg border bg-card p-4">
        <h2 className="mb-3 font-medium">Goals</h2>
        <ul className="space-y-2 text-sm">
          {goals.map((goal) => (
            <li key={goal.id} className="flex items-center justify-between rounded-md border p-2">
              <span>{goal.title} ({goal.horizon})</span>
              <button onClick={() => addCheckIn(goal.id)} className="rounded border px-2 py-1">Check in</button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted-foreground">Total check-ins: {checkIns.length}</p>
      </div>
    </div>
  );
}
