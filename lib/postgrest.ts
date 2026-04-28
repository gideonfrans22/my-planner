export type Task = {
  id: string;
  title: string;
  notes: string | null;
  due_at: string | null;
  completed_at: string | null;
  priority: "low" | "medium" | "high";
};

export type Category = {
  id: string;
  name: string;
};

export type Transaction = {
  id: string;
  amount_cents: number;
  occurred_on: string;
  category_id: string | null;
  payee: string | null;
  memo: string | null;
};

export type Goal = {
  id: string;
  title: string;
  horizon: "weekly" | "monthly" | "quarterly" | "custom";
  target_date: string | null;
  status: "active" | "completed" | "paused";
};

export type GoalCheckIn = {
  id: string;
  goal_id: string;
  check_in_date: string;
  progress_percent: number;
  note: string | null;
};

export type Holding = {
  id: string;
  symbol: string;
  name: string | null;
  quantity: string;
  cost_basis_cents: number;
  as_of_date: string;
};

export async function postgrestFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/postgrest/${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `PostgREST request failed (${response.status})`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
