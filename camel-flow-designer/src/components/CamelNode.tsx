import { memo } from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { getComponentDef } from '../camelComponents'

export interface CamelNodeData extends Record<string, unknown> {
  type: string
  properties: Record<string, string | number | boolean>
}

const handleStyle = {
  width: 10, height: 10, borderRadius: '50%',
  border: '2px solid #475569', background: '#0f172a',
}

function CamelNode({ data, selected }: NodeProps) {
  const d = data as CamelNodeData
  const def = getComponentDef(d.type)
  if (!def) return null
  const p = d.properties
  const isSource = def.category === 'source'
  const isSink = d.type === 'to' || d.type === 'log'

  const subtitle = (() => {
    if (d.type === 'from' || d.type === 'to') return p.uri as string
    if (d.type === 'log') return (p.message || p.loggingLevel) as string
    if (d.type === 'timer') return p.timerName ? `${p.timerName} · ${p.period ?? 5000}ms` : ''
    if (d.type === 'file') return p.directoryName as string
    if (d.type === 'kafka') return p.topic as string
    if (d.type === 'jms') return p.destinationName as string
    if (d.type === 'rest') return `${String(p.method ?? 'GET').toUpperCase()} ${p.path ?? ''}`
    if (d.type === 'when' || d.type === 'filter') return p.expression as string
    if (d.type === 'setHeader') return p.headerName as string
    if (d.type === 'process' || d.type === 'bean') return p.ref as string
    if (d.type === 'onException') return p.exception as string
    if (d.type === 'deadLetter') return p.deadLetterUri as string
    return ''
  })()

  return (
    <div style={{
      background: selected ? '#1e293b' : '#162032',
      border: `2px solid ${selected ? def.color : '#334155'}`,
      borderRadius: 10,
      minWidth: 160, maxWidth: 220,
      boxShadow: selected
        ? `0 0 0 3px ${def.color}40, 0 4px 24px rgba(0,0,0,0.5)`
        : '0 2px 12px rgba(0,0,0,0.4)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        background: `linear-gradient(135deg, ${def.color}22, ${def.color}0a)`,
        borderBottom: `1px solid ${def.color}33`,
        padding: '8px 12px',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ fontSize: 15 }}>{def.icon}</span>
        <span style={{ color: def.color, fontWeight: 700, fontSize: 12, letterSpacing: 0.3 }}>
          {def.label}
        </span>
      </div>

      {/* Subtitle */}
      {subtitle ? (
        <div style={{
          padding: '5px 12px 7px',
          color: '#94a3b8', fontSize: 10.5,
          fontFamily: 'monospace',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }} title={subtitle}>{subtitle}</div>
      ) : <div style={{ paddingBottom: 4 }} />}

      {!isSource && <Handle type="target" position={Position.Left} style={{ ...handleStyle, left: -6 }} />}
      {!isSink && <Handle type="source" position={Position.Right} style={{ ...handleStyle, right: -6 }} />}
    </div>
  )
}

export default memo(CamelNode)
