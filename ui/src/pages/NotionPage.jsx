import { useCallback, useEffect, useState } from 'react'
import { FileText, Download, Upload, Link2, Unlink } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import { getAccount } from '../api/auth'
import { api } from '../api/endpoints'
import { loadWorkspace } from '../api/store'

export default function NotionPage({ route }) {
  const account = getAccount()
  const [notion, setNotion] = useState({ connected: false, workspaceName: '', lastSyncedAt: null, syncedNotes: [] })
  const [workspaceName, setWorkspaceName] = useState('My Notion Workspace')

  const load = useCallback(async () => {
    const ws = await loadWorkspace()
    setNotion(ws.integrations?.notion || { connected: false, workspaceName: '', lastSyncedAt: null, syncedNotes: [] })
  }, [])

  useEffect(() => {
    load().catch(() => {})
  }, [load])

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Integrations</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">Notion integration</h1>
          <p className="mt-1 text-sm text-zinc-400">Import lecture/project pages and export notes. Uses the `/api/v1/integrations/notion` contract.</p>
        </div>

        <div className="card-3d rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/15 bg-white/10 text-white">
                <FileText className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-white">{notion.connected ? notion.workspaceName : 'Notion not connected'}</h2>
                <p className="text-xs text-zinc-400">
                  {notion.connected
                    ? `Last synced ${notion.lastSyncedAt ? new Date(notion.lastSyncedAt).toLocaleString() : 'recently'}`
                    : 'Connect a workspace to test import & export flows locally.'}
                </p>
              </div>
            </div>
            {notion.connected ? (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={async () => { await api.notion.importPages(); await load() }} className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium">
                  <Download className="h-3.5 w-3.5" /> Import pages
                </button>
                <button type="button" onClick={async () => { await api.notion.exportNote('latest', 'Grove Project Notes'); await load() }} className="btn-3d inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold">
                  <Upload className="h-3.5 w-3.5" /> Export note
                </button>
                <button type="button" onClick={async () => { await api.notion.disconnect(); await load() }} className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-rose-200">
                  <Unlink className="h-3.5 w-3.5" /> Disconnect
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <input value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} className="input-recessed rounded-xl px-3 py-2 text-sm" />
                <button type="button" onClick={async () => { await api.notion.connect(workspaceName); await load() }} className="btn-3d inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold">
                  <Link2 className="h-4 w-4" /> Connect Notion
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="card-3d rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">Sync history</h3>
          <ul className="mt-3 space-y-2">
            {(notion.syncedNotes || []).map((item) => (
              <li key={item.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-4 py-2.5 text-sm">
                <span className="text-white">{item.title}</span>
                <span className="text-xs text-zinc-400 capitalize">{item.direction} · {new Date(item.at).toLocaleTimeString()}</span>
              </li>
            ))}
            {(notion.syncedNotes || []).length === 0 && (
              <li className="text-sm text-zinc-400">No pages synced yet.</li>
            )}
          </ul>
        </div>
      </section>
    </SurgeShell>
  )
}
