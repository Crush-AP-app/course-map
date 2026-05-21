import { useCallback, useMemo, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { ProgramNode } from './nodes/ProgramNode'
import { LessonNode } from './nodes/LessonNode'
import { ExpansionNode } from './nodes/ExpansionNode'
import { buildGraph } from '../utils/layout'

const nodeTypes = {
  program: ProgramNode,
  lesson: LessonNode,
  expansion: ExpansionNode,
}

function Flow({ data, onSelectNode }) {
  const [expandedProgramId, setExpandedProgramId] = useState(null)

  const { nodes: layoutNodes, edges: layoutEdges } = useMemo(
    () => buildGraph(data, expandedProgramId),
    [data, expandedProgramId]
  )

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutEdges)

  // Sync layout when data or expandedProgram changes
  useMemo(() => {
    const { nodes: n, edges: e } = buildGraph(data, expandedProgramId)
    setNodes(n)
    setEdges(e)
  }, [data, expandedProgramId]) // eslint-disable-line

  const onNodeClick = useCallback((event, node) => {
    if (node.type === 'program') {
      setExpandedProgramId(prev => (prev === node.id ? null : node.id))
      onSelectNode({ type: 'program', id: node.id, data: node.data })
    } else if (node.type === 'lesson') {
      onSelectNode({ type: 'lesson', id: node.id, data: node.data })
    } else if (node.type === 'expansion') {
      onSelectNode({ type: 'expansion', id: node.id, data: node.data })
    }
  }, [onSelectNode])

  const onPaneClick = useCallback(() => {
    onSelectNode(null)
  }, [onSelectNode])

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      onPaneClick={onPaneClick}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.15 }}
      minZoom={0.2}
      maxZoom={2}
      nodesDraggable={false}
      nodesConnectable={false}
      deleteKeyCode={null}
    >
      <Background color="#e2e8f0" gap={20} />
      <Controls showInteractive={false} />
      <MiniMap
        nodeColor={node => {
          if (node.data?.color) return node.data.color + '88'
          return '#94a3b8'
        }}
        maskColor="rgba(255,255,255,0.7)"
        style={{ borderRadius: 8 }}
      />
    </ReactFlow>
  )
}

export function CourseGraph({ data, onSelectNode }) {
  return (
    <ReactFlowProvider>
      <Flow data={data} onSelectNode={onSelectNode} />
    </ReactFlowProvider>
  )
}
