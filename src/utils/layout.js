const PROG_W = 180
const PROG_H = 72
const PROG_GAP = 60
const PROG_SPACING = PROG_W + PROG_GAP

const LESSON_W = 220
const LESSON_H = 68
const LESSON_GAP_Y = 24

const EXP_W = 200
const EXP_H = 56
const EXP_GAP_Y = 12
const EXP_OFFSET_X = 260

// Returns { nodes, edges } for React Flow
export function buildGraph(data, expandedProgramId, sectionColorMap) {
  const nodes = []
  const edges = []

  const programs = data.programs
  const sections = data.sections

  // ── Program row ─────────────────────────────────────────────────
  programs.forEach((program, idx) => {
    const px = idx * PROG_SPACING
    const py = 0
    const section = sections.find(s => s.programIds.includes(program.id))
    const color = section?.color ?? '#6b7280'

    nodes.push({
      id: program.id,
      type: 'program',
      position: { x: px, y: py },
      data: {
        program,
        section,
        color,
        isExpanded: program.id === expandedProgramId,
        number: idx + 1,
      },
    })

    if (idx > 0) {
      const prevId = programs[idx - 1].id
      edges.push({
        id: `prog-${prevId}-${program.id}`,
        source: prevId,
        target: program.id,
        sourceHandle: 'right',
        targetHandle: 'left',
        type: 'smoothstep',
        style: { stroke: '#94a3b8', strokeWidth: 2 },
        animated: false,
      })
    }
  })

  // ── Lessons for expanded program ─────────────────────────────────
  if (!expandedProgramId) return { nodes, edges }

  const progIdx = programs.findIndex(p => p.id === expandedProgramId)
  if (progIdx === -1) return { nodes, edges }

  const program = programs[progIdx]
  const px = progIdx * PROG_SPACING
  const section = sections.find(s => s.programIds.includes(program.id))
  const color = section?.color ?? '#6b7280'

  // Center lessons under the program node
  const lessonX = px + PROG_W / 2 - LESSON_W / 2
  let cursorY = PROG_H + 60

  program.lessons.forEach((lesson, lIdx) => {
    const ly = cursorY
    const numExp = lesson.expansions.length

    nodes.push({
      id: lesson.id,
      type: 'lesson',
      position: { x: lessonX, y: ly },
      data: { lesson, programId: program.id, color },
    })

    // Program → first lesson, or lesson → lesson
    const sourceId = lIdx === 0 ? program.id : program.lessons[lIdx - 1].id
    const sourceHandle = lIdx === 0 ? 'bottom' : 'bottom'
    edges.push({
      id: `les-${sourceId}-${lesson.id}`,
      source: sourceId,
      target: lesson.id,
      sourceHandle,
      targetHandle: 'top',
      type: 'smoothstep',
      style: { stroke: color, strokeWidth: 2, opacity: 0.7 },
    })

    // Expansions to the right
    lesson.expansions.forEach((exp, eIdx) => {
      const ey = ly + eIdx * (EXP_H + EXP_GAP_Y)
      nodes.push({
        id: exp.id,
        type: 'expansion',
        position: { x: lessonX + EXP_OFFSET_X, y: ey },
        data: { expansion: exp, lessonId: lesson.id, programId: program.id, color },
      })
      edges.push({
        id: `exp-${lesson.id}-${exp.id}`,
        source: lesson.id,
        target: exp.id,
        sourceHandle: 'right',
        targetHandle: 'left',
        type: 'smoothstep',
        style: { stroke: color, strokeWidth: 1.5, strokeDasharray: '5,4', opacity: 0.7 },
      })
    })

    const blockHeight = Math.max(
      LESSON_H,
      numExp > 0 ? numExp * (EXP_H + EXP_GAP_Y) - EXP_GAP_Y : 0
    )
    cursorY += blockHeight + LESSON_GAP_Y
  })

  return { nodes, edges }
}
