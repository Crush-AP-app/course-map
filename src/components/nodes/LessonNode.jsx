import { Handle, Position } from '@xyflow/react'

export function LessonNode({ data, selected }) {
  const { lesson, color } = data

  return (
    <div
      className="rounded-lg border transition-all select-none"
      style={{
        width: 220,
        borderColor: lesson.addedToReview ? '#f59e0b' : '#e2e8f0',
        background: lesson.addedToReview ? '#fffbeb' : '#fff',
        boxShadow: selected
          ? `0 0 0 3px ${color}55`
          : lesson.addedToReview
          ? '0 1px 4px rgba(245,158,11,0.2)'
          : '0 1px 3px rgba(0,0,0,0.08)',
      }}
    >
      <div className="px-3 py-2.5">
        <div className="flex items-start gap-2">
          <div className="flex-1 text-xs leading-snug text-slate-700 font-medium">
            {lesson.name}
          </div>
          {lesson.addedToReview && (
            <span className="review-badge shrink-0 mt-0.5">review</span>
          )}
        </div>
        {lesson.notes && (
          <div className="mt-1.5 text-xs text-slate-400 italic leading-tight">
            {lesson.notes}
          </div>
        )}
      </div>
      <Handle type="target" position={Position.Top} id="top" style={{ background: color }} />
      <Handle type="source" position={Position.Bottom} id="bottom" style={{ background: color }} />
      <Handle type="source" position={Position.Right} id="right" style={{ background: color }} />
    </div>
  )
}
