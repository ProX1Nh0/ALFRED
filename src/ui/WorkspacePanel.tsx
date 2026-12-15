import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BRIDGE_HTTP_URL } from '../config'

type Root = { id: string; label: string }
type Entry = { name: string; path: string; kind: 'directory' | 'file'; size?: number; readable?: boolean }

const panelStyle: React.CSSProperties = {
  position: 'fixed', top: '11vh', left: 'clamp(18px, 6vw, 92px)',
  width: 'min(560px, calc(100vw - 36px))', maxHeight: 'min(78vh, 760px)',
  display: 'flex', flexDirection: 'column', overflow: 'hidden',
  color: '#dff8ff', background: 'linear-gradient(155deg, rgba(4,20,29,.97), rgba(1,7,13,.98))',
  border: '1px solid color-mix(in srgb, var(--accent) 48%, transparent)',
  boxShadow: '0 0 42px color-mix(in srgb, var(--accent) 13%, transparent), 0 24px 80px rgba(0,0,0,.65)',
  backdropFilter: 'blur(18px)', pointerEvents: 'auto', zIndex: 80,
}

export function WorkspacePanel() {
  const [open, setOpen] = useState(false)
  const [roots, setRoots] = useState<Root[]>([])
  const [root, setRoot] = useState('workspace')
  const [path, setPath] = useState('')
  const [entries, setEntries] = useState<Entry[]>([])
  const [file, setFile] = useState<{ path: string; content: string } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function request<T>(url: string): Promise<T> {
    const response = await fetch(`${BRIDGE_HTTP_URL}${url}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || `Erro HTTP ${response.status}`)
    return data as T
  }

  async function loadRoots() {
    setBusy(true); setError('')
    try {
      const data = await request<{ roots: Root[] }>('/workspace/roots')
      setRoots(data.roots)
      if (data.roots.length && !data.roots.some((item) => item.id === root)) setRoot(data.roots[0].id)
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível consultar as pastas.') }
    finally { setBusy(false) }
  }

  async function loadEntries(nextPath = path, nextRoot = root) {
    setBusy(true); setError(''); setFile(null)
    try {
      const data = await request<{ entries: Entry[] }>(`/workspace/list?root=${encodeURIComponent(nextRoot)}&path=${encodeURIComponent(nextPath)}`)
      setEntries(data.entries); setPath(nextPath); setRoot(nextRoot)
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao listar arquivos.') }
    finally { setBusy(false) }
  }

  async function openFile(entry: Entry) {
    setBusy(true); setError('')
    try {
      const data = await request<{ path: string; content: string }>(`/workspace/read?root=${encodeURIComponent(root)}&path=${encodeURIComponent(entry.path)}`)
      setFile(data)
    } catch (e) { setError(e instanceof Error ? e.message : 'Falha ao ler arquivo.') }
    finally { setBusy(false) }
  }

  useEffect(() => { if (open) void loadRoots() }, [open])
  useEffect(() => { if (open && roots.length) void loadEntries('', roots[0].id) }, [open, roots.length])

  const parts = path ? path.split('/') : []
  const goTo = (index: number) => void loadEntries(parts.slice(0, index).join('/'))
  return <>
    <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
      style={{ position: 'absolute', left: 'clamp(18px, 6vw, 92px)', bottom: 36, zIndex: 13, pointerEvents: 'auto', padding: '7px 10px', color: 'var(--accent)', background: 'rgba(1,6,12,.82)', border: '1px solid color-mix(in srgb, var(--accent) 38%, transparent)', font: '9px "JetBrains Mono", monospace', letterSpacing: '.16em', cursor: 'pointer' }}>
      {open ? 'FECHAR ARQUIVOS' : 'ARQUIVOS  /  CÓDIGO'}
    </button>
    <AnimatePresence>
      {open && <motion.section role="dialog" aria-label="Explorador de arquivos" style={panelStyle}
        initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }}>
        <header style={{ padding: 18, borderBottom: '1px solid rgba(0,229,255,.18)' }}>
          <div style={{ color: 'var(--accent)', font: '9px "JetBrains Mono", monospace', letterSpacing: '.18em' }}>KAUÃ ENTERPRISES / WORKSPACE</div>
          <h2 style={{ margin: '7px 0', fontSize: 18, fontWeight: 400, letterSpacing: '.12em' }}>EXPLORADOR DE ARQUIVOS</h2>
          <p style={{ margin: 0, color: 'rgba(220,245,255,.55)', fontSize: 11 }}>Somente leitura · pastas autorizadas · arquivos de texto até 1 MB.</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <select value={root} onChange={(e) => void loadEntries('', e.target.value)} style={{ flex: 1, minWidth: 0, color: '#dff8ff', background: '#071722', border: '1px solid rgba(0,229,255,.25)', padding: 7 }}>
              {roots.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <button onClick={() => void loadEntries('')} style={{ color: 'var(--accent)', background: 'transparent', border: '1px solid rgba(0,229,255,.25)', padding: '6px 10px' }}>RAIZ</button>
            <button onClick={() => setOpen(false)} aria-label="Fechar" style={{ color: 'var(--accent)', background: 'transparent', border: '1px solid rgba(0,229,255,.25)', padding: '6px 10px' }}>✕</button>
          </div>
          <div style={{ marginTop: 10, font: '10px "JetBrains Mono", monospace', color: 'rgba(220,245,255,.65)' }}>
            <button onClick={() => goTo(0)} style={{ color: 'var(--accent)', background: 'none', border: 0, cursor: 'pointer' }}> / </button>
            {parts.map((part, i) => <button key={i} onClick={() => goTo(i + 1)} style={{ color: 'var(--accent)', background: 'none', border: 0, cursor: 'pointer' }}>{part} / </button>)}
          </div>
        </header>
        {error && <p style={{ color: '#ffb18f', padding: '0 18px' }}>{error}</p>}
        {busy && <p style={{ padding: '0 18px', color: 'var(--accent)', fontSize: 11 }}>Consultando pasta...</p>}
        <div style={{ overflow: 'auto', padding: 12, minHeight: 100 }}>
          {file ? <>
            <button onClick={() => setFile(null)} style={{ color: 'var(--accent)', background: 'none', border: '1px solid rgba(0,229,255,.25)', padding: 7, cursor: 'pointer' }}>← VOLTAR À LISTA</button>
            <div style={{ margin: '12px 0', color: 'var(--accent)', font: '10px "JetBrains Mono", monospace' }}>{file.path}</div>
            <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: '#d9efff', background: 'rgba(0,0,0,.3)', padding: 12, fontSize: 11, lineHeight: 1.55 }}>{file.content}</pre>
          </> : entries.map((entry) => <button key={entry.path} disabled={entry.kind === 'file' && !entry.readable}
            onClick={() => entry.kind === 'directory' ? void loadEntries(entry.path) : void openFile(entry)}
            style={{ display: 'flex', justifyContent: 'space-between', width: '100%', padding: '10px 8px', color: entry.readable || entry.kind === 'directory' ? '#dff8ff' : 'rgba(220,245,255,.3)', background: 'transparent', border: 0, borderBottom: '1px solid rgba(0,229,255,.09)', textAlign: 'left', cursor: entry.readable || entry.kind === 'directory' ? 'pointer' : 'not-allowed' }}>
            <span>{entry.kind === 'directory' ? '▸ ' : '▤ '}{entry.name}</span>
            <span style={{ color: 'rgba(220,245,255,.4)', font: '9px "JetBrains Mono", monospace' }}>{entry.kind === 'directory' ? 'PASTA' : entry.readable ? `${Math.ceil((entry.size || 0) / 1024)} KB · LER` : 'BLOQUEADO'}</span>
          </button>)}
          {!busy && !file && !entries.length && <p style={{ color: 'rgba(220,245,255,.5)', fontSize: 12 }}>Pasta vazia. Autorize uma pasta de projeto para começar.</p>}
        </div>
      </motion.section>}
    </AnimatePresence>
  </>
}
