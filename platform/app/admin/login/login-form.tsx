"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { adminAuthClient } from "@/src/lib/admin-auth-client";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function AdminLoginForm() {
  const router = useRouter();
  const [stage, setStage] = useState<"credentials" | "totp" | "enroll">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [totpSecret, setTotpSecret] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [backupCodesSaved, setBackupCodesSaved] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function completeAdministratorSession() {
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
      return false;
    }

    setBackupCodes([]);
    setTotpSecret("");
    router.replace("/admin");
    router.refresh();
    return true;
  }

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
        setPassword("");
        return;
      }

      const enrollmentResponse = await fetch("/api/admin/mfa/enrollment", {
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!enrollmentResponse.ok) {
        await adminAuthClient.signOut();
        setError("This account is not authorised for the administrator console.");
        return;
      }

      const enrollment = await adminAuthClient.twoFactor.enable({
        password,
        method: "totp",
      });
      if (enrollment.error || !isRecord(enrollment.data) ||
          typeof enrollment.data.totpURI !== "string" ||
          !Array.isArray(enrollment.data.backupCodes) ||
          !enrollment.data.backupCodes.every((entry) => typeof entry === "string")) {
        await adminAuthClient.signOut();
        setError("Authenticator enrollment could not be started. Contact the platform Owner.");
        return;
      }

      let secret = enrollment.data.totpURI;
      try {
        secret = new URL(enrollment.data.totpURI).searchParams.get("secret") ?? secret;
      } catch {
        // Keep the URI as a manual fallback when it cannot be parsed.
      }

      setTotpSecret(secret);
      setBackupCodes(enrollment.data.backupCodes as string[]);
      setBackupCodesSaved(false);
      setPassword("");
      setStage("enroll");
    } catch {
      await adminAuthClient.signOut();
      setError("The sign-in service could not complete the request. Try again later.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const normalizedCode = code.replace(/\s/g, "");
    if (!/^\d{6}$/.test(normalizedCode)) {
      setError("Enter the six-digit code from your authenticator.");
      return;
    }

    if (stage === "enroll" && !backupCodesSaved) {
      setError("Save your backup codes before completing authenticator setup.");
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

      await completeAdministratorSession();
    } catch {
      setError("The verification service could not complete the request. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (stage === "totp" || stage === "enroll") {
    return (
      <form onSubmit={verifyCode} className="space-y-5">
        {stage === "enroll" ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
              <h2 className="text-sm font-semibold text-blue-950">Set up your authenticator</h2>
              <p className="mt-2 text-xs leading-5 text-blue-900">
                Add this key to your authenticator app as a time-based one-time password (TOTP), then enter the current six-digit code below.
              </p>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Authenticator setup key</p>
              <code className="block break-all rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold tracking-wider text-slate-900">{totpSecret}</code>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                This key is secret. Do not send it to anyone. It is shown only during this setup step.
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-semibold text-amber-950">Recovery backup codes</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {backupCodes.map((backupCode) => (
                  <code key={backupCode} className="rounded-lg bg-white px-2 py-2 text-center text-xs font-semibold text-slate-800">{backupCode}</code>
                ))}
              </div>
              <label className="mt-4 flex items-start gap-2 text-xs leading-5 text-amber-950">
                <input type="checkbox" checked={backupCodesSaved} onChange={(event) => setBackupCodesSaved(event.target.checked)} className="mt-0.5 size-4 rounded border-amber-400 text-blue-700" />
                I have stored these backup codes somewhere safe.
              </label>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Verify your authenticator</h2>
            <p className="mt-2 text-xs leading-5 text-slate-500">Enter the current six-digit code. This browser will not be marked as a trusted device.</p>
          </div>
        )}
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
        </div>
        {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        <button
          type="submit"
          disabled={busy || (stage === "enroll" && !backupCodesSaved)}
          className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? "Verifying…" : stage === "enroll" ? "Finish authenticator setup" : "Verify and continue"}
        </button>
        {stage === "totp" ? (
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
        ) : null}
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
