import { Handle, Position } from '@xyflow/react'

export function ExpansionNode({ data, selected }) {
  const { expansion, color } = data

  return (
    <div
      className="rounded-md border transition-all select-none"
      style={{
        width: 200,
        borderColor: expansion.addedToReview ? '#f59e0b' : '#e2e8f0',
        background: expansion.addedToReview ? '#fffbeb' : '#f8fafc',
        boxShadow: selected ? `0 0 0 2px ${color}55` : '0 1px 2px rgba(0,0,0,0.06)',
        opacity: 0.92,
      }}
    >
      <div className="px-2.5 py-2">
        <div className="flex items-start gap-1.5">
          <div className="flex-1 text-xs leading-snug text-slate-500">
            {expansion.name}
          </div>
          {expansion.addedToReview && (
            <span className="review-badge shrink-0 mt-0.5">review</span>
          )}
        </div>
      </div>
      <Handle type="target" position={Position.Left} id="left" style={{ background: color }} />
    </div>
  )
}
