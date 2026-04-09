import { useState } from 'react'
import { CAMEL_COMPONENTS, CATEGORIES, CamelCategory } from '../camelComponents'

interface PaletteProps {
  onDragStart: (type: string) => void
}

export default function Palette({ onDragStart }: PaletteProps) {
  const [search, setSearch] = useState('')
  const [collapsed, setCollapsed] = useState<Set<CamelCategory>>(new Set())

  const toggle = (cat: CamelCategory) =>
    setCollapsed(prev => { const s = new Set(prev); s.has(cat) ? s.delete(cat) : s.add(cat); return s })

  const filtered = search.trim()
    ? CAMEL_COMPONENTS.filter(c =>
        c.label.toLowerCase().includes(search.toLowerCase()) ||
        c.description.toLowerCase().includes(search.toLowerCase()))
    : null

  return (
    <aside style={{
      width: 215, minWidth: 215, background: '#0f172a',
      borderRight: '1px solid #1e293b',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{ padding: '12px 12px 10px', borderBottom: '1px solid #1e293b' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <span style={{ fontSize: 20 }}>🐪</span>
          <div>
            <div style={{ color: '#f1f5f9', fontWeight: 800, fontSize: 13 }}>Components</div>
            <div style={{ color: '#475569', fontSize: 10 }}>Apache Camel</div>
          </div>
        </div>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search…"
          style={{
            width: '100%', background: '#1e293b', border: '1px solid #334155',
            borderRadius: 6, color: '#f1f5f9', padding: '6px 10px',
            fontSize: 12, outline: 'none',
          }}
        />
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
        {filtered ? (
          filtered.length === 0
            ? <p style={{ color: '#475569', textAlign: 'center', padding: 20, fontSize: 12 }}>No results</p>
            : filtered.map(c => <DragItem key={c.type} comp={c} onDragStart={onDragStart} />)
        ) : CATEGORIES.map(cat => {
          const items = CAMEL_COMPONENTS.filter(c => c.category === cat.id)
          const open = !collapsed.has(cat.id)
          return (
            <div key={cat.id}>
              <button onClick={() => toggle(cat.id)} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 4,
                background: 'transparent', border: 'none',
                color: '#64748b', fontSize: 10, fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: 1,
                padding: '8px 12px 4px', cursor: 'pointer',
              }}>
                {cat.label}
                <span style={{ marginLeft: 'auto' }}>{open ? '▾' : '▸'}</span>
              </button>
              {open && items.map(c => <DragItem key={c.type} comp={c} onDragStart={onDragStart} />)}
            </div>
          )
        })}
      </div>

      <div style={{ padding: '8px 12px', borderTop: '1px solid #1e293b', color: '#334155', fontSize: 10 }}>
        Drag components onto the canvas
      </div>
    </aside>
  )
}

function DragItem({ comp, onDragStart }: { comp: typeof CAMEL_COMPONENTS[0]; onDragStart: (t: string) => void }) {
  return (
    <div
      draggable
      onDragStart={() => onDragStart(comp.type)}
      title={comp.description}
      style={{
        display: 'flex', alignItems: 'center', gap: 9,
        padding: '6px 12px', cursor: 'grab', userSelect: 'none',
        borderRadius: 6, margin: '1px 5px', transition: 'background 0.1s',
      }}
      onMouseEnter={e => (e.currentTarget.style.background = '#1e293b')}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
    >
      <span style={{
        width: 26, height: 26, borderRadius: 6, flexShrink: 0,
        background: `${comp.color}22`, border: `1px solid ${comp.color}44`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12,
      }}>{comp.icon}</span>
      <span style={{ color: '#e2e8f0', fontSize: 12, fontWeight: 500 }}>{comp.label}</span>
    </div>
  )
}
