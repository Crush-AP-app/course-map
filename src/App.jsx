import { useState } from 'react'
import { CourseGraph } from './components/CourseGraph'
import { EditPanel } from './components/EditPanel'
import { GitHubSync } from './components/GitHubSync'
import { useCourseMap } from './hooks/useCourseMap'

export default function App() {
  const {
    data,
    dirty,
    updateProgram,
    updateLesson,
    updateExpansion,
    addLesson,
    deleteLesson,
    addExpansion,
    deleteExpansion,
    loadFromGitHub,
    saveToGitHub,
    resetToDefault,
  } = useCourseMap()

  const [selectedNode, setSelectedNode] = useState(null)

  const actions = {
    updateProgram,
    updateLesson,
    updateExpansion,
    addLesson,
    deleteLesson,
    addExpansion,
    deleteExpansion,
  }

  const reviewCount = data.programs.reduce(
    (sum, p) => sum + p.lessons.filter(l => l.addedToReview).length +
      p.lessons.reduce((s, l) => s + l.expansions.filter(e => e.addedToReview).length, 0),
    0
  )

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <header className="flex items-center justify-between px-5 py-2.5 bg-white border-b border-slate-200 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-base font-bold text-slate-800">Physics Unit 1 — Course Map</h1>
          <span className="text-xs text-slate-400">Click a program to expand its lessons · Click any node to edit</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">
            <span className="review-badge mr-1">{reviewCount}</span>
            items flagged for review
          </span>
          {dirty && (
            <span className="text-xs text-amber-600 font-medium">● Unsaved local changes</span>
          )}
          <GitHubSync
            dirty={dirty}
            onLoad={loadFromGitHub}
            onSave={saveToGitHub}
          />
          <button
            className="text-xs text-slate-400 hover:text-red-400 border border-slate-200 rounded px-2 py-1"
            onClick={() => {
              if (window.confirm('Reset to original course map data? This will discard local changes.')) {
                resetToDefault()
                setSelectedNode(null)
              }
            }}
          >
            Reset
          </button>
        </div>
      </header>

      {/* Legend */}
      <div className="flex items-center gap-4 px-5 py-1.5 bg-white border-b border-slate-100 text-xs text-slate-500 shrink-0">
        <span className="font-medium text-slate-600">Sections:</span>
        {data.sections.map(s => (
          <span key={s.id} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm inline-block" style={{ background: s.color }} />
            {s.label || 'Core'}
          </span>
        ))}
        <span className="ml-4 flex items-center gap-1.5">
          <span className="review-badge">review</span>
          Added to Review
        </span>
        <span className="flex items-center gap-1.5">
          <svg className="w-5 h-3" viewBox="0 0 20 8">
            <line x1="0" y1="4" x2="20" y2="4" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4,3" />
          </svg>
          Expansion
        </span>
      </div>

      {/* Main area */}
      <div className="flex flex-1 min-h-0">
        <div className="flex-1 min-w-0">
          <CourseGraph
            data={data}
            onSelectNode={setSelectedNode}
          />
        </div>
        {selectedNode && (
          <EditPanel
            selectedNode={selectedNode}
            data={data}
            actions={actions}
            onClose={() => setSelectedNode(null)}
          />
        )}
      </div>
    </div>
  )
}
