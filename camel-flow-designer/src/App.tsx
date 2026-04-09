import { useCallback, useRef, useState } from 'react'
import {
  ReactFlow, Background, Controls, MiniMap,
  addEdge, useNodesState, useEdgesState,
  Connection, Edge, Node, ReactFlowProvider,
  ReactFlowInstance, MarkerType, BackgroundVariant,
  Panel,
} from '@xyflow/react'

import CamelNode, { CamelNodeData } from './components/CamelNode'
import Palette from './components/Palette'
import PropertiesPanel from './components/PropertiesPanel'
import { generateCode, highlight, Format } from './codeGen'
import { getComponentDef } from './camelComponents'

const nodeTypes = { camel: CamelNode }

const edgeDefaults = {
  type: 'smoothstep' as const, animated: true,
  style: { stroke: '#334155', strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: '#334155' },
}

let uid = 10

const initNodes: Node[] = [
  { id: 'n1', type: 'camel', position: { x: 60, y: 180 }, data: { type: 'timer', properties: { timerName: 'tick', period: 3000 } } as CamelNodeData },
  { id: 'n2', type: 'camel', position: { x: 300, y: 180 }, data: { type: 'setBody', properties: { expression: 'Hello from Camel!', expressionLanguage: 'constant' } } as CamelNodeData },
  { id: 'n3', type: 'camel', position: { x: 545, y: 90 }, data: { type: 'log', properties: { message: '${body}', loggingLevel: 'INFO' } } as CamelNodeData },
  { id: 'n4', type: 'camel', position: { x: 545, y: 270 }, data: { type: 'to', properties: { uri: 'direct:processed' } } as CamelNodeData },
]
const initEdges: Edge[] = [
  { id: 'e1', source: 'n1', target: 'n2', ...edgeDefaults },
  { id: 'e2', source: 'n2', target: 'n3', ...edgeDefaults },
  { id: 'e3', source: 'n2', target: 'n4', ...edgeDefaults },
]

export default function App() {
  return <ReactFlowProvider><Designer /></ReactFlowProvider>
}

