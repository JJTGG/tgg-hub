import type { Metadata } from "next";
import { AdminLoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Administrator sign in",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 py-12">
      <div className="w-full max-w-md">
        <a href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-white/80 transition hover:text-white">
          <span aria-hidden="true">←</span>
          TGG HUB
        </a>
        <div className="rounded-3xl border border-white/10 bg-white p-7 shadow-2xl shadow-black/30 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
            Restricted access
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
            Administrator sign in
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            This area is for provisioned TGG HUB administrators. A password and a verified authenticator code are required.
          </p>
          <div className="mt-8">
            <AdminLoginForm />
          </div>
        </div>
        <p className="mt-6 text-center text-xs leading-5 text-slate-400">
          Administrator accounts are provisioned separately. Public registration is disabled.
        </p>
      </div>
    </main>
  );
}
