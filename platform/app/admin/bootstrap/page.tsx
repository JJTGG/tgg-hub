import type { Metadata } from "next";
import { AdminBootstrapForm } from "./bootstrap-form";

export const metadata: Metadata = {
  title: "Initial administrator setup",
  robots: { index: false, follow: false },
};

export default function AdminBootstrapPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 py-12">
      <div className="w-full max-w-lg">
        <a href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-white/80 transition hover:text-white">
          <span aria-hidden="true">←</span>
          TGG HUB
        </a>
        <div className="rounded-3xl border border-white/10 bg-white p-7 shadow-2xl shadow-black/30 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">One-time operation</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Initial Owner setup</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Create the first platform administrator. This operation is protected by a temporary Worker secret and can succeed only once. You will configure an authenticator after signing in.
          </p>
          <div className="mt-8">
            <AdminBootstrapForm />
          </div>
        </div>
        <p className="mt-6 text-center text-xs leading-5 text-slate-400">
          Do not share the bootstrap token. Remove it from the Worker after the first Owner is provisioned.
        </p>
      </div>
    </main>
  );
}
