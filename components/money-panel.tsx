"use client";

import { postgrestFetch, type Category, type Transaction } from "@/lib/postgrest";
import { useEffect, useMemo, useState } from "react";

export function MoneyPanel() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categoryName, setCategoryName] = useState("");
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState(new Date().toISOString().slice(0, 10));
  const [categoryId, setCategoryId] = useState("");

  async function load() {
    const [cats, txs] = await Promise.all([
      postgrestFetch<Category[]>("categories?select=id,name&order=name.asc"),
      postgrestFetch<Transaction[]>(
        "transactions?select=id,amount_cents,occurred_on,category_id,payee,memo&order=occurred_on.desc",
      ),
    ]);
    setCategories(cats);
    setTransactions(txs);
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      postgrestFetch<Category[]>("categories?select=id,name&order=name.asc"),
      postgrestFetch<Transaction[]>(
        "transactions?select=id,amount_cents,occurred_on,category_id,payee,memo&order=occurred_on.desc",
      ),
    ])
      .then(([cats, txs]) => {
        if (!active) return;
        setCategories(cats);
        setTransactions(txs);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const monthlySpend = useMemo(() => {
    const month = new Date().toISOString().slice(0, 7);
    const cents = transactions
      .filter((item) => item.occurred_on.slice(0, 7) === month)
      .reduce((sum, item) => sum + item.amount_cents, 0);
    return cents / 100;
  }, [transactions]);

  async function addCategory() {
    if (!categoryName.trim()) return;
    await postgrestFetch("categories", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([{ name: categoryName.trim() }]),
    });
    setCategoryName("");
    await load();
  }

  async function addTransaction() {
    const cents = Math.round(Number(amount) * 100);
    if (!Number.isFinite(cents) || cents <= 0) return;
    await postgrestFetch("transactions", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([
        {
          amount_cents: cents,
          occurred_on: occurredOn,
          category_id: categoryId || null,
        },
      ]),
    });
    setAmount("");
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-4">
        <h2 className="font-medium">Monthly spend</h2>
        <p className="text-2xl font-semibold">${monthlySpend.toFixed(2)}</p>
      </div>

      <div className="rounded-lg border bg-card p-4 space-y-3">
        <h2 className="font-medium">Categories</h2>
        <div className="flex gap-2">
          <input value={categoryName} onChange={(e) => setCategoryName(e.target.value)} className="flex-1 rounded-md border px-3 py-2 text-sm" placeholder="Category name" />
          <button onClick={addCategory} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">Add</button>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4 space-y-3">
        <h2 className="font-medium">Add transaction</h2>
        <div className="grid gap-2 sm:grid-cols-4">
          <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" className="rounded-md border px-3 py-2 text-sm" />
          <input type="date" value={occurredOn} onChange={(e) => setOccurredOn(e.target.value)} className="rounded-md border px-3 py-2 text-sm" />
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="rounded-md border px-3 py-2 text-sm">
            <option value="">No category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          <button onClick={addTransaction} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">Save</button>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <h2 className="mb-3 font-medium">Recent transactions</h2>
        <ul className="space-y-2 text-sm">
          {transactions.map((item) => (
            <li key={item.id} className="flex justify-between rounded-md border p-2">
              <span>{item.occurred_on}</span>
              <span>${(item.amount_cents / 100).toFixed(2)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
