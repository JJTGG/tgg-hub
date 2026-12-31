"use client";

import { useEffect, useState } from "react";
import type { buildMediaInventory } from "./portfolio-media";

type Asset = ReturnType<typeof buildMediaInventory>[number];
type State = {status:"loading"} | {status:"error";message:string} | {status:"ready";assets:Asset[]};

export function MediaInventory() {
  const [state, setState] = useState<State>({status:"loading"});
  const [query, setQuery] = useState("");
  const [unreferenced, setUnreferenced] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/admin/media", {
          credentials:"same-origin", cache:"no-store", signal:controller.signal,
        });
        if (!response.ok) {
          if (!controller.signal.aborted) setState({status:"error", message:
            response.status === 401 || response.status === 403
              ? "Owner access is required." : "The media inventory could not be loaded."});
          return;
        }
        const body = await response.json() as {assets:Asset[]};
        if (!controller.signal.aborted) setState({status:"ready",assets:body.assets});
      } catch {
        if (!controller.signal.aborted) setState({status:"error",message:"The media inventory could not be reached."});
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  const assets = state.status === "ready" ? state.assets : [];
  const count = assets.filter(asset => asset.publishedName !== null).length;
  const filtered = assets.filter(asset =>
    (!unreferenced || asset.publishedName === null) &&
    [asset.slug, asset.alt, asset.publishedName ?? ""].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))
  );

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Media library</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Reviewed portfolio imagery and its current published catalogue references.</p>
      </div>
      <aside className="rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700">
        <strong>Bundled public assets.</strong> These files are part of the deployment, not private uploads. Removing a catalogue reference does not make its file private. Uploads, replacement and removal require a configured private storage workflow.
      </aside>
      {state.status === "loading" && <p role="status">Loading media inventory…</p>}
      {state.status === "error" && <p role="alert" className="text-sm text-red-700">{state.message}</p>}
      {state.status === "ready" && <>
        <div className="flex flex-wrap items-center gap-4">
          <p role="status" className="text-sm font-medium text-slate-700">{assets.length} assets · {count} linked to published records · {assets.length-count} unreferenced</p>
          <a className="text-sm font-medium text-blue-700 underline" href="/portfolio-media/README.md">Review asset provenance</a>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-medium text-slate-700">
            Search media
            <input type="search" value={query} onChange={e=>setQuery(e.target.value)} className="min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2" placeholder="Name or description"/>
          </label>
          <label className="flex items-center gap-2 py-2 text-sm text-slate-700">
            <input type="checkbox" checked={unreferenced} onChange={e=>setUnreferenced(e.target.checked)}/> Unreferenced only
          </label>
        </div>
        {!filtered.length && <p className="text-sm text-slate-600">No matching media assets.</p>}
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map(asset => <li key={asset.slug} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <a href={asset.src} aria-label={`View full-size image: ${asset.alt}`} className="block bg-slate-100">
              <img src={asset.src} alt={asset.alt} width={asset.width} height={asset.height} loading="lazy" className="aspect-video w-full object-cover object-top"/>
            </a>
            <div className="space-y-2 p-4">
              <h2 className="break-words font-semibold text-slate-950">{asset.alt}</h2>
              <p className="break-all text-xs text-slate-600">{asset.src.split("/").at(-1)} · {asset.width} × {asset.height}</p>
              {asset.publishedName !== null
                ? <a href={`/portfolio/${encodeURIComponent(asset.slug)}`} className="block text-sm font-medium text-blue-700 hover:underline">Published: {asset.publishedName}</a>
                : <p className="text-sm font-medium text-slate-600">No current published reference</p>}
            </div>
          </li>)}
        </ul>
      </>}
    </section>
  );
}
