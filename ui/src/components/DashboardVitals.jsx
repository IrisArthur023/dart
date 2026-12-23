import { CloudSun, FileText, ExternalLink, Droplets, Wind } from 'lucide-react'
import DashboardCalendar from './DashboardCalendar'

const sampleDocuments = [
  { name: 'Field survey observations', type: 'Spreadsheet', provider: 'Google Drive', icon: 'G' },
  { name: 'Product launch brief', type: 'Document', provider: 'OneDrive', icon: 'O' },
]

export default function DashboardVitals({ events, projects, issues }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
      <div className="min-w-0">
        <DashboardCalendar events={events} projects={projects} issues={issues} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
        <section aria-labelledby="dashboard-weather-title" className="dashboard-prism rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Sample report</p>
              <h3 id="dashboard-weather-title" className="mt-1 text-lg font-semibold text-[var(--text)]">Weather</h3>
              <p className="text-xs text-[var(--muted)]">Accra, Ghana</p>
            </div>
            <CloudSun className="h-8 w-8 text-amber-200" aria-hidden="true" />
          </div>
          <div className="mt-4 flex items-end gap-3">
            <span className="text-4xl font-semibold leading-none text-[var(--text)]">28°</span>
            <span className="pb-0.5 text-sm text-[var(--muted)]">Partly cloudy</span>
          </div>
          <div className="mt-4 flex gap-5 border-t border-[var(--border)]/20 pt-3 text-xs text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5"><Droplets className="h-3.5 w-3.5 text-sky-300" /> 62%</span>
            <span className="inline-flex items-center gap-1.5"><Wind className="h-3.5 w-3.5 text-[var(--accent-text)]" /> 12 km/h</span>
            <span>H: 31° L: 24°</span>
          </div>
        </section>

        <section aria-labelledby="dashboard-documents-title" className="dashboard-prism rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">Sample files</p>
              <h3 id="dashboard-documents-title" className="mt-1 text-lg font-semibold text-[var(--text)]">Documents</h3>
            </div>
            <FileText className="h-5 w-5 text-[var(--accent-text)]" aria-hidden="true" />
          </div>
          <ul className="mt-3 space-y-2.5">
            {sampleDocuments.map((document) => (
              <li key={document.provider} className="flex items-center gap-3 rounded-xl border border-[var(--border)]/15 bg-[var(--surface)]/65 p-3">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold ${
                  document.provider === 'Google Drive' ? 'bg-[#4285F4]/15 text-[#8AB4F8]' : 'bg-[#0078D4]/15 text-[#74B9F7]'
                }`}>
                  {document.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[var(--text)]">{document.name}</p>
                  <p className="text-[11px] text-[var(--muted)]">{document.provider} · {document.type}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-3 border-t border-[var(--border)]/20 pt-3">
            <a href="https://drive.google.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] no-underline hover:underline">
              Google Drive <ExternalLink className="h-3 w-3" />
            </a>
            <a href="https://onedrive.live.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] no-underline hover:underline">
              OneDrive <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </section>
      </div>
    </div>
  )
}
