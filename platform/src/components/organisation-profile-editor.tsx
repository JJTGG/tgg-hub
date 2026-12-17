"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";

interface ProfileFields {
  readonly name: string;
  readonly slug: string;
  readonly tagline: string;
  readonly summary: string;
  readonly description: string;
  readonly aboutContent: string;
}

interface ProfileRevision {
  readonly id: string;
  readonly version: number;
  readonly snapshot: ProfileFields;
  readonly createdAt: string;
  readonly createdByAdminId: string;
}

interface ProfileAggregate {
  readonly organisationId: string;
  readonly version: number;
  readonly draftRevisionId: string | null;
  readonly publishedRevisionId: string | null;
}

interface ProfileWorkspace {
  readonly aggregate: ProfileAggregate;
  readonly draft: ProfileRevision | null;
  readonly published: ProfileRevision | null;
}

const emptyProfile: ProfileFields = {
  name: "",
  slug: "",
  tagline: "",
  summary: "",
  description: "",
  aboutContent: "",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRevision(value: unknown): ProfileRevision | null {
  if (!isRecord(value) || !isRecord(value.snapshot)) return null;
  const snapshot = value.snapshot;
  if (
    typeof value.id !== "string" ||
    typeof value.version !== "number" ||
    typeof value.createdAt !== "string" ||
    typeof value.createdByAdminId !== "string" ||
    typeof snapshot.name !== "string" ||
    typeof snapshot.slug !== "string" ||
    typeof snapshot.tagline !== "string" ||
    typeof snapshot.summary !== "string" ||
    typeof snapshot.description !== "string" ||
    typeof snapshot.aboutContent !== "string"
  ) return null;

  return {
    id: value.id,
    version: value.version,
    snapshot: {
      name: snapshot.name,
      slug: snapshot.slug,
      tagline: snapshot.tagline,
      summary: snapshot.summary,
      description: snapshot.description,
      aboutContent: snapshot.aboutContent,
    },
    createdAt: value.createdAt,
    createdByAdminId: value.createdByAdminId,
  };
}

function parseWorkspace(value: unknown): ProfileWorkspace | null {
  if (!isRecord(value) || !isRecord(value.aggregate)) return null;
  const aggregate = value.aggregate;
  if (
    typeof aggregate.organisationId !== "string" ||
    typeof aggregate.version !== "number" ||
    !(aggregate.draftRevisionId === null || typeof aggregate.draftRevisionId === "string") ||
    !(aggregate.publishedRevisionId === null || typeof aggregate.publishedRevisionId === "string")
  ) return null;

  const draft = value.draft === null ? null : parseRevision(value.draft);
  const published = value.published === null ? null : parseRevision(value.published);
  if ((value.draft !== null && !draft) || (value.published !== null && !published)) return null;

  return {
    aggregate: {
      organisationId: aggregate.organisationId,
      version: aggregate.version,
      draftRevisionId: aggregate.draftRevisionId,
      publishedRevisionId: aggregate.publishedRevisionId,
    },
    draft,
    published,
  };
}

function errorMessage(reason: string | undefined): string {
  switch (reason) {
    case "invalid_input": return "Complete every required field and use a valid lowercase URL slug.";
    case "conflict": return "The profile changed since this page was loaded. Reload the workspace before saving again.";
    case "not_authorized": return "Your administrator role does not permit this action.";
    case "not_found": return "The Organisation profile or requested revision could not be found.";
    default: return "The request could not be completed. Try again.";
  }
}

export function OrganisationProfileEditor() {
  const [workspace, setWorkspace] = useState<ProfileWorkspace | null>(null);
  const [form, setForm] = useState<ProfileFields>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [canPublish, setCanPublish] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const activeSource = useMemo(
    () => workspace?.draft ?? workspace?.published ?? null,
    [workspace],
  );

  async function loadWorkspace() {
    setLoading(true);
    setError("");
    try {
      const [profileResponse, sessionResponse] = await Promise.all([
        fetch("/api/admin/organisation/profile", {
          credentials: "same-origin",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }),
        fetch("/api/admin/session", {
          credentials: "same-origin",
          cache: "no-store",
          headers: { Accept: "application/json" },
        }),
      ]);

      if (!profileResponse.ok || !sessionResponse.ok) {
        throw new Error(profileResponse.status === 503 || sessionResponse.status === 503
          ? "The Organisation service is not configured for this preview environment."
          : "The Organisation workspace could not be loaded.");
      }

      const [profileValue, sessionValue]: [unknown, unknown] = await Promise.all([
        profileResponse.json(),
        sessionResponse.json(),
      ]);
      const parsed = parseWorkspace(profileValue);
      if (!parsed || !isRecord(sessionValue) || !Array.isArray(sessionValue.grants)) {
        throw new Error("The Organisation workspace returned an invalid response.");
      }

      setWorkspace(parsed);
      setForm(parsed.draft?.snapshot ?? parsed.published?.snapshot ?? emptyProfile);
      setCanPublish(sessionValue.grants.some((grant: unknown) =>
        isRecord(grant) &&
        (grant.moduleKey === "platform" || grant.moduleKey === "organisation") &&
        (grant.role === "owner" || grant.role === "administrator"),
      ));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The Organisation workspace could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadWorkspace();
  }, []);

  function updateField<K extends keyof ProfileFields>(key: K, value: ProfileFields[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setNotice("");
  }

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) return;
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/organisation/profile", {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          expectedVersion: workspace.aggregate.version,
          changes: form,
        }),
      });
      const value: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const reason = isRecord(value) && typeof value.error === "string" ? value.error : undefined;
        setError(errorMessage(reason));
        return;
      }

      const revision = isRecord(value) ? parseRevision(value.revision) : null;
      const aggregateValue = isRecord(value) && isRecord(value.aggregate) ? value.aggregate : null;
      if (!revision || !aggregateValue || typeof aggregateValue.version !== "number") {
        setError("The save response could not be verified. Reload the workspace.");
        return;
      }

      setWorkspace((current) => current ? {
        ...current,
        aggregate: {
          ...current.aggregate,
          version: aggregateValue.version as number,
          draftRevisionId: revision.id,
        },
        draft: revision,
      } : current);
      setForm(revision.snapshot);
      setNotice("Draft saved. The public version has not changed.");
    } catch {
      setError("The draft could not be saved. Check the connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function publishDraft() {
    if (!workspace?.draft) return;
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/organisation/profile/publish", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          expectedVersion: workspace.aggregate.version,
          revisionId: workspace.draft.id,
        }),
      });
      const value: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const reason = isRecord(value) && typeof value.error === "string" ? value.error : undefined;
        setError(errorMessage(reason));
        return;
      }

      const revision = isRecord(value) ? parseRevision(value.revision) : null;
      if (!revision) {
        setError("The publish response could not be verified. Reload the workspace.");
        return;
      }

      setWorkspace((current) => current ? {
        ...current,
        aggregate: {
          ...current.aggregate,
          version: current.aggregate.version + 1,
          draftRevisionId: null,
          publishedRevisionId: revision.id,
        },
        draft: null,
        published: revision,
      } : current);
      setForm(revision.snapshot);
      setNotice("The profile revision is published in platform data. Public-page rendering is still pending, so the visible website has not changed.");
    } catch {
      setError("The profile could not be published. Check the connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p role="status" className="py-12 text-sm text-slate-600">Loading Organisation profile…</p>;
  }

  if (error && !workspace) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Organisation</p>
        <h1 className="mt-3 text-2xl font-semibold text-slate-950">Profile unavailable</h1>
        <p role="alert" className="mt-3 text-sm leading-6 text-slate-600">{error}</p>
        <button type="button" onClick={() => void loadWorkspace()} className="mt-6 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
          Try again
        </button>
      </section>
    );
  }

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Organisation</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Public profile</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
            Maintain the organisation identity shown across the public platform. Saving creates a private revision; publishing is a separate action.
          </p>
        </div>
        <button type="button" onClick={() => void loadWorkspace()} disabled={busy} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-white disabled:opacity-50">
          Reload
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-slate-100 px-3 py-1.5 font-semibold text-slate-700">
          Version {workspace?.aggregate.version ?? "—"}
        </span>
        <span className={workspace?.draft ? "rounded-full bg-amber-50 px-3 py-1.5 font-semibold text-amber-800" : "rounded-full bg-slate-100 px-3 py-1.5 font-semibold text-slate-600"}>
          {workspace?.draft ? "Unpublished draft" : "No pending draft"}
        </span>
        <span className={workspace?.published ? "rounded-full bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800" : "rounded-full bg-slate-100 px-3 py-1.5 font-semibold text-slate-600"}>
          {workspace?.published ? "Published version exists" : "Not yet published"}
        </span>
      </div>

      {error ? <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      {notice ? <p role="status" className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">{notice}</p> : null}

      <form onSubmit={saveDraft} className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Profile content</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {activeSource ? "Editing the current draft; published content remains unchanged." : "No profile revision exists yet. Complete the fields to create the first draft."}
            </p>
          </div>
          {workspace?.draft ? <span className="text-xs font-semibold text-amber-700">Draft revision {workspace.draft.version}</span> : null}
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <Field label="Organisation name" id="organisation-name">
            <input id="organisation-name" required value={form.name} onChange={(event) => updateField("name", event.target.value)} className={inputClass} />
          </Field>
          <Field label="Public URL slug" id="organisation-slug" hint="Lowercase letters, numbers and hyphens.">
            <input id="organisation-slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => updateField("slug", event.target.value)} className={inputClass} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Tagline" id="organisation-tagline">
              <input id="organisation-tagline" required value={form.tagline} onChange={(event) => updateField("tagline", event.target.value)} className={inputClass} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Short summary" id="organisation-summary">
              <textarea id="organisation-summary" required rows={3} value={form.summary} onChange={(event) => updateField("summary", event.target.value)} className={textAreaClass} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Description" id="organisation-description">
              <textarea id="organisation-description" required rows={5} value={form.description} onChange={(event) => updateField("description", event.target.value)} className={textAreaClass} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="About content" id="organisation-about">
              <textarea id="organisation-about" required rows={7} value={form.aboutContent} onChange={(event) => updateField("aboutContent", event.target.value)} className={textAreaClass} />
            </Field>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <p className="max-w-xl text-xs leading-5 text-slate-500">
            Drafts are private. Only an Owner or Administrator can publish a revision to the public site.
          </p>
          <div className="flex flex-wrap gap-2">
            {workspace?.draft && canPublish ? (
              <button type="button" onClick={() => void publishDraft()} disabled={busy} className="rounded-xl border border-blue-700 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50">
                {busy ? "Processing…" : "Publish draft"}
              </button>
            ) : null}
            <button type="submit" disabled={busy} className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "Saving…" : "Save as draft"}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 className="text-lg font-semibold text-slate-950">Publication history</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <RevisionSummary title="Current draft" revision={workspace?.draft ?? null} empty="There is no unpublished draft." />
          <RevisionSummary title="Public version" revision={workspace?.published ?? null} empty="No profile revision has been published yet." />
        </div>
      </div>
    </section>
  );
}

const inputClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-950 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100";
const textAreaClass = "mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm leading-6 text-slate-950 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100";

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-800">{label}</label>
      {children}
      {hint ? <p className="mt-1.5 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

function RevisionSummary({ title, revision, empty }: { title: string; revision: ProfileRevision | null; empty: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{title}</p>
      {revision ? (
        <>
          <p className="mt-2 text-sm font-semibold text-slate-900">{revision.snapshot.name}</p>
          <p className="mt-1 text-xs text-slate-500">Revision {revision.version} · {new Date(revision.createdAt).toLocaleString()}</p>
          <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">{revision.snapshot.summary}</p>
        </>
      ) : (
        <p className="mt-2 text-sm leading-6 text-slate-500">{empty}</p>
      )}
    </div>
  );
}
