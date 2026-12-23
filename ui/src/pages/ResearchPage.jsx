import { useEffect, useState } from 'react'
import { Search, Library } from 'lucide-react'
import SurgeShell from '../components/SurgeShell'
import ResearchChatbot from '../components/ResearchChatbot'
import { getAccount } from '../api/auth'
import { api } from '../api/endpoints'

export default function ResearchPage({ route }) {
  const account = getAccount()
  const [query, setQuery] = useState('')
  const [papers, setPapers] = useState([])

  const runSearch = async (q = '') => {
    const res = await api.study.searchResearch(q)
    setPapers(res.items || [])
  }

  useEffect(() => {
    runSearch('').catch(() => {})
  }, [])

  return (
    <SurgeShell route={route} account={account}>
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Student research</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">Research library</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Search curated papers and notes (<code className="text-[var(--accent-text)]">GET /api/v1/research?q=</code>) or ask the research assistant.
          </p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-5">
            <form
              onSubmit={(e) => { e.preventDefault(); runSearch(query) }}
              className="card-3d flex flex-wrap gap-2.5 rounded-2xl p-3.5"
            >
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by topic, keyword, or author (e.g. pollinators, regression)…"
                  className="input-recessed w-full rounded-xl py-2 pl-9 pr-3 text-sm"
                />
              </div>
              <button type="submit" className="btn-3d rounded-xl px-5 py-2 text-sm font-bold">Search</button>
            </form>

            <div className="grid gap-4">
              {papers.map((paper) => (
                <article key={paper.id} className="card-3d rounded-2xl p-5">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/20 text-[var(--accent-text)]">
                      <Library className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-semibold text-[var(--text)]">{paper.title}</h2>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">{paper.authors} · {paper.venue} ({paper.year})</p>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--text)]/85">{paper.summary}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {paper.tags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => { setQuery(tag); runSearch(tag) }}
                            className="rounded-full border border-[var(--border)]/20 bg-[var(--sidebar)] px-2.5 py-0.5 text-[11px] text-[var(--accent-text)] transition hover:border-[var(--accent)]/50 hover:text-[var(--text)]"
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
              {papers.length === 0 && (
                <div className="card-3d rounded-2xl p-8 text-center text-sm text-[var(--muted)]">
                  No papers matched "{query}". Try another keyword.
                </div>
              )}
            </div>
          </div>

          <ResearchChatbot papers={papers} query={query} />
        </div>
      </section>
    </SurgeShell>
  )
}
