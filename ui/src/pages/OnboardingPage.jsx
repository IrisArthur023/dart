import { useState } from 'react'
import { completeOnboarding, getPendingRole } from '../api/auth'

export default function OnboardingPage() {
  const role = getPendingRole()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const submit = (event) => {
    event.preventDefault()
    if (name.trim().length < 2) {
      setError('Enter a name with at least two characters.')
      return
    }
    if (!completeOnboarding(name)) {
      window.location.hash = '/sign-up'
      return
    }
    window.location.hash = '/'
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[var(--background)] p-4 text-[var(--text)]">
      <form className="window-3d w-full max-w-lg rounded-3xl p-7 sm:p-10" onSubmit={submit}>
        <a href="#/" className="inline-flex items-center gap-3 text-xl font-bold text-[var(--text)] no-underline">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#F4F2EE] p-1.5">
            <img src={`${import.meta.env.BASE_URL}surge-logo.svg`} alt="" className="h-6 w-6 object-contain" />
          </span>
          <span>Grove</span>
        </a>

        <p className="mt-7 text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent-text)]">
          Onboarding · {role || 'account type required'}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text)]">Make it yours</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Set up the display name for your {role || 'new'} workspace.
        </p>

        <label className="mt-6 block text-xs font-medium text-[var(--muted)]" htmlFor="display-name">
          Your name
        </label>
        <input
          id="display-name"
          className="input-recessed mt-2 w-full rounded-xl px-3.5 py-2.5 text-sm"
          autoComplete="name"
          placeholder="e.g. Ama Mensah"
          value={name}
          onChange={(event) => { setName(event.target.value); setError('') }}
          required
          minLength={2}
        />

        {error && <p className="mt-2 text-xs text-rose-300" role="alert">{error}</p>}
        <button className="btn-3d mt-5 w-full rounded-xl px-4 py-2.5 text-sm font-bold" type="submit">
          Finish setup
        </button>
      </form>
    </main>
  )
}
