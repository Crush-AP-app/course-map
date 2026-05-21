import { useState, useEffect, useRef, useCallback } from 'react'

const SETTINGS_KEY = 'githubSyncSettings'
const AUTH_KEY = 'githubAuth'

const CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID || ''
const PROXY_URL = (import.meta.env.VITE_OAUTH_PROXY_URL || '').replace(/\/$/, '')

const OWNER = 'Crush-AP-app'
const REPO = 'course-map'
const BRANCH = 'main'
const FILE_PATH = 'src/data/courseMap.json'

// ── Auth storage ────────────────────────────────────────────────────────────
function loadAuth() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null') } catch { return null }
}
function saveAuth(auth) {
  if (auth) localStorage.setItem(AUTH_KEY, JSON.stringify(auth))
  else localStorage.removeItem(AUTH_KEY)
}

// ── GitHub API helpers ───────────────────────────────────────────────────────
async function fetchUser(token) {
  const res = await fetch('https://api.github.com/user', {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json' },
  })
  if (!res.ok) return null
  return res.json()
}

// ── Device flow ──────────────────────────────────────────────────────────────
async function requestDeviceCode() {
  const res = await fetch(`${PROXY_URL}/device/code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, scope: 'repo' }),
  })
  if (!res.ok) throw new Error('Failed to start device flow')
  return res.json()
}

async function pollForToken(deviceCode, interval) {
  const res = await fetch(`${PROXY_URL}/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      device_code: deviceCode,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
    }),
  })
  if (!res.ok) throw new Error('Poll failed')
  return res.json()
}

