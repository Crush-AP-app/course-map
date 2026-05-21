import { useState, useEffect } from 'react'

function Field({ label, value, onChange, multiline = false }) {
  return (
    <div className="mb-3">
      <label className="block text-xs font-semibold text-slate-500 mb-1">{label}</label>
      {multiline ? (
        <textarea
          className="w-full text-sm border border-slate-200 rounded px-2 py-1.5 resize-none focus:outline-none focus:ring-1 focus:ring-blue-400"
          rows={3}
          value={value}
          onChange={e => onChange(e.target.value)}
        />
      ) : (
        <input
          className="w-full text-sm border border-slate-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-400"
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
        />
      )}
    </div>
  )
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer mb-3">
      <div
        className="relative w-9 h-5 rounded-full transition-colors"
        style={{ background: checked ? '#f59e0b' : '#d1d5db' }}
      >
        <div
          className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform"
          style={{ transform: checked ? 'translateX(18px)' : 'translateX(2px)' }}
        />
        <input type="checkbox" className="sr-only" checked={checked} onChange={e => onChange(e.target.checked)} />
      </div>
      <span className="text-xs font-medium text-slate-600">{label}</span>
    </label>
  )
}

function ExpansionItem({ exp, programId, lessonId, onUpdate, onDelete }) {
  return (
    <div className="border border-slate-200 rounded p-2 mb-2 bg-slate-50">
      <Field
        label="Expansion name"
        value={exp.name}
        onChange={v => onUpdate(programId, lessonId, exp.id, { name: v })}
      />
      <Toggle
        label="Added to Review"
        checked={exp.addedToReview}
        onChange={v => onUpdate(programId, lessonId, exp.id, { addedToReview: v })}
      />
      <button
        className="text-xs text-red-400 hover:text-red-600"
        onClick={() => onDelete(programId, lessonId, exp.id)}
      >
        Delete expansion
      </button>
    </div>
  )
}