function Designer() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initEdges)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [tab, setTab] = useState<'designer' | 'code'>('designer')
  const [format, setFormat] = useState<Format>('xml')
  const [copied, setCopied] = useState(false)
  const [dragType, setDragType] = useState<string | null>(null)
  const rfRef = useRef<ReactFlowInstance | null>(null)

  const selectedNode = nodes.find(n => n.id === selectedId) ?? null

  const onConnect = useCallback((c: Connection) =>
    setEdges(eds => addEdge({ ...c, ...edgeDefaults, id: `e${Date.now()}` }, eds)), [setEdges])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (!dragType || !rfRef.current) return
    const bounds = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const pos = rfRef.current.screenToFlowPosition({ x: e.clientX - bounds.left, y: e.clientY - bounds.top })
    const def = getComponentDef(dragType)
    if (!def) return
    const defaultProps: Record<string, string | number | boolean> = {}
    def.properties.forEach(p => { if (p.defaultValue !== undefined) defaultProps[p.name] = p.defaultValue })
    const id = `n${uid++}`
    setNodes(nds => [...nds, {
      id, type: 'camel', position: pos,
      data: { type: dragType, properties: defaultProps } as CamelNodeData,
    }])
    setSelectedId(id)
    setDragType(null)
  }, [dragType, setNodes])

  const onDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' }, [])
  const onNodeClick = useCallback((_: React.MouseEvent, n: Node) => setSelectedId(n.id), [])
  const onPaneClick = useCallback(() => setSelectedId(null), [])

  const onPropsChange = useCallback((id: string, props: Record<string, string | number | boolean>) =>
    setNodes(nds => nds.map(n => n.id === id ? { ...n, data: { ...n.data, properties: props } } : n)), [setNodes])

  const onDelete = useCallback((id: string) => {
    setNodes(nds => nds.filter(n => n.id !== id))
    setEdges(eds => eds.filter(e => e.source !== id && e.target !== id))
    setSelectedId(null)
  }, [setNodes, setEdges])

  const onClear = () => {
    if (!confirm('Clear the canvas?')) return
    setNodes([]); setEdges([]); setSelectedId(null)
  }

  const onAutoLayout = () => {
    const COLS = 3, GX = 260, GY = 140
    setNodes(nds => nds.map((n, i) => ({
      ...n, position: { x: 60 + (i % COLS) * GX, y: 60 + Math.floor(i / COLS) * GY }
    })))
    setTimeout(() => rfRef.current?.fitView({ padding: 0.2 }), 50)
  }

  const copyCode = () => {
    const code = generateCode(nodes, edges, format)
    navigator.clipboard.writeText(code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })
  }

  const code = generateCode(nodes, edges, format)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#0a1120' }}>
      {/* ── Header ── */}
      <header style={{
        height: 50, background: '#0f172a', borderBottom: '1px solid #1e293b',
        display: 'flex', alignItems: 'center', padding: '0 16px', gap: 12, flexShrink: 0,
      }}>
        <span style={{ fontSize: 22 }}>🐪</span>
        <div style={{ marginRight: 4 }}>
          <div style={{ color: '#f1f5f9', fontWeight: 800, fontSize: 14, lineHeight: 1.1 }}>Camel Flow Designer</div>
          <div style={{ color: '#475569', fontSize: 10 }}>Apache Camel Visual Route Builder</div>
        </div>
        <div style={{ width: 1, height: 26, background: '#1e293b', marginRight: 4 }} />

        {/* Tabs */}
        {(['designer', 'code'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '4px 14px', borderRadius: 6,
            border: `1px solid ${tab === t ? '#3b82f6' : 'transparent'}`,
            background: tab === t ? '#3b82f611' : 'transparent',
            color: tab === t ? '#3b82f6' : '#64748b',
            fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}>{t === 'designer' ? '⬛ Designer' : '</> Code'}</button>
        ))}

        {/* Stats */}
        <div style={{ marginLeft: 8, display: 'flex', gap: 14 }}>
          {[['◉', 'Nodes', nodes.length, '#3b82f6'], ['⟶', 'Edges', edges.length, '#8b5cf6']].map(([icon, label, val, color]) => (
            <div key={String(label)} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ color: color as string, fontSize: 12 }}>{icon}</span>
              <span style={{ color: '#94a3b8', fontSize: 11 }}>{label}:</span>
              <span style={{ color: '#f1f5f9', fontSize: 11, fontWeight: 700 }}>{val}</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          {tab === 'code' && (
            <>
              {(['xml', 'yaml', 'java'] as Format[]).map(f => (
                <button key={f} onClick={() => setFormat(f)} style={{
                  padding: '4px 11px', borderRadius: 6,
                  border: `1px solid ${format === f ? '#3b82f6' : '#334155'}`,
                  background: format === f ? '#3b82f611' : 'transparent',
                  color: format === f ? '#3b82f6' : '#64748b',
                  fontSize: 11, fontWeight: 700, cursor: 'pointer', textTransform: 'uppercase',
                }}>{f}</button>
              ))}
              <button onClick={copyCode} style={{
                padding: '4px 12px', borderRadius: 6,
                border: `1px solid ${copied ? '#10b98155' : '#334155'}`,
                background: copied ? '#10b98115' : 'transparent',
                color: copied ? '#10b981' : '#94a3b8',
                fontSize: 12, cursor: 'pointer',
              }}>{copied ? '✓ Copied' : 'Copy'}</button>
            </>
          )}
          <button onClick={onAutoLayout} title="Auto-layout" style={toolBtnStyle}>⊞</button>
          <button onClick={onClear} title="Clear canvas" style={{ ...toolBtnStyle, color: '#ef4444', border: '1px solid #ef444433' }}>🗑</button>
        </div>
      </header>

      {/* ── Body ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <Palette onDragStart={setDragType} />

        {/* Center */}
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          {tab === 'designer' ? (
            <ReactFlow
              nodes={nodes} edges={edges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onDrop={onDrop}
              onDragOver={onDragOver}
              onNodeClick={onNodeClick}
              onPaneClick={onPaneClick}
              onInit={i => (rfRef.current = i)}
              defaultEdgeOptions={edgeDefaults}
              fitView
              deleteKeyCode="Delete"
              style={{ background: '#0a1120' }}
            >
              <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#1e293b" />
              <Controls style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 8 }} />
              <MiniMap
                nodeColor={n => getComponentDef((n.data as CamelNodeData).type)?.color ?? '#334155'}
                style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 8 }}
              />
              {nodes.length === 0 && (
                <Panel position="top-center" style={{ pointerEvents: 'none', textAlign: 'center', marginTop: 80 }}>
                  <div style={{ fontSize: 48, marginBottom: 10 }}>🐪</div>
                  <p style={{ color: '#334155', fontSize: 15, fontWeight: 600 }}>Drop Camel components here</p>
                  <p style={{ color: '#1e293b', fontSize: 12, marginTop: 4 }}>Drag from the palette on the left</p>
                </Panel>
              )}
            </ReactFlow>
          ) : (
            /* Code view */
            <div style={{ height: '100%', background: '#080f1c', display: 'flex', flexDirection: 'column' }}>
              <pre style={{
                flex: 1, overflowY: 'auto', margin: 0, padding: 20,
                fontFamily: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
                fontSize: 12, lineHeight: 1.7, color: '#e2e8f0',
              }}>
                <code dangerouslySetInnerHTML={{ __html: highlight(code, format) }} />
              </pre>
            </div>
          )}
        </div>

        {/* Right: Properties */}
        {tab === 'designer' && (
          <PropertiesPanel node={selectedNode} onChange={onPropsChange} onDelete={onDelete} />
        )}
      </div>
    </div>
  )
}

const toolBtnStyle: React.CSSProperties = {
  padding: '5px 10px', borderRadius: 6, border: '1px solid #334155',
  background: 'transparent', color: '#94a3b8', fontSize: 13, cursor: 'pointer',
}
