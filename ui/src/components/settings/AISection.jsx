import { useState } from 'react'
import { Cpu } from 'lucide-react'

const STORAGE_KEY = 'grove.ai.provider'

export default function AISection({ onSaved }) {
  const [provider, setProvider] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) || 'gemini' } catch { return 'gemini' }
  })
  const [apiKey, setApiKey] = useState('')

  const handleSave = (event) => {
    event.preventDefault()
    try { localStorage.setItem(STORAGE_KEY, provider) } catch { /* ignore */ }
    setApiKey('')
    onSaved?.(`Preferred AI provider set to ${provider === 'gemini' ? 'Google Gemini' : 'OpenAI'}. Key input is not stored until backend encryption is wired.`)
  }

  return (
    <form onSubmit={handleSave} className="card-3d max-w-2xl space-y-4 rounded-2xl p-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">AI access</p>
        <h2 className="mt-1 text-xl font-semibold text-[var(--text)]">Your own API key</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Grove uses shared AI capacity by default. You can optionally choose a provider for your own key once the backend is connected.
        </p>
      </div>

      <label className="grid gap-1.5 text-xs text-[var(--muted)]">
        Provider
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
          className="input-recessed rounded-xl px-3.5 py-2 text-sm"
        >
          <option value="gemini">Google Gemini</option>
          <option value="openai">OpenAI</option>
        </select>
      </label>

      <label className="grid gap-1.5 text-xs text-[var(--muted)]">
        API key <span className="text-[11px] opacity-75">(optional · preview only)</span>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="sk-… or AI…"
          autoComplete="off"
          className="input-recessed rounded-xl px-3.5 py-2 text-sm"
        />
      </label>

      <p className="flex items-start gap-2 rounded-xl border border-[var(--border)]/15 bg-[var(--sidebar)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
        <Cpu className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" />
        <span>
          Leave blank to use Grove&rsquo;s shared capacity. Raw keys entered here are cleared on save and never logged in local preview mode.
        </span>
      </p>

      <button type="submit" className="btn-3d rounded-xl px-5 py-2 text-xs font-bold">
        Save preference
      </button>
    </form>
  )
}
