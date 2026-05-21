import { useState, useEffect } from 'react'

const SETTINGS_KEY = 'githubSyncSettings'

function loadSettings() {
  try {
    const s = localStorage.getItem(SETTINGS_KEY)
    if (s) return JSON.parse(s)
  } catch (_) {}
  return { owner: '', repo: '', branch: 'main', filePath: 'src/data/courseMap.json', token: '' }
}

export function GitHubSync({ dirty, onSave, onLoad }) {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState(loadSettings)
  const [sha, setSha] = useState(null)
  const [status, setStatus] = useState(null) // { type: 'success'|'error'|'loading', msg }

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [settings])

  const configured = settings.owner && settings.repo && settings.token

  async function handleLoad() {
    setStatus({ type: 'loading', msg: 'Loading from GitHub…' })
    try {
      const newSha = await onLoad(settings)
      setSha(newSha)
      setStatus({ type: 'success', msg: 'Loaded latest from GitHub' })
    } catch (e) {
      setStatus({ type: 'error', msg: e.message })
    }
    setTimeout(() => setStatus(null), 4000)
  }

  async function handleSave() {
    setStatus({ type: 'loading', msg: 'Saving to GitHub…' })
    try {
      const newSha = await onSave(settings, sha)
      setSha(newSha)
      setStatus({ type: 'success', msg: 'Saved to GitHub ✓' })
    } catch (e) {
      if (e.message.includes('409') || e.message.toLowerCase().includes('conflict') || e.message.toLowerCase().includes('sha')) {
        setStatus({ type: 'error', msg: 'Conflict — someone else saved. Click "Pull" to get latest, then re-apply your changes.' })
      } else {
        setStatus({ type: 'error', msg: e.message })
      }
    }
    setTimeout(() => setStatus(null), 6000)
  }

  return (
    <>
      <div className="flex items-center gap-2">
        {status && (
          <span
            className={`text-xs px-2 py-1 rounded ${
              status.type === 'success' ? 'bg-green-100 text-green-700' :
              status.type === 'error' ? 'bg-red-100 text-red-700' :
              'bg-slate-100 text-slate-500'
            }`}
          >
            {status.msg}
          </span>
        )}
        {configured && (
          <>
            <button
              onClick={handleLoad}
              className="text-xs border border-slate-300 rounded px-2.5 py-1 hover:bg-slate-50 text-slate-600"
              disabled={status?.type === 'loading'}
            >
              Pull
            </button>
            <button
              onClick={handleSave}
              className={`text-xs rounded px-2.5 py-1 font-semibold transition-colors ${
                dirty
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-400 cursor-default'
              }`}
              disabled={!dirty || status?.type === 'loading'}
            >
              Push
            </button>
          </>
        )}
        <button
          onClick={() => setOpen(true)}
          className="text-xs border border-slate-300 rounded px-2.5 py-1 hover:bg-slate-50 text-slate-600"
          title="GitHub sync settings"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-xl shadow-2xl p-6 w-96" onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-bold text-slate-800 mb-4">GitHub Sync Settings</h3>
            <p className="text-xs text-slate-500 mb-4">
              Connect to a GitHub repo to save edits with full history. Edits sync via git commits — if two people push simultaneously, the second push will fail with a conflict (pull first, then push again).
            </p>
            {[
              { key: 'owner', label: 'Owner (username or org)', placeholder: 'your-username' },
              { key: 'repo', label: 'Repository name', placeholder: 'physics-course-map' },
              { key: 'branch', label: 'Branch', placeholder: 'main' },
              { key: 'filePath', label: 'File path in repo', placeholder: 'src/data/courseMap.json' },
            ].map(({ key, label, placeholder }) => (
              <div key={key} className="mb-3">
                <label className="block text-xs font-semibold text-slate-500 mb-1">{label}</label>
                <input
                  type="text"
                  className="w-full text-sm border border-slate-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-400"
                  placeholder={placeholder}
                  value={settings[key]}
                  onChange={e => setSettings(s => ({ ...s, [key]: e.target.value }))}
                />
              </div>
            ))}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Personal Access Token{' '}
                <a
                  href="https://github.com/settings/tokens/new?scopes=repo&description=CourseMap"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-500 underline"
                >
                  (create one)
                </a>
              </label>
              <input
                type="password"
                className="w-full text-sm border border-slate-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-400"
                placeholder="ghp_…"
                value={settings.token}
                onChange={e => setSettings(s => ({ ...s, token: e.target.value }))}
              />
              <p className="text-xs text-slate-400 mt-1">Stored only in your browser's localStorage. Needs <code>repo</code> scope.</p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                className="text-sm px-4 py-1.5 border border-slate-200 rounded hover:bg-slate-50"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
