"use client";

import { useState, type FormEvent } from "react";

export function AdminBootstrapForm() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/admin/bootstrap", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ email, displayName, password }),
      });

      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const reason = typeof result === "object" && result !== null &&
          "error" in result && typeof result.error === "string"
          ? result.error
          : "";
        setError(
          response.status === 503
            ? "Bootstrap is not configured on this Worker."
            : reason === "bootstrap_not_authorized"
              ? "The bootstrap token was rejected."
              : reason === "bootstrap_not_configured"
                ? "The bootstrap service is not fully configured."
                : "The bootstrap operation failed. It may already have been used, or the email may already exist.",
        );
        return;
      }

      setToken("");
      setPassword("");
      setComplete(true);
    } catch {
      setError("The bootstrap service could not be reached. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (complete) {
    return (
      <div className="space-y-5">
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">
          The first platform Owner has been provisioned. Remove the temporary ADMIN_BOOTSTRAP_TOKEN and bootstrap database binding before continuing.
        </p>
        <a href="/admin/login" className="inline-flex w-full justify-center rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800">
          Continue to administrator sign in
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label htmlFor="bootstrap-token" className="mb-2 block text-sm font-semibold text-slate-800">One-time bootstrap token</label>
        <input id="bootstrap-token" type="password" autoComplete="off" required minLength={32} value={token} onChange={(event) => setToken(event.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="owner-name" className="mb-2 block text-sm font-semibold text-slate-800">Display name</label>
        <input id="owner-name" type="text" autoComplete="name" required maxLength={120} value={displayName} onChange={(event) => setDisplayName(event.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="owner-email" className="mb-2 block text-sm font-semibold text-slate-800">Administrator email</label>
        <input id="owner-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="owner-password" className="mb-2 block text-sm font-semibold text-slate-800">Password</label>
        <input id="owner-password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
        <p className="mt-1.5 text-xs text-slate-500">Use at least 12 characters. You will enrol an authenticator immediately after.</p>
      </div>
      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm leading-5 text-red-700">{error}</p> : null}
      <button type="submit" disabled={busy} className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">
        {busy ? "Provisioning first Owner…" : "Provision first Owner"}
      </button>
    </form>
  );
}

const inputClass = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100";
