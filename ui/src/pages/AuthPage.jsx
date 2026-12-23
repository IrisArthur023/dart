import { useState } from 'react'
import { Eye, EyeOff, GraduationCap, Briefcase, Globe2, Code2 } from 'lucide-react'
import { beginSignUp, completeOnboarding, signInWithGoogleStub, updateAccount } from '../api/auth'

export default function AuthPage({ mode }) {
  const signup = mode === 'sign-up'
  const [role, setRole] = useState('student')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const handleOAuth = (provider) => {
    signInWithGoogleStub(role)
    updateAccount({ provider: `${provider}-placeholder` })
    window.location.hash = '/'
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')

    if (signup) {
      if (!firstName.trim()) {
        setError('Please enter your first name.')
        return
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.')
        return
      }
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim()
      beginSignUp(role)
      completeOnboarding(fullName)
      if (email.trim()) updateAccount({ email: email.trim() })
      window.location.hash = '/'
      return
    }

    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.')
      return
    }
    signInWithGoogleStub(role)
    updateAccount({ email: email.trim() })
    window.location.hash = '/'
  }

  const steps = signup
    ? [
        { num: 1, label: 'Sign up your account', active: true },
        { num: 2, label: 'Set up your workspace', active: false },
        { num: 3, label: 'Set up your profile', active: false },
      ]
    : [
        { num: 1, label: 'Log in to your account', active: true },
        { num: 2, label: 'Choose your workspace', active: false },
        { num: 3, label: 'Resume your focus', active: false },
      ]

  return (
    <main className="grid min-h-screen bg-[var(--background)] p-3 text-[var(--text)] lg:grid-cols-[1.08fr_1fr] lg:p-4">
      {/* Left gradient hero panel */}
      <section
        aria-label="Onboarding overview"
        className="relative hidden flex-col items-center justify-end overflow-hidden rounded-3xl border border-[var(--border)]/18 px-10 pb-14 pt-20 lg:flex"
        style={{
          background:
            'radial-gradient(120% 75% at 50% -10%, color-mix(in srgb, var(--accent) 55%, var(--text)) 0%, var(--accent) 28%, color-mix(in srgb, var(--accent) 45%, var(--background)) 54%, var(--sidebar) 78%, var(--background) 100%)',
        }}
      >
        <div className="w-full max-w-sm text-center">
          <div className="mb-5 inline-flex items-center gap-2.5 text-lg font-semibold text-white">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#F4F2EE] p-1">
              <img src={`${import.meta.env.BASE_URL}surge-logo.svg`} alt="" className="h-5 w-5 object-contain" />
            </span>
            <span>Grove</span>
          </div>

          <h2 className="text-3xl font-semibold tracking-tight text-white">
            {signup ? 'Get Started with Us' : 'Welcome Back'}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-300/90">
            {signup
              ? 'Complete these easy steps to register your account.'
              : 'Sign in to jump back into your projects and study flow.'}
          </p>

          <div className="mt-8 space-y-3 text-left">
            {steps.map((step) => (
              <div
                key={step.num}
                className={`flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-sm font-medium transition ${
                  step.active
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'bg-[#17171d]/90 text-zinc-400 border border-white/[0.06]'
                }`}
              >
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    step.active
                      ? 'bg-zinc-950 text-white'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {step.num}
                </span>
                <span>{step.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Right form panel */}
      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 text-center">
            <div className="mb-4 inline-flex items-center gap-2 text-base font-semibold text-[var(--text)] lg:hidden">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#F4F2EE] p-1">
                <img src={`${import.meta.env.BASE_URL}surge-logo.svg`} alt="" className="h-4 w-4 object-contain" />
              </span>
              <span>Grove</span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-white">
              {signup ? 'Sign Up Account' : 'Log In Account'}
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              {signup
                ? 'Enter your personal data to create your account.'
                : 'Enter your email and password to access your account.'}
            </p>
          </div>

          {/* OAuth Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleOAuth('google')}
              className="flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-transparent px-4 py-2.5 text-sm font-medium text-white transition hover:border-zinc-700 hover:bg-zinc-900"
            >
              <Globe2 className="h-4 w-4" aria-hidden="true" />
              <span>Google</span>
            </button>
            <button
              type="button"
              onClick={() => handleOAuth('github')}
              className="flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-transparent px-4 py-2.5 text-sm font-medium text-white transition hover:border-zinc-700 hover:bg-zinc-900"
            >
              <Code2 className="h-4 w-4" aria-hidden="true" />
              <span>Github</span>
            </button>
          </div>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3 text-xs text-zinc-500">
            <div className="h-px flex-1 bg-zinc-800/90" />
            <span>Or</span>
            <div className="h-px flex-1 bg-zinc-800/90" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Workspace role selector */}
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--border)]/20 bg-[var(--sidebar)] p-1">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
                  role === 'student'
                    ? 'bg-[var(--surface)] text-[var(--text)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('workplace')}
                className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition ${
                  role === 'workplace'
                    ? 'bg-[var(--surface)] text-[var(--text)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <Briefcase className="h-3.5 w-3.5" />
                <span>Workplace</span>
              </button>
            </div>

            {signup && (
              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1.5 text-xs font-medium text-zinc-200">
                  First Name
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="eg. John"
                    required
                    className="rounded-lg border border-transparent bg-[#1a1a1f] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[var(--focus)] focus:outline-none"
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-medium text-zinc-200">
                  Last Name
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="eg. Francisco"
                    className="rounded-lg border border-transparent bg-[#1a1a1f] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[var(--focus)] focus:outline-none"
                  />
                </label>
              </div>
            )}

            <label className="grid gap-1.5 text-xs font-medium text-zinc-200">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="eg. johnfrans@gmail.com"
                autoComplete="email"
                required
                className="rounded-lg border border-transparent bg-[#1a1a1f] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[var(--focus)] focus:outline-none"
              />
            </label>

            <div>
              <label className="grid gap-1.5 text-xs font-medium text-zinc-200">
                Password
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete={signup ? 'new-password' : 'current-password'}
                    required
                    className="w-full rounded-lg border border-transparent bg-[#1a1a1f] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-zinc-500 focus:border-[var(--focus)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                  >
                    {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                </div>
              </label>
              {signup && (
                <p className="mt-1.5 text-xs text-zinc-500">Must be at least 8 characters.</p>
              )}
            </div>

            {error && (
              <p className="text-xs text-rose-400" role="alert">{error}</p>
            )}

            <button
              type="submit"
              className="mt-2 w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
            >
              {signup ? 'Sign Up' : 'Log In'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-zinc-400">
            {signup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <a
              href={`#/${signup ? 'sign-in' : 'sign-up'}`}
              className="font-semibold text-white hover:underline"
            >
              {signup ? 'Log in' : 'Sign up'}
            </a>
          </p>
        </div>
      </section>
    </main>
  )
}