function LessonItem({ lesson, programId, onUpdate, onDelete, onAddExpansion, onUpdateExpansion, onDeleteExpansion }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-slate-200 rounded mb-2 overflow-hidden">
      <div
        className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-slate-50"
        onClick={() => setOpen(o => !o)}
      >
        <span className="text-xs flex-1 font-medium text-slate-700 truncate">{lesson.name}</span>
        {lesson.addedToReview && <span className="review-badge">review</span>}
        <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
      {open && (
        <div className="px-3 py-2 border-t border-slate-100 bg-white">
          <Field
            label="Lesson name"
            value={lesson.name}
            onChange={v => onUpdate(programId, lesson.id, { name: v })}
            multiline
          />
          <Field
            label="Notes (internal)"
            value={lesson.notes || ''}
            onChange={v => onUpdate(programId, lesson.id, { notes: v })}
            multiline
          />
          <Toggle
            label="Added to Review"
            checked={lesson.addedToReview}
            onChange={v => onUpdate(programId, lesson.id, { addedToReview: v })}
          />
          {lesson.expansions.length > 0 && (
            <div className="mt-2">
              <div className="text-xs font-semibold text-slate-400 mb-1">Expansions</div>
              {lesson.expansions.map(exp => (
                <ExpansionItem
                  key={exp.id}
                  exp={exp}
                  programId={programId}
                  lessonId={lesson.id}
                  onUpdate={onUpdateExpansion}
                  onDelete={onDeleteExpansion}
                />
              ))}
            </div>
          )}
          <div className="flex gap-2 mt-2 flex-wrap">
            <button
              className="text-xs text-blue-500 hover:text-blue-700 border border-blue-200 rounded px-2 py-0.5"
              onClick={() => onAddExpansion(programId, lesson.id)}
            >
              + Expansion
            </button>
            <button
              className="text-xs text-red-400 hover:text-red-600"
              onClick={() => onDelete(programId, lesson.id)}
            >
              Delete lesson
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function EditPanel({ selectedNode, data, actions, onClose }) {
  if (!selectedNode) return null

  const { type, id } = selectedNode

  if (type === 'program') {
    const program = data.programs.find(p => p.id === id)
    if (!program) return null
    return (
      <PanelShell title={`Program ${data.programs.indexOf(program) + 1}: ${program.name}`} onClose={onClose}>
        <Field
          label="Program name"
          value={program.name}
          onChange={v => actions.updateProgram(program.id, { name: v })}
        />
        <div className="mt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Lessons ({program.lessons.length})</span>
            <button
              className="text-xs text-blue-500 hover:text-blue-700 border border-blue-200 rounded px-2 py-0.5"
              onClick={() => actions.addLesson(program.id)}
            >
              + Lesson
            </button>
          </div>
          {program.lessons.map(lesson => (
            <LessonItem
              key={lesson.id}
              lesson={lesson}
              programId={program.id}
              onUpdate={actions.updateLesson}
              onDelete={actions.deleteLesson}
              onAddExpansion={actions.addExpansion}
              onUpdateExpansion={actions.updateExpansion}
              onDeleteExpansion={actions.deleteExpansion}
            />
          ))}
        </div>
      </PanelShell>
    )
  }

  if (type === 'lesson') {
    const { programId } = selectedNode.data
    const program = data.programs.find(p => p.id === programId)
    const lesson = program?.lessons.find(l => l.id === id)
    if (!lesson) return null
    return (
      <PanelShell title="Edit Lesson" onClose={onClose}>
        <Field
          label="Lesson name"
          value={lesson.name}
          onChange={v => actions.updateLesson(programId, lesson.id, { name: v })}
          multiline
        />
        <Field
          label="Notes (internal)"
          value={lesson.notes || ''}
          onChange={v => actions.updateLesson(programId, lesson.id, { notes: v })}
          multiline
        />
        <Toggle
          label="Added to Review"
          checked={lesson.addedToReview}
          onChange={v => actions.updateLesson(programId, lesson.id, { addedToReview: v })}
        />
        <div className="mt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Expansions ({lesson.expansions.length})</span>
            <button
              className="text-xs text-blue-500 hover:text-blue-700 border border-blue-200 rounded px-2 py-0.5"
              onClick={() => actions.addExpansion(programId, lesson.id)}
            >
              + Expansion
            </button>
          </div>
          {lesson.expansions.map(exp => (
            <ExpansionItem
              key={exp.id}
              exp={exp}
              programId={programId}
              lessonId={lesson.id}
              onUpdate={actions.updateExpansion}
              onDelete={actions.deleteExpansion}
            />
          ))}
        </div>
      </PanelShell>
    )
  }

  if (type === 'expansion') {
    const { programId, lessonId } = selectedNode.data
    const program = data.programs.find(p => p.id === programId)
    const lesson = program?.lessons.find(l => l.id === lessonId)
    const expansion = lesson?.expansions.find(e => e.id === id)
    if (!expansion) return null
    return (
      <PanelShell title="Edit Expansion" onClose={onClose}>
        <Field
          label="Expansion name"
          value={expansion.name}
          onChange={v => actions.updateExpansion(programId, lessonId, expansion.id, { name: v })}
          multiline
        />
        <Toggle
          label="Added to Review"
          checked={expansion.addedToReview}
          onChange={v => actions.updateExpansion(programId, lessonId, expansion.id, { addedToReview: v })}
        />
        <button
          className="text-xs text-red-400 hover:text-red-600 mt-2"
          onClick={() => {
            actions.deleteExpansion(programId, lessonId, expansion.id)
            onClose()
          }}
        >
          Delete expansion
        </button>
      </PanelShell>
    )
  }

  return null
}

function PanelShell({ title, onClose, children }) {
  return (
    <div className="w-80 h-full flex flex-col bg-white border-l border-slate-200 shadow-xl">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-bold text-slate-700 leading-tight">{title}</h2>
        <button
          className="text-slate-400 hover:text-slate-600 p-1"
          onClick={onClose}
          aria-label="Close"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>
    </div>
  )
}
