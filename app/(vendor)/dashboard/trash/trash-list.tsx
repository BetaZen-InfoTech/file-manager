'use client';

import { useState } from 'react';

type F = { _id: string; originalName: string; sizeBytes: number; deletedAt: string; trashedPath?: string | null };

export default function TrashList({ initial }: { initial: F[] }) {
  const [items, setItems] = useState<F[]>(initial);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const allSelected = items.length > 0 && sel.size === items.length;

  function toggle(id: string) {
    setSel((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function deleteForever(files: F[]) {
    const what = files.length === 1 ? `"${files[0].originalName}"` : `${files.length} files`;
    if (!confirm(`Permanently delete ${what}? This CANNOT be undone.`)) return;
    return run(files.map((f) => f._id), 'Deleting', 'deleted', (id) => fetch(`/api/v1/files/${id}?permanent=true`, { method: 'DELETE' }));
  }

  // One at a time: files from the same deleted folder must share the folder the
  // first restore recreates, not race to create duplicates.
  function restore(ids: string[]) {
    return run(ids, 'Restoring', 'restored', (id) => fetch(`/api/v1/files/${id}/restore`, { method: 'POST' }));
  }

  async function run(ids: string[], verb: string, past: string, req: (id: string) => Promise<Response>) {
    setError(null);
    const ok = new Set<string>();
    let lastError = '';
    for (let i = 0; i < ids.length; i++) {
      setBusy(`${verb} ${i + 1}/${ids.length}…`);
      try {
        const res = await req(ids[i]);
        if (res.ok) ok.add(ids[i]);
        else lastError = (await res.json().catch(() => null))?.error?.message || `HTTP ${res.status}`;
      } catch {
        lastError = 'network error';
      }
    }
    setItems((p) => p.filter((f) => !ok.has(f._id)));
    setSel((s) => new Set([...s].filter((id) => !ok.has(id))));
    setBusy(null);
    if (ok.size < ids.length) setError(`${ids.length - ok.size} of ${ids.length} file(s) could not be ${past}: ${lastError}`);
  }

  return (
    <div className="space-y-3">
      {(sel.size > 0 || busy) && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2 text-xs">
          <span className="text-accent">{busy || `${sel.size} selected`}</span>
          <button className="btn-secondary px-2 py-1 text-[11px]" disabled={!!busy || !sel.size} onClick={() => restore([...sel])}>
            Restore selected
          </button>
          <button className="btn-danger px-2 py-1 text-[11px]" disabled={!!busy || !sel.size} onClick={() => deleteForever(items.filter((f) => sel.has(f._id)))}>
            Delete forever
          </button>
          <button className="px-2 py-1 text-[11px] text-gray-400 hover:text-white" disabled={!!busy} onClick={() => setSel(new Set())}>
            Clear
          </button>
        </div>
      )}
      {error && <div className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="w-8">
                <input
                  type="checkbox"
                  title="Select all"
                  aria-label="Select all"
                  checked={allSelected}
                  disabled={!items.length || !!busy}
                  onChange={() => setSel(allSelected ? new Set() : new Set(items.map((f) => f._id)))}
                />
              </th>
              <th>Name</th>
              <th>Size</th>
              <th>Deleted</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((f) => (
              <tr key={f._id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Select ${f.originalName}`}
                    checked={sel.has(f._id)}
                    disabled={!!busy}
                    onChange={() => toggle(f._id)}
                  />
                </td>
                <td className="font-medium">
                  {f.originalName}
                  {f.trashedPath && <div className="text-[10px] font-normal text-gray-500">from {f.trashedPath}</div>}
                </td>
                <td className="font-mono text-xs">{(f.sizeBytes / 1024).toFixed(1)} KB</td>
                <td className="font-mono text-xs">
                  {new Date(f.deletedAt).toISOString().slice(0, 19).replace('T', ' ')}
                </td>
                <td>
                  <button className="text-xs text-accent hover:underline" disabled={!!busy} onClick={() => restore([f._id])}>
                    Restore
                  </button>
                  <button className="ml-4 text-xs text-danger hover:underline" disabled={!!busy} onClick={() => deleteForever([f])}>
                    Delete forever
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-sm text-gray-500">
                  Trash is empty.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
