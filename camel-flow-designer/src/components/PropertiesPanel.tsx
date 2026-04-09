import { Node } from '@xyflow/react'
import { getComponentDef } from '../camelComponents'
import { CamelNodeData } from './CamelNode'

interface Props {
  node: Node | null
  onChange: (id: string, props: Record<string, string | number | boolean>) => void
  onDelete: (id: string) => void
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#1e293b', border: '1px solid #334155',
  borderRadius: 6, color: '#f1f5f9', padding: '6px 10px',
  fontSize: 12, outline: 'none', fontFamily: 'inherit',
}

export default function PropertiesPanel({ node, onChange, onDelete }: Props) {
  if (!node) return (
    <aside style={{
      width: 255, background: '#0f172a', borderLeft: '1px solid #1e293b',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#334155', fontSize: 12, flexDirection: 'column', gap: 8,
      padding: 20, textAlign: 'center',
    }}>
      <span style={{ fontSize: 28 }}>☰</span>
      <p>Select a node to edit properties</p>
    </aside>
  )

  const d = node.data as CamelNodeData
  const def = getComponentDef(d.type)
  if (!def) return null

  const update = (key: string, val: string | number | boolean) =>
    onChange(node.id, { ...d.properties, [key]: val })

  return (
    <aside style={{
      width: 255, background: '#0f172a', borderLeft: '1px solid #1e293b',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{
        padding: '12px 14px', borderBottom: '1px solid #1e293b',
        background: `linear-gradient(135deg, ${def.color}15, transparent)`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <span style={{ fontSize: 17 }}>{def.icon}</span>
          <span style={{ color: def.color, fontWeight: 700, fontSize: 14 }}>{def.label}</span>
        </div>
        <p style={{ color: '#475569', fontSize: 11, lineHeight: 1.4 }}>{def.description}</p>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {def.properties.length === 0 && (
          <p style={{ color: '#475569', fontSize: 12, textAlign: 'center', padding: '16px 0' }}>
            No configurable properties
          </p>
        )}
        {def.properties.map(prop => {
          const val = d.properties[prop.name] ?? prop.defaultValue ?? ''
          return (
            <div key={prop.name} style={{ marginBottom: 12 }}>
              <label style={{
                display: 'flex', alignItems: 'center', gap: 3,
                color: '#94a3b8', fontSize: 10, fontWeight: 700,
                marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5,
              }}>
                {prop.label}
                {prop.required && <span style={{ color: '#ef4444' }}>*</span>}
              </label>

              {prop.type === 'boolean' ? (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input type="checkbox" checked={Boolean(val)}
                    onChange={e => update(prop.name, e.target.checked)}
                    style={{ width: 15, height: 15, accentColor: def.color }} />
                  <span style={{ color: '#cbd5e1', fontSize: 12 }}>{Boolean(val) ? 'Enabled' : 'Disabled'}</span>
                </label>
              ) : prop.type === 'select' ? (
                <select value={String(val)} onChange={e => update(prop.name, e.target.value)}
                  style={{ ...inputStyle, cursor: 'pointer' }}>
                  {prop.options?.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : prop.type === 'textarea' ? (
                <textarea value={String(val)} onChange={e => update(prop.name, e.target.value)}
                  placeholder={prop.placeholder} rows={3}
                  style={{ ...inputStyle, resize: 'vertical', fontFamily: 'monospace' }} />
              ) : (
                <input
                  type={prop.type === 'number' ? 'number' : 'text'}
                  value={String(val)}
                  onChange={e => update(prop.name, prop.type === 'number' ? Number(e.target.value) : e.target.value)}
                  placeholder={prop.placeholder}
                  style={inputStyle}
                />
              )}
            </div>
          )
        })}
      </div>

      <div style={{ padding: 12, borderTop: '1px solid #1e293b' }}>
        <button onClick={() => onDelete(node.id)} style={{
          width: '100%', padding: '7px 0',
          background: '#ef444415', border: '1px solid #ef444433',
          borderRadius: 6, color: '#ef4444', fontSize: 12, fontWeight: 600, cursor: 'pointer',
        }}>
          Delete Node
        </button>
      </div>
    </aside>
  )
}
