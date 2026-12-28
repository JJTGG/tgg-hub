"use client";

import { useEffect, useState, type FormEvent } from "react";

interface HomepageSection {
  readonly key: string;
  readonly title: string;
  readonly visible: boolean;
  readonly position: number;
  readonly contentRecordIds: readonly string[];
}

interface NavigationItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly visible: boolean;
  readonly position: number;
}

interface FooterLink {
  readonly id: string;
  readonly group: string;
  readonly label: string;
  readonly href: string;
  readonly visible: boolean;
  readonly position: number;
}

interface OfficialChannel {
  readonly id: string;
  readonly label: string;
  readonly href: string;
}

interface BrandAsset {
  readonly id: string;
  readonly role: string;
  readonly mediaAssetId: string;
}

interface ConfigurationSnapshot {
  readonly homepageSections: readonly HomepageSection[];
  readonly navigationItems: readonly NavigationItem[];
  readonly footerLinks: readonly FooterLink[];
  readonly officialChannels: readonly OfficialChannel[];
  readonly brandAssets: readonly BrandAsset[];
}

interface ConfigurationRevision {
  readonly id: string;
  readonly version: number;
  readonly snapshot: ConfigurationSnapshot;
  readonly createdAt: string;
  readonly createdByAdminId: string;
}

interface ConfigurationAggregate {
  readonly organisationId: string;
  readonly version: number;
  readonly draftRevisionId: string | null;
  readonly publishedRevisionId: string | null;
}

interface ConfigurationWorkspace {
  readonly aggregate: ConfigurationAggregate;
  readonly draft: ConfigurationRevision | null;
  readonly published: ConfigurationRevision | null;
}

const emptyConfiguration: ConfigurationSnapshot = {
  homepageSections: [],
  navigationItems: [],
  footerLinks: [],
  officialChannels: [],
  brandAssets: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseConfigurationSnapshot(value: unknown): ConfigurationSnapshot | null {
  if (!isRecord(value) ||
      !Array.isArray(value.homepageSections) ||
      !Array.isArray(value.navigationItems) ||
      !Array.isArray(value.footerLinks) ||
      !Array.isArray(value.officialChannels) ||
      !Array.isArray(value.brandAssets)) return null;

  const homepageSections: HomepageSection[] = [];
  for (const item of value.homepageSections) {
    if (!isRecord(item) || typeof item.key !== "string" || typeof item.title !== "string" ||
        typeof item.visible !== "boolean" || typeof item.position !== "number" ||
        !Array.isArray(item.contentRecordIds) ||
        !item.contentRecordIds.every((entry) => typeof entry === "string")) return null;
    homepageSections.push({
      key: item.key,
      title: item.title,
      visible: item.visible,
      position: item.position,
      contentRecordIds: item.contentRecordIds,
    });
  }

  const navigationItems: NavigationItem[] = [];
  for (const item of value.navigationItems) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.label !== "string" ||
        typeof item.href !== "string" || typeof item.visible !== "boolean" ||
        typeof item.position !== "number") return null;
    navigationItems.push({
      id: item.id,
      label: item.label,
      href: item.href,
      visible: item.visible,
      position: item.position,
    });
  }

  const footerLinks: FooterLink[] = [];
  for (const item of value.footerLinks) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.group !== "string" ||
        typeof item.label !== "string" || typeof item.href !== "string" ||
        typeof item.visible !== "boolean" || typeof item.position !== "number") return null;
    footerLinks.push({
      id: item.id,
      group: item.group,
      label: item.label,
      href: item.href,
      visible: item.visible,
      position: item.position,
    });
  }

  const officialChannels: OfficialChannel[] = [];
  for (const item of value.officialChannels) {
    if (!isRecord(item) || typeof item.id !== "string" ||
        typeof item.label !== "string" || typeof item.href !== "string") return null;
    officialChannels.push({ id: item.id, label: item.label, href: item.href });
  }

  const brandAssets: BrandAsset[] = [];
  for (const item of value.brandAssets) {
    if (!isRecord(item) || typeof item.id !== "string" ||
        typeof item.role !== "string" || typeof item.mediaAssetId !== "string") return null;
    brandAssets.push({
      id: item.id,
      role: item.role,
      mediaAssetId: item.mediaAssetId,
    });
  }

  return { homepageSections, navigationItems, footerLinks, officialChannels, brandAssets };
}

