"use client";

import { postgrestFetch, type Holding } from "@/lib/postgrest";
import { useEffect, useMemo, useState } from "react";

export function InvestmentsPanel() {
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [symbol, setSymbol] = useState("");
  const [quantity, setQuantity] = useState("");
  const [costBasis, setCostBasis] = useState("");

  async function load() {
    const rows = await postgrestFetch<Holding[]>(
      "holdings?select=id,symbol,name,quantity,cost_basis_cents,as_of_date&order=as_of_date.desc",
    );
    setHoldings(rows);
  }

  useEffect(() => {
    let active = true;
    postgrestFetch<Holding[]>(
      "holdings?select=id,symbol,name,quantity,cost_basis_cents,as_of_date&order=as_of_date.desc",
    )
      .then((rows) => {
        if (!active) return;
        setHoldings(rows);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const totalCost = useMemo(
    () => holdings.reduce((sum, h) => sum + h.cost_basis_cents, 0) / 100,
    [holdings],
  );

  async function addHolding() {
    const cost = Math.round(Number(costBasis) * 100);
    if (!symbol.trim() || !quantity || !Number.isFinite(cost) || cost < 0) return;
    await postgrestFetch("holdings", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([
        {
          symbol: symbol.trim().toUpperCase(),
          quantity: String(quantity),
          cost_basis_cents: cost,
          as_of_date: new Date().toISOString().slice(0, 10),
        },
      ]),
    });
    setSymbol("");
    setQuantity("");
    setCostBasis("");
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card p-4">
        <h2 className="font-medium">Portfolio cost basis</h2>
        <p className="text-2xl font-semibold">${totalCost.toFixed(2)}</p>
      </div>
      <div className="rounded-lg border bg-card p-4 space-y-3">
        <h2 className="font-medium">Add position</h2>
        <div className="grid gap-2 sm:grid-cols-4">
          <input value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="Symbol" className="rounded-md border px-3 py-2 text-sm" />
          <input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="Quantity" className="rounded-md border px-3 py-2 text-sm" />
          <input value={costBasis} onChange={(e) => setCostBasis(e.target.value)} placeholder="Cost basis (USD)" className="rounded-md border px-3 py-2 text-sm" />
          <button onClick={addHolding} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">Save</button>
        </div>
      </div>
      <div className="rounded-lg border bg-card p-4">
        <h2 className="mb-3 font-medium">Positions</h2>
        <ul className="space-y-2 text-sm">
          {holdings.map((holding) => (
            <li key={holding.id} className="flex justify-between rounded-md border p-2">
              <span>{holding.symbol} ({holding.quantity})</span>
              <span>${(holding.cost_basis_cents / 100).toFixed(2)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