// ── Device Flow Modal ────────────────────────────────────────────────────────
function DeviceFlowModal({ onSuccess, onClose }) {
  const [step, setStep] = useState('starting') // starting | waiting | error
  const [userCode, setUserCode] = useState('')
  const [verificationUri, setVerificationUri] = useState('')
  const [expiresAt, setExpiresAt] = useState(null)
  const [error, setError] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(0)
  const pollRef = useRef(null)
  const deviceCodeRef = useRef('')
  const intervalRef = useRef(5)
  const [copied, setCopied] = useState(false)

  const startFlow = useCallback(async () => {
    setStep('starting')
    setError('')
    try {
      const data = await requestDeviceCode()
      deviceCodeRef.current = data.device_code
      intervalRef.current = data.interval || 5
      setUserCode(data.user_code)
      setVerificationUri(data.verification_uri)
      setExpiresAt(Date.now() + data.expires_in * 1000)
      setSecondsLeft(data.expires_in)
      setStep('waiting')
    } catch (e) {
      setError(e.message)
      setStep('error')
    }
  }, [])

  useEffect(() => { startFlow() }, [startFlow])

  // Countdown timer
  useEffect(() => {
    if (step !== 'waiting') return
    const t = setInterval(() => {
      setSecondsLeft(s => {
        if (s <= 1) { clearInterval(t); return 0 }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [step])

  // Polling — recursive setTimeout so each poll waits for the previous to finish
  useEffect(() => {
    if (step !== 'waiting') return
    let cancelled = false

    async function poll() {
      if (cancelled || !deviceCodeRef.current) return
      try {
        const data = await pollForToken(deviceCodeRef.current)
        if (cancelled) return

        if (data.access_token) {
          // fetchUser is best-effort — don't let it block onSuccess
          const user = await fetchUser(data.access_token).catch(() => null)
          const auth = { token: data.access_token, login: user?.login ?? 'unknown', avatar: user?.avatar_url }
          saveAuth(auth)
          onSuccess(auth)
          return // done, stop polling
        }

        if (data.error === 'expired_token' || data.error === 'access_denied') {
          setError(data.error_description || data.error)
          setStep('error')
          return
        }

        if (data.error === 'slow_down') intervalRef.current += 5
        // authorization_pending → keep going
      } catch (e) {
        if (cancelled) return
        setError(e.message || 'Network error while polling')
        setStep('error')
        return
      }

      // Schedule next poll
      setTimeout(poll, intervalRef.current * 1000)
    }

    // First poll after one interval (GitHub requires this)
    const t = setTimeout(poll, intervalRef.current * 1000)
    return () => { cancelled = true; clearTimeout(t) }
  }, [step, onSuccess])

  function copyCode() {
    navigator.clipboard.writeText(userCode).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const mins = Math.floor(secondsLeft / 60)
  const secs = secondsLeft % 60

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-[420px] max-w-full" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-6">
          <svg viewBox="0 0 24 24" className="w-6 h-6 text-slate-800" fill="currentColor">
            <path d="M12 0C5.373 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.6.11.793-.26.793-.577v-2.165c-3.338.726-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 1.205.085 1.84 1.237 1.84 1.237 1.07 1.835 2.809 1.305 3.495.997.108-.775.418-1.305.762-1.605-2.665-.303-5.467-1.332-5.467-5.93 0-1.31.468-2.381 1.236-3.22-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.3 1.23A11.51 11.51 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.29-1.552 3.297-1.23 3.297-1.23.653 1.653.243 2.874.12 3.176.77.84 1.235 1.91 1.235 3.22 0 4.61-2.807 5.625-5.48 5.92.43.372.823 1.102.823 2.222v3.293c0 .32.192.694.8.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
          </svg>
          <h2 className="text-lg font-bold text-slate-800">Login with GitHub</h2>
        </div>

        {step === 'starting' && (
          <div className="text-center py-8 text-slate-500">Starting authorization…</div>
        )}

        {step === 'waiting' && (
          <>
            <p className="text-sm text-slate-600 mb-4">
              Copy this code, then open GitHub to authorize:
            </p>
            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 text-center bg-slate-50 border-2 border-slate-200 rounded-xl py-4 font-mono text-2xl font-bold tracking-widest text-slate-800 select-all">
                {userCode}
              </div>
              <button
                className="shrink-0 px-3 py-4 rounded-xl border border-slate-200 text-xs font-medium text-slate-500 hover:bg-slate-50"
                onClick={copyCode}
              >
                {copied ? '✓' : 'Copy'}
              </button>
            </div>
            <a
              href={verificationUri}
              target="_blank"
              rel="noreferrer"
              onClick={copyCode}
              className="block w-full text-center bg-slate-900 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl text-sm transition-colors mb-4"
            >
              Open GitHub to Authorize →
            </a>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Waiting for authorization…
              </span>
              <span>
                Expires in {mins}:{String(secs).padStart(2, '0')}
              </span>
            </div>
          </>
        )}

        {step === 'error' && (
          <div className="text-center py-4">
            <p className="text-sm text-red-500 mb-4">{error || 'Authorization expired or failed.'}</p>
            <button
              className="text-sm bg-slate-900 text-white px-5 py-2 rounded-lg hover:bg-slate-700"
              onClick={startFlow}
            >
              Try again
            </button>
          </div>
        )}

        <button
          className="mt-4 block w-full text-center text-xs text-slate-400 hover:text-slate-600"
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

// ── Main GitHubSync component ────────────────────────────────────────────────
export function GitHubSync({ dirty, onSave, onLoad }) {
  const [auth, setAuth] = useState(loadAuth)
  const [showLogin, setShowLogin] = useState(false)
  const [sha, setSha] = useState(null)
  const [status, setStatus] = useState(null) // { type, msg }

  const oauthReady = CLIENT_ID && PROXY_URL

  // Validate stored token on mount
  useEffect(() => {
    if (!auth?.token) return
    fetchUser(auth.token).then(user => {
      if (!user) {
        saveAuth(null)
        setAuth(null)
      } else if (user.login !== auth.login) {
        const next = { ...auth, login: user.login, avatar: user.avatar_url }
        saveAuth(next)
        setAuth(next)
      }
    })
  }, []) // eslint-disable-line

  function signOut() {
    saveAuth(null)
    setAuth(null)
  }

  function onLoginSuccess(newAuth) {
    saveAuth(newAuth)
    setAuth(newAuth)
    setShowLogin(false)
    setStatus({ type: 'success', msg: `Connected as @${newAuth.login}` })
    setTimeout(() => setStatus(null), 3000)
  }

  const getSettings = () => ({
    owner: OWNER, repo: REPO, branch: BRANCH, filePath: FILE_PATH,
    token: auth?.token,
  })

  async function handleLoad() {
    if (!auth?.token) return
    setStatus({ type: 'loading', msg: 'Pulling from GitHub…' })
    try {
      const newSha = await onLoad(getSettings())
      setSha(newSha)
      setStatus({ type: 'success', msg: 'Pulled latest changes' })
    } catch (e) {
      setStatus({ type: 'error', msg: e.message })
    }
    setTimeout(() => setStatus(null), 4000)
  }

  async function handleSave() {
    if (!auth?.token || !dirty) return
    setStatus({ type: 'loading', msg: 'Pushing to GitHub…' })
    try {
      const newSha = await onSave(getSettings(), sha)
      setSha(newSha)
      setStatus({ type: 'success', msg: 'Saved to GitHub ✓' })
    } catch (e) {
      const isConflict = e.message.includes('409') ||
        e.message.toLowerCase().includes('conflict') ||
        e.message.toLowerCase().includes('sha')
      setStatus({
        type: 'error',
        msg: isConflict
          ? 'Conflict — someone else saved first. Pull to get latest, then push again.'
          : e.message,
      })
    }
    setTimeout(() => setStatus(null), 6000)
  }

  return (
    <>
      <div className="flex items-center gap-2">
        {status && (
          <span className={`text-xs px-2 py-1 rounded max-w-xs truncate ${
            status.type === 'success' ? 'bg-green-100 text-green-700' :
            status.type === 'error' ? 'bg-red-100 text-red-700' :
            'bg-slate-100 text-slate-500'
          }`}>
            {status.msg}
          </span>
        )}

        {auth ? (
          <>
            <button
              onClick={handleLoad}
              className="text-xs border border-slate-300 rounded px-2.5 py-1 hover:bg-slate-50 text-slate-600 disabled:opacity-40"
              disabled={status?.type === 'loading'}
            >
              Pull
            </button>
            <button
              onClick={handleSave}
              disabled={!dirty || status?.type === 'loading'}
              className={`text-xs rounded px-2.5 py-1 font-semibold transition-colors ${
                dirty
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-400 cursor-default'
              }`}
            >
              Push
            </button>
            <div className="flex items-center gap-1.5 border border-slate-200 rounded px-2 py-1">
              {auth.avatar && (
                <img src={auth.avatar} alt="" className="w-4 h-4 rounded-full" />
              )}
              <span className="text-xs text-slate-600 font-medium">@{auth.login}</span>
              <button
                onClick={signOut}
                className="text-slate-300 hover:text-slate-500 ml-0.5"
                title="Sign out"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </>
        ) : oauthReady ? (
          <button
            onClick={() => setShowLogin(true)}
            className="flex items-center gap-1.5 text-xs bg-slate-900 hover:bg-slate-700 text-white rounded px-3 py-1.5 font-medium transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
              <path d="M12 0C5.373 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.6.11.793-.26.793-.577v-2.165c-3.338.726-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 1.205.085 1.84 1.237 1.84 1.237 1.07 1.835 2.809 1.305 3.495.997.108-.775.418-1.305.762-1.605-2.665-.303-5.467-1.332-5.467-5.93 0-1.31.468-2.381 1.236-3.22-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.3 1.23A11.51 11.51 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.29-1.552 3.297-1.23 3.297-1.23.653 1.653.243 2.874.12 3.176.77.84 1.235 1.91 1.235 3.22 0 4.61-2.807 5.625-5.48 5.92.43.372.823 1.102.823 2.222v3.293c0 .32.192.694.8.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
            </svg>
            Login with GitHub
          </button>
        ) : (
          <span className="text-xs text-slate-400 italic">OAuth not configured</span>
        )}
      </div>

      {showLogin && (
        <DeviceFlowModal onSuccess={onLoginSuccess} onClose={() => setShowLogin(false)} />
      )}
    </>
  )
}
