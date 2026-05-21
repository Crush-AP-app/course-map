import { Handle, Position } from '@xyflow/react'

export function ProgramNode({ data, selected }) {
  const { program, section, color, isExpanded, number } = data
  const reviewCount = program.lessons.filter(l => l.addedToReview).length
  const totalLessons = program.lessons.length

  return (
    <div
      className="rounded-xl border-2 transition-all select-none"
      style={{
        width: 180,
        borderColor: isExpanded ? color : '#d1d5db',
        background: isExpanded ? color : '#fff',
        boxShadow: selected ? `0 0 0 3px ${color}55` : '0 1px 4px rgba(0,0,0,0.1)',
      }}
    >
      {section?.label && (
        <div
          className="text-center text-white text-xs font-semibold py-0.5 rounded-t-lg"
          style={{ background: color, opacity: 0.85 }}
        >
          {section.label}
        </div>
      )}
      <div className="px-3 py-2">
        <div
          className="text-xs font-bold mb-0.5"
          style={{ color: isExpanded ? 'rgba(255,255,255,0.75)' : '#9ca3af' }}
        >
          Program {number}
        </div>
        <div
          className="text-sm font-semibold leading-snug"
          style={{ color: isExpanded ? '#fff' : '#1e293b' }}
        >
          {program.name}
        </div>
        {totalLessons > 0 && (
          <div
            className="mt-1.5 text-xs"
            style={{ color: isExpanded ? 'rgba(255,255,255,0.7)' : '#64748b' }}
          >
            {totalLessons} lessons
            {reviewCount > 0 && (
              <span className="ml-1.5 review-badge">
                {reviewCount} review
              </span>
            )}
          </div>
        )}
      </div>
      <Handle type="target" position={Position.Left} id="left" style={{ background: color }} />
      <Handle type="source" position={Position.Right} id="right" style={{ background: color }} />
      <Handle type="source" position={Position.Bottom} id="bottom" style={{ background: color }} />
    </div>
  )
}
