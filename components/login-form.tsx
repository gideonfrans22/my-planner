"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export function LoginForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-6">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          signIn("credentials", { name, email, callbackUrl: "/today" });
        }}
        className="w-full space-y-4 rounded-xl border bg-card p-6"
      >
        <h1 className="text-xl font-semibold">My Planner</h1>
        <p className="text-sm text-muted-foreground">Sign in to your personal workspace.</p>
        <div className="space-y-2">
          <label className="text-sm">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm">Email</label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>
        <button className="w-full rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">
          Continue
        </button>
      </form>
    </main>
  );
}