function parseRevision(value: unknown): ConfigurationRevision | null {
  if (!isRecord(value) || typeof value.id !== "string" ||
      typeof value.version !== "number" || typeof value.createdAt !== "string" ||
      typeof value.createdByAdminId !== "string") return null;
  const snapshot = parseConfigurationSnapshot(value.snapshot);
  return snapshot ? {
    id: value.id,
    version: value.version,
    snapshot,
    createdAt: value.createdAt,
    createdByAdminId: value.createdByAdminId,
  } : null;
}

function parseWorkspace(value: unknown): ConfigurationWorkspace | null {
  if (!isRecord(value) || !isRecord(value.aggregate)) return null;
  const aggregate = value.aggregate;
  if (typeof aggregate.organisationId !== "string" ||
      typeof aggregate.version !== "number" ||
      !(aggregate.draftRevisionId === null || typeof aggregate.draftRevisionId === "string") ||
      !(aggregate.publishedRevisionId === null || typeof aggregate.publishedRevisionId === "string")) return null;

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

function newKey(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function errorMessage(reason: string | undefined): string {
  switch (reason) {
    case "invalid_input":
      return "One or more fields are incomplete or invalid. Check labels, unique IDs, positions and HTTPS links.";
    case "conflict":
      return "The configuration changed since this page was loaded. Reload before saving again.";
    case "not_authorized":
      return "Your administrator role does not permit this action.";
    case "not_found":
      return "The Organisation or requested configuration revision could not be found.";
    default:
      return "The request could not be completed. Try again.";
  }
}

export function OrganisationSiteConfigurationEditor() {
  const [workspace, setWorkspace] = useState<ConfigurationWorkspace | null>(null);
  const [configuration, setConfiguration] = useState<ConfigurationSnapshot>(emptyConfiguration);
  const [canPublish, setCanPublish] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadWorkspace() {
    setLoading(true);
    setError("");
    try {
      const [configurationResponse, sessionResponse] = await Promise.all([
        fetch("/api/admin/organisation/configuration", {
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

      if (!configurationResponse.ok || !sessionResponse.ok) {
        throw new Error(configurationResponse.status === 503 || sessionResponse.status === 503
          ? "The Organisation service is not configured for this preview environment."
          : "The public-site configuration could not be loaded.");
      }

      const [configurationValue, sessionValue]: [unknown, unknown] = await Promise.all([
        configurationResponse.json(),
        sessionResponse.json(),
      ]);
      const parsed = parseWorkspace(configurationValue);
      if (!parsed || !isRecord(sessionValue) || !Array.isArray(sessionValue.grants)) {
        throw new Error("The configuration workspace returned an invalid response.");
      }

      setWorkspace(parsed);
      setConfiguration(parsed.draft?.snapshot ?? parsed.published?.snapshot ?? emptyConfiguration);
      setCanPublish(sessionValue.grants.some((grant: unknown) =>
        isRecord(grant) &&
        (grant.moduleKey === "platform" || grant.moduleKey === "organisation") &&
        (grant.role === "owner" || grant.role === "administrator"),
      ));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The configuration could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadWorkspace();
  }, []);

  function updateSection(index: number, patch: Partial<HomepageSection>) {
    setConfiguration((current) => ({
      ...current,
      homepageSections: current.homepageSections.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
    setNotice("");
  }

  function updateNavigation(index: number, patch: Partial<NavigationItem>) {
    setConfiguration((current) => ({
      ...current,
      navigationItems: current.navigationItems.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
    setNotice("");
  }

  function updateFooter(index: number, patch: Partial<FooterLink>) {
    setConfiguration((current) => ({
      ...current,
      footerLinks: current.footerLinks.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
    setNotice("");
  }

  function updateChannel(index: number, patch: Partial<OfficialChannel>) {
    setConfiguration((current) => ({
      ...current,
      officialChannels: current.officialChannels.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    }));
    setNotice("");
  }

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) return;
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/admin/organisation/configuration", {
        method: "PATCH",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          expectedVersion: workspace.aggregate.version,
          configuration,
        }),
      });
      const value: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const reason = isRecord(value) && typeof value.error === "string" ? value.error : undefined;
        setError(errorMessage(reason));
        return;
      }

      const revision = isRecord(value) ? parseRevision(value.revision) : null;
      const aggregate = isRecord(value) && isRecord(value.aggregate) ? value.aggregate : null;
      if (!revision || !aggregate || typeof aggregate.version !== "number") {
        setError("The save response could not be verified. Reload the workspace.");
        return;
      }

      setWorkspace((current) => current ? {
        ...current,
        aggregate: {
          ...current.aggregate,
          version: aggregate.version as number,
          draftRevisionId: revision.id,
        },
        draft: revision,
      } : current);
      setConfiguration(revision.snapshot);
      setNotice("Configuration draft saved. Public-site settings have not changed.");
    } catch {
      setError("The configuration draft could not be saved. Check the connection and try again.");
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
      const response = await fetch("/api/admin/organisation/configuration/publish", {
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
      setConfiguration(revision.snapshot);
      setNotice("Configuration published. Public pages now read the published navigation, footer links, official channels and supported homepage sections.");
    } catch {
      setError("The configuration could not be published. Check the connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p role="status" className="py-12 text-sm text-slate-600">Loading public-site configuration…</p>;
  }

  if (error && !workspace) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Organisation</p>
        <h1 className="mt-3 text-2xl font-semibold text-slate-950">Configuration unavailable</h1>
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
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Public-site configuration</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
            Maintain public-site configuration as versioned data, independently of the Organisation profile. Published navigation, footer links, official channels and supported homepage sections are delivered on public pages. Brand assets and referenced module content remain pending; saving drafts does not change public delivery.
          </p>
        </div>
        <button type="button" onClick={() => void loadWorkspace()} disabled={busy} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-white disabled:opacity-50">
          Reload
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-slate-100 px-3 py-1.5 font-semibold text-slate-700">Version {workspace?.aggregate.version ?? "—"}</span>
        <span className={workspace?.draft ? "rounded-full bg-amber-50 px-3 py-1.5 font-semibold text-amber-800" : "rounded-full bg-slate-100 px-3 py-1.5 font-semibold text-slate-600"}>
          {workspace?.draft ? "Unpublished draft" : "No pending draft"}
        </span>
        <span className={workspace?.published ? "rounded-full bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800" : "rounded-full bg-slate-100 px-3 py-1.5 font-semibold text-slate-600"}>
          {workspace?.published ? "Published configuration exists" : "Not yet published"}
        </span>
      </div>

      {error ? <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      {notice ? <p role="status" className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">{notice}</p> : null}

      <form onSubmit={saveDraft} className="mt-7 space-y-6">
        <ConfigPanel
          title="Homepage sections"
          description="Supported section keys are platform-areas, principles and about (requires a published profile). Visible sections appear in stored order; unsupported keys are not displayed yet. Content record references are preserved from existing revisions."
          count={configuration.homepageSections.length}
          onAdd={() => setConfiguration((current) => ({
            ...current,
            homepageSections: [...current.homepageSections, {
              key: newKey("section"),
              title: "",
              visible: true,
              position: current.homepageSections.length,
              contentRecordIds: [],
            }],
          }))}
          addLabel="Add section"
        >
          {configuration.homepageSections.map((item, index) => (
            <div key={item.key} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Section {index + 1}</p>
                <button type="button" onClick={() => setConfiguration((current) => ({
                  ...current,
                  homepageSections: current.homepageSections.filter((_, itemIndex) => itemIndex !== index).map((entry, position) => ({ ...entry, position })),
                }))} className="text-xs font-semibold text-red-700 hover:underline">Remove</button>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <ConfigField label="Section key">
                  <input required value={item.key} onChange={(event) => updateSection(index, { key: event.target.value })} className={inputClass} />
                </ConfigField>
                <ConfigField label="Display title">
                  <input required value={item.title} onChange={(event) => updateSection(index, { title: event.target.value })} className={inputClass} />
                </ConfigField>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <VisibilityToggle checked={item.visible} onChange={(visible) => updateSection(index, { visible })} />
                <span className="text-xs text-slate-500">{item.contentRecordIds.length} content reference(s)</span>
              </div>
            </div>
          ))}
        </ConfigPanel>

        <ConfigPanel
          title="Navigation items"
          description="Configure the public site’s primary navigation. Use an internal path beginning with / or a complete HTTPS URL."
          count={configuration.navigationItems.length}
          onAdd={() => setConfiguration((current) => ({
            ...current,
            navigationItems: [...current.navigationItems, {
              id: newKey("nav"),
              label: "",
              href: "/",
              visible: true,
              position: current.navigationItems.length,
            }],
          }))}
          addLabel="Add navigation item"
        >
          {configuration.navigationItems.map((item, index) => (
            <div key={item.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Item {index + 1}</p>
                <button type="button" onClick={() => setConfiguration((current) => ({
                  ...current,
                  navigationItems: current.navigationItems.filter((_, itemIndex) => itemIndex !== index).map((entry, position) => ({ ...entry, position })),
                }))} className="text-xs font-semibold text-red-700 hover:underline">Remove</button>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <ConfigField label="Stable ID">
                  <input required value={item.id} onChange={(event) => updateNavigation(index, { id: event.target.value })} className={inputClass} />
                </ConfigField>
                <ConfigField label="Label">
                  <input required value={item.label} onChange={(event) => updateNavigation(index, { label: event.target.value })} className={inputClass} />
                </ConfigField>
                <ConfigField label="Destination">
                  <input required value={item.href} onChange={(event) => updateNavigation(index, { href: event.target.value })} className={inputClass} />
                </ConfigField>
              </div>
              <div className="mt-4"><VisibilityToggle checked={item.visible} onChange={(visible) => updateNavigation(index, { visible })} /></div>
            </div>
          ))}
        </ConfigPanel>

        <ConfigPanel
          title="Footer links"
          description="Group links into meaningful footer categories. Link destinations follow the same internal-path or HTTPS rule."
          count={configuration.footerLinks.length}
          onAdd={() => setConfiguration((current) => ({
            ...current,
            footerLinks: [...current.footerLinks, {
              id: newKey("footer"),
              group: "company",
              label: "",
              href: "/",
              visible: true,
              position: current.footerLinks.length,
            }],
          }))}
          addLabel="Add footer link"
        >
          {configuration.footerLinks.map((item, index) => (
            <div key={item.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Link {index + 1}</p>
                <button type="button" onClick={() => setConfiguration((current) => ({
                  ...current,
                  footerLinks: current.footerLinks.filter((_, itemIndex) => itemIndex !== index).map((entry, position) => ({ ...entry, position })),
                }))} className="text-xs font-semibold text-red-700 hover:underline">Remove</button>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <ConfigField label="Stable ID">
                  <input required value={item.id} onChange={(event) => updateFooter(index, { id: event.target.value })} className={inputClass} />
                </ConfigField>
                <ConfigField label="Group">
                  <input required value={item.group} onChange={(event) => updateFooter(index, { group: event.target.value })} className={inputClass} />
                </ConfigField>
                <ConfigField label="Label">
                  <input required value={item.label} onChange={(event) => updateFooter(index, { label: event.target.value })} className={inputClass} />
                </ConfigField>
                <ConfigField label="Destination">
                  <input required value={item.href} onChange={(event) => updateFooter(index, { href: event.target.value })} className={inputClass} />
                </ConfigField>
              </div>
              <div className="mt-4"><VisibilityToggle checked={item.visible} onChange={(visible) => updateFooter(index, { visible })} /></div>
            </div>
          ))}
        </ConfigPanel>

        <ConfigPanel
          title="Official channels"
          description="Manage public contact and social destinations. HTTPS, mailto and tel links are accepted."
          count={configuration.officialChannels.length}
          onAdd={() => setConfiguration((current) => ({
            ...current,
            officialChannels: [...current.officialChannels, {
              id: newKey("channel"),
              label: "",
              href: "https://",
            }],
          }))}
          addLabel="Add official channel"
        >
          {configuration.officialChannels.map((item, index) => (
            <div key={item.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Channel {index + 1}</p>
                <button type="button" onClick={() => setConfiguration((current) => ({
                  ...current,
                  officialChannels: current.officialChannels.filter((_, itemIndex) => itemIndex !== index),
                }))} className="text-xs font-semibold text-red-700 hover:underline">Remove</button>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <ConfigField label="Stable ID">
                  <input required value={item.id} onChange={(event) => updateChannel(index, { id: event.target.value })} className={inputClass} />
                </ConfigField>
                <ConfigField label="Label">
                  <input required value={item.label} onChange={(event) => updateChannel(index, { label: event.target.value })} className={inputClass} />
                </ConfigField>
                <ConfigField label="URL or contact">
                  <input required value={item.href} onChange={(event) => updateChannel(index, { href: event.target.value })} className={inputClass} />
                </ConfigField>
              </div>
            </div>
          ))}
        </ConfigPanel>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Brand asset references</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">Asset references are preserved here. Upload and replacement are handled through the media library, which is not yet connected to this editor.</p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{configuration.brandAssets.length} reference(s)</span>
          </div>
          {configuration.brandAssets.length > 0 ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {configuration.brandAssets.map((asset) => (
                <li key={asset.id} className="grid gap-1 py-3 text-xs sm:grid-cols-3">
                  <span className="font-semibold text-slate-800">{asset.id}</span>
                  <span className="text-slate-600">{asset.role}</span>
                  <span className="break-all text-slate-500">{asset.mediaAssetId}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No brand asset references are configured.</p>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
          <p className="max-w-xl text-xs leading-5 text-slate-500">
            Editors can save and preview drafts. Only Owners and Administrators can publish. Publishing this configuration does not publish the Organisation profile.
          </p>
          <div className="flex flex-wrap gap-2">
            {workspace?.draft && canPublish ? (
              <button type="button" onClick={() => void publishDraft()} disabled={busy} className="rounded-xl border border-blue-700 px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50">
                {busy ? "Processing…" : "Publish configuration"}
              </button>
            ) : null}
            <button type="submit" disabled={busy} className="rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "Saving…" : "Save as draft"}
            </button>
          </div>
        </div>
      </form>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <RevisionSummary title="Current draft" revision={workspace?.draft ?? null} />
        <RevisionSummary title="Public configuration" revision={workspace?.published ?? null} />
      </div>
    </section>
  );
}

const inputClass = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-950 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100";

function ConfigField({ label, children }: { readonly label: string; readonly children: React.ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-slate-800">
      {label}
      {children}
    </label>
  );
}

function ConfigPanel({ title, description, count, onAdd, addLabel, children }: {
  readonly title: string;
  readonly description: string;
  readonly count: number;
  readonly onAdd: () => void;
  readonly addLabel: string;
  readonly children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">{count}</span>
          </div>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-500">{description}</p>
        </div>
        <button type="button" onClick={onAdd} className="shrink-0 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50">
          {addLabel}
        </button>
      </div>
      <div className="mt-4 space-y-3">
        {children}
        {count === 0 ? <p className="rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-500">No items configured.</p> : null}
      </div>
    </section>
  );
}

function VisibilityToggle({ checked, onChange }: { readonly checked: boolean; readonly onChange: (checked: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600" />
      Visible on public site
    </label>
  );
}

function RevisionSummary({ title, revision }: { readonly title: string; readonly revision: ConfigurationRevision | null }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{title}</p>
      {revision ? (
        <>
          <p className="mt-2 text-sm font-semibold text-slate-900">Revision {revision.version}</p>
          <p className="mt-1 text-xs text-slate-500">{new Date(revision.createdAt).toLocaleString()}</p>
          <p className="mt-2 text-xs text-slate-600">
            {revision.snapshot.navigationItems.length} navigation item(s), {revision.snapshot.homepageSections.length} homepage section(s), {revision.snapshot.footerLinks.length} footer link(s), {revision.snapshot.officialChannels.length} official channel(s).
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm leading-6 text-slate-500">No revision is available.</p>
      )}
    </section>
  );
}
