import { useEffect, useRef, useState } from 'react'
import { FileText, Upload, Trash2 } from 'lucide-react'
import { loadWorkspace, updateWorkspace } from '../../api/store'

const ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.png,.jpg,.jpeg'
const MAX_BYTES = 25 * 1024 * 1024

function formatSize(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

export default function DocumentsSection({ onSaved }) {
  const inputRef = useRef(null)
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    loadWorkspace()
      .then((ws) => {
        if (!active) return
        setDocs(ws.documents || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const pickFile = async (event) => {
    const file = event.target.files?.[0] || null
    event.target.value = ''
    if (!file) return
    setError('')
    if (file.size > MAX_BYTES) return setError('Files must be 25 MB or smaller.')

    try {
      let textPreview = null
      const isTextFile = file.type?.startsWith('text/') || /\.(txt|md|csv)$/i.test(file.name)
      if (isTextFile && file.size <= 64 * 1024 && typeof file.text === 'function') {
        textPreview = await file.text().catch(() => null)
      }
      const saved = {
        id: `doc-${Date.now()}`,
        name: file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        fileType: file.type || '',
        fileSize: file.size,
        textPreview,
        addedAt: new Date().toISOString(),
      }
      await updateWorkspace((ws) => {
        ws.documents = [saved, ...(ws.documents || [])]
        return ws
      })
      setDocs((prev) => [saved, ...prev])
      onSaved?.(`Saved "${saved.fileName}" metadata locally.`)
    } catch (err) {
      setError(err?.message || 'Could not add that document.')
    }
  }

  const remove = async (id) => {
    await updateWorkspace((ws) => {
      ws.documents = (ws.documents || []).filter((d) => d.id !== id)
      return ws
    })
    setDocs((prev) => prev.filter((d) => d.id !== id))
    onSaved?.('Document removed.')
  }

  return (
    <div className="card-3d max-w-2xl space-y-5 rounded-2xl p-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Documents</p>
        <h2 className="mt-1 text-xl font-semibold text-[var(--text)]">Your documents</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Keep slides, timetables, or notes organized together. Stored locally in your workspace.
        </p>
      </div>

      <div>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          onChange={pickFile}
          className="sr-only"
          aria-label="Upload a document"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border)]/35 bg-[var(--sidebar)] px-4 py-6 text-sm font-medium text-[var(--text)] transition hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10"
        >
          <Upload className="h-4 w-4 text-[var(--accent-text)]" />
          <span>Upload a document (PDF, Word, PowerPoint, images)</span>
        </button>
        <p className="mt-2 text-[11px] text-[var(--muted)]">Up to 25 MB per file.</p>
        {error && <p className="mt-1 text-xs text-rose-300" role="alert">{error}</p>}
      </div>

      <div className="border-t border-[var(--border)]/15 pt-4">
        <h3 className="mb-2 text-base font-semibold text-[var(--text)]">Saved</h3>
        {loading ? (
          <p className="text-xs text-[var(--muted)]">Loading…</p>
        ) : docs.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">No documents yet. Upload one above.</p>
        ) : (
          <ul className="space-y-2">
            {docs.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)]/12 bg-[var(--sidebar)] px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-4 w-4 shrink-0 text-[var(--accent-text)]" />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-[var(--text)]">{doc.fileName || doc.name}</p>
                    <p className="text-xs text-[var(--muted)]">{formatSize(doc.fileSize)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => remove(doc.id)}
                  aria-label={`Delete ${doc.fileName || doc.name}`}
                  className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-white/10 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
