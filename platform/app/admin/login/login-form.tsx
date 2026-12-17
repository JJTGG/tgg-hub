"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { adminAuthClient } from "@/src/lib/admin-auth-client";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function AdminLoginForm() {
  const router = useRouter();
  const [stage, setStage] = useState<"credentials" | "totp">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const result = await adminAuthClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        setError("Sign-in failed. Check your credentials and try again.");
        return;
      }

      const data: unknown = result.data;
      if (isRecord(data) && data.twoFactorRedirect === true) {
        setStage("totp");
        return;
      }

      await adminAuthClient.signOut();
      setError("This account has no verified authenticator. Administrator access is blocked.");
    } catch {
      setError("The sign-in service could not complete the request. Try again later.");
    } finally {
      setBusy(false);
    }
  }

  async function submitTotp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const normalizedCode = code.replace(/\s/g, "");
    if (!/^\d{6}$/.test(normalizedCode)) {
      setError("Enter the six-digit code from your authenticator.");
      return;
    }

    setBusy(true);
    try {
      const result = await adminAuthClient.twoFactor.verifyTotp({
        code: normalizedCode,
        trustDevice: false,
      });

      if (result.error) {
        setError("The authenticator code was rejected. Check the code and try again.");
        return;
      }

      const session = await fetch("/api/admin/session", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      if (!session.ok) {
        await adminAuthClient.signOut();
        setError(
          session.status === 503
            ? "Administrator access is not configured on this environment."
            : "This account is not authorised for the administrator console.",
        );
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("The verification service could not complete the request. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (stage === "totp") {
    return (
      <form onSubmit={submitTotp} className="space-y-5">
        <div>
          <label htmlFor="totp-code" className="mb-2 block text-sm font-semibold text-slate-800">
            Authenticator code
          </label>
          <input
            id="totp-code"
            name="totp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,8}"
            maxLength={8}
            autoFocus
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="000000"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center font-mono text-xl tracking-[0.45em] text-slate-950 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
          />
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Enter the current six-digit code from your authenticator app. This device will not be marked as trusted.
          </p>
        </div>
        {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Verifying…" : "Verify and continue"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setStage("credentials");
            setCode("");
            setError("");
          }}
          className="w-full rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={submitCredentials} className="space-y-5">
      <div>
        <label htmlFor="admin-email" className="mb-2 block text-sm font-semibold text-slate-800">
          Email address
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
        />
      </div>
      <div>
        <label htmlFor="admin-password" className="mb-2 block text-sm font-semibold text-slate-800">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-950 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
        />
      </div>
      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? "Checking credentials…" : "Continue"}
      </button>
    </form>
  );
}
