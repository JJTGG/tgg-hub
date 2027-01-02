"use client";

import { AppearanceControl } from "./appearance";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { hasEnquiryPermission } from "../server/modules/enquiries/domain/enquiry";
import { adminAuthClient } from "@/src/lib/admin-auth-client";

interface AdminPrincipal {
  readonly actorId: string;
  readonly displayName: string;
  readonly grants: readonly {
    readonly moduleKey: string;
    readonly role: string;
  }[];
}

function isPrincipal(value: unknown): value is AdminPrincipal {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.actorId === "string" &&
    typeof candidate.displayName === "string" &&
    Array.isArray(candidate.grants);
}

export function AdminConsoleLayout({ children }: { readonly children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [principal, setPrincipal] = useState<AdminPrincipal | null>(null);
  const [problem, setProblem] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadPrincipal() {
      try {
        const response = await fetch("/api/admin/session", {
          credentials: "same-origin",
          cache: "no-store",
          headers: { Accept: "application/json" },
        });

        if (!active) return;

        if (response.status === 401 || response.status === 403) {
          router.replace("/admin/login");
          return;
        }

        if (!response.ok) {
          setProblem(
            response.status === 503
              ? "Administrator services are not configured for this preview environment."
              : "The administrator session could not be verified.",
          );
          setLoading(false);
          return;
        }

        const value: unknown = await response.json();
        if (!active) return;
        if (!isPrincipal(value)) {
          setProblem("The administrator session response was invalid.");
          setLoading(false);
          return;
        }

        setPrincipal(value);
        setLoading(false);
      } catch {
        if (active) {
          setProblem("The administrator session could not be reached.");
          setLoading(false);
        }
      }
    }

    void loadPrincipal();
    return () => { active = false; };
  }, [router]);

  async function signOut() {
    await adminAuthClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <p role="status" className="text-sm font-medium text-slate-600">Verifying administrator session…</p>
      </main>
    );
  }

  if (problem || !principal) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Administrator access</p>
          <h1 className="mt-3 text-2xl font-semibold text-slate-950">Console unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">{problem || "No valid administrator session was found."}</p>
          <a href="/admin/login" className="mt-6 inline-flex rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
            Return to sign in
          </a>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div>
            <a href="/admin" className="text-lg font-semibold tracking-tight text-slate-950">TGG HUB <span className="font-normal text-slate-500">Administration</span></a>
            <p className="mt-1 text-xs text-slate-500">Private workspace</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <AppearanceControl/>
            <span className="hidden text-sm text-slate-600 sm:inline">{principal.displayName}</span>
            <button type="button" onClick={signOut} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-7 sm:px-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Administration" className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
          <a href="/admin" aria-current={pathname === "/admin" ? "page" : undefined} className={pathname === "/admin" ? "rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800" : "rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white"}>
            Overview
          </a>
          <a href="/admin/organisation" aria-current={pathname === "/admin/organisation" ? "page" : undefined} className={pathname === "/admin/organisation" ? "rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800" : "rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white"}>
            Organisation profile
          </a>
          <a href="/admin/organisation/site-configuration" aria-current={pathname === "/admin/organisation/site-configuration" ? "page" : undefined} className={pathname === "/admin/organisation/site-configuration" ? "rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800" : "rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white"}>
            Site configuration
          </a>
          {(principal.grants.some(grant => (grant.moduleKey === "platform" || grant.moduleKey === "portfolio") && ["owner","administrator","editor"].includes(grant.role))) ? (
            <a href="/admin/portfolio" aria-current={pathname === "/admin/portfolio" ? "page" : undefined} className={pathname === "/admin/portfolio" ? "rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800" : "rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white"}>Portfolio</a>
          ) : null}
          {hasEnquiryPermission(principal.grants)&&<a href="/admin/enquiries" aria-current={pathname === "/admin/enquiries" ? "page" : undefined} className={pathname === "/admin/enquiries" ? "rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800" : "rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white"}>Enquiries</a>}
          {principal.grants.some(g=>(g.moduleKey==="platform"&&g.role==="owner")||(["services","partnerships","resources"].includes(g.moduleKey)&&["owner","administrator","editor"].includes(g.role)))&&<a href="/admin/site-content" aria-current={pathname==="/admin/site-content"?"page":undefined} className="rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white">Content registries</a>}
          {principal.grants.some(g=>g.moduleKey==="platform"&&g.role==="owner")&&<a href="/admin/audit" aria-current={pathname==="/admin/audit"?"page":undefined} className={pathname==="/admin/audit"?"rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800":"rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white"}>Audit history</a>}
          {principal.grants.some(g=>g.moduleKey==="platform"&&g.role==="owner")&&<a href="/admin/media" aria-current={pathname==="/admin/media"?"page":undefined} className={pathname==="/admin/media"?"rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800":"rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white"}>Media library</a>}
          {principal.grants.some(g=>g.moduleKey==="platform"&&g.role==="owner")&&<a href="/admin/relationships" aria-current={pathname==="/admin/relationships"?"page":undefined} className="rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white">Relationships</a>}
          {principal.grants.some(g=>g.moduleKey==="platform"&&g.role==="owner")&&<a href="/admin/partners" aria-current={pathname==="/admin/partners"?"page":undefined} className={pathname==="/admin/partners"?"rounded-xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-800":"rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-white"}>Verified partnerships</a>}
        </nav>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
