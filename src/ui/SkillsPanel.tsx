import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BRIDGE_HTTP_URL } from '../config'

type Skill = {
  id: string
  name: string
  category: string
  connection: string[]
  risk: string
  approval: string
  needs: string[]
  enabled: boolean
  status: string
}

type SkillsResponse = {
  version?: number
  skills?: Skill[]
  connectionTypes?: string[]
}

const categoryNames: Record<string, string> = {
  creation: 'CRIAÇÃO',
  files: 'ARQUIVOS',
  development: 'DESENVOLVIMENTO',
  web: 'INTERNET',
  device: 'DISPOSITIVO',
  vision: 'VISÃO COMPUTACIONAL',
  'connected-services': 'SERVIÇOS CONECTADOS',
}

const connectionNames: Record<string, string> = {
  mcp: 'MCP',
  rest: 'REST',
  openapi: 'OPENAPI',
  oauth2: 'OAUTH 2.0',
  webhook: 'WEBHOOK',
  browser: 'NAVEGADOR',
  'device-companion': 'COMPANHEIRO LOCAL',
}

const riskNames: Record<string, string> = {
  'external-generation': 'GERAÇÃO EXTERNA',
  'private-data': 'DADOS PRIVADOS',
  'external-read': 'LEITURA EXTERNA',
  'device-control': 'CONTROLE DO DISPOSITIVO',
  'sensitive-sensor': 'SENSOR SENSÍVEL',
  'physical-world': 'MUNDO FÍSICO',
  'external-write': 'ALTERAÇÃO EXTERNA',
}

const approvalNames: Record<string, string> = {
  'per-request': 'A CADA SOLICITAÇÃO',
  'per-folder': 'POR PASTA AUTORIZADA',
  'per-session': 'POR SESSÃO',
  'per-action': 'A CADA AÇÃO',
}

const panelStyle: React.CSSProperties = {
  position: 'fixed',
  top: '50%',
  right: 'clamp(18px, 6vw, 92px)',
  transform: 'translateY(-50%)',
  width: 'min(510px, calc(100vw - 36px))',
  maxHeight: 'min(78vh, 760px)',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  color: '#dff8ff',
  background: 'linear-gradient(155deg, rgba(4, 20, 29, .97), rgba(1, 7, 13, .98))',
  border: '1px solid color-mix(in srgb, var(--accent) 48%, transparent)',
  boxShadow: '0 0 42px color-mix(in srgb, var(--accent) 13%, transparent), 0 24px 80px rgba(0,0,0,.65)',
  backdropFilter: 'blur(18px)',
  pointerEvents: 'auto',
  zIndex: 80,
  textTransform: 'none',
  letterSpacing: 'normal',
}

const smallLabel: React.CSSProperties = {
  fontFamily: '"JetBrains Mono", monospace',
  fontSize: 9,
  letterSpacing: '.18em',
  color: 'var(--accent)',
}

export function SkillsPanel() {
  const [open, setOpen] = useState(false)
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadSkills = async (signal?: AbortSignal) => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${BRIDGE_HTTP_URL}/skills`, {
        signal: signal ?? AbortSignal.timeout(8000),
        cache: 'no-store',
      })
      if (!response.ok) throw new Error(`O bridge respondeu com status ${response.status}.`)
      const data = await response.json() as SkillsResponse
      if (!Array.isArray(data.skills)) throw new Error('Resposta do catálogo inválida.')
      setSkills(data.skills)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : 'Não foi possível carregar as habilidades.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) void loadSkills()
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const readyCount = skills.filter((skill) => skill.enabled && skill.status === 'ready').length

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="alfred-skills-panel"
        style={{
          position: 'absolute',
          right: 92,
          bottom: 68,
          zIndex: 13,
          pointerEvents: 'auto',
          padding: '7px 10px',
          color: 'var(--accent)',
          background: 'rgba(1, 6, 12, .82)',
          border: '1px solid color-mix(in srgb, var(--accent) 38%, transparent)',
          font: '9px "JetBrains Mono", monospace',
          letterSpacing: '.16em',
          cursor: 'pointer',
          backdropFilter: 'blur(8px)',
        }}
      >
        {open ? 'FECHAR HABILIDADES' : 'HABILIDADES  /  SKILLS'}
      </button>

      <AnimatePresence>
        {open && (
          <motion.section
            id="alfred-skills-panel"
            role="dialog"
            aria-modal="false"
            aria-label="Habilidades do Alfred"
            style={panelStyle}
            initial={{ opacity: 0, x: 22, filter: 'blur(8px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: 22, filter: 'blur(8px)' }}
            transition={{ duration: 0.2 }}
          >
            <header style={{ padding: '18px 20px 14px', borderBottom: '1px solid color-mix(in srgb, var(--accent) 22%, transparent)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div>
                  <div style={smallLabel}>KAUÃ ENTERPRISES  /  ALFRED CORE</div>
                  <h2 style={{ margin: '7px 0 0', fontSize: 19, fontWeight: 400, letterSpacing: '.16em' }}>CENTRAL DE HABILIDADES</h2>
                </div>
                <button type="button" onClick={() => setOpen(false)} aria-label="Fechar painel" style={{ color: 'var(--accent)', background: 'transparent', border: '1px solid color-mix(in srgb, var(--accent) 35%, transparent)', padding: '5px 9px', cursor: 'pointer' }}>✕</button>
              </div>
              <p style={{ margin: '10px 0 0', color: 'rgba(220,245,255,.58)', fontSize: 11, lineHeight: 1.5 }}>
                Catálogo modular de capacidades e conexões compatíveis. Cada integração exige configuração e autorização próprias.
              </p>
            </header>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 20px', background: 'rgba(0,229,255,.035)', borderBottom: '1px solid rgba(0,229,255,.1)' }}>
              <span style={smallLabel}>{skills.length} MÓDULOS CATALOGADOS</span>
              <span style={{ ...smallLabel, color: readyCount ? '#5affc8' : '#ffbf69' }}>{readyCount} ATIVOS</span>
            </div>

            <div style={{ overflowY: 'auto', padding: '8px 14px 14px' }}>
              {loading && <p style={{ padding: 18, color: 'rgba(220,245,255,.65)', fontSize: 12 }}>Consultando o núcleo de habilidades...</p>}
              {error && (
                <div style={{ margin: 8, padding: 12, border: '1px solid rgba(255,150,110,.35)', background: 'rgba(255,100,70,.06)' }}>
                  <div style={{ color: '#ffb18f', fontSize: 11 }}>NÚCLEO NÃO DISPONÍVEL</div>
                  <p style={{ margin: '6px 0 10px', color: 'rgba(255,230,220,.7)', fontSize: 11 }}>{error}</p>
                  <button type="button" onClick={() => void loadSkills()} style={{ color: 'var(--accent)', background: 'transparent', border: '1px solid color-mix(in srgb, var(--accent) 35%, transparent)', padding: '5px 9px', cursor: 'pointer', font: '9px "JetBrains Mono", monospace' }}>TENTAR NOVAMENTE</button>
                </div>
              )}
              {!loading && !error && skills.map((skill, index) => (
                <article key={skill.id} style={{ padding: '12px 7px', borderBottom: '1px solid rgba(0,229,255,.10)' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span style={{ ...smallLabel, opacity: .5, paddingTop: 2 }}>{String(index + 1).padStart(2, '0')}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                        <strong style={{ color: '#e8faff', fontSize: 13, fontWeight: 400 }}>{skill.name}</strong>
                        <span style={{ ...smallLabel, color: skill.enabled ? '#5affc8' : '#ffbf69', whiteSpace: 'nowrap' }}>
                          {skill.enabled ? 'ATIVO' : 'EM PREPARAÇÃO'}
                        </span>
                      </div>
                      <div style={{ marginTop: 4, color: 'rgba(220,245,255,.4)', font: '9px "JetBrains Mono", monospace' }}>{categoryNames[skill.category] ?? skill.category.toUpperCase()} · {skill.id}</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                        {skill.connection.map((type) => (
                          <span key={type} style={{ padding: '3px 6px', color: 'rgba(180,235,255,.72)', border: '1px solid rgba(0,229,255,.17)', font: '8px "JetBrains Mono", monospace' }}>
                            {connectionNames[type] ?? type.toUpperCase()}
                          </span>
                        ))}
                      </div>
                      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: '4px 12px', color: 'rgba(220,245,255,.43)', fontSize: 9 }}>
                        <span>RISCO: {riskNames[skill.risk] ?? skill.risk}</span>
                        <span>PERMISSÃO: {approvalNames[skill.approval] ?? skill.approval}</span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
              {!loading && !error && skills.length === 0 && <p style={{ padding: 18, color: 'rgba(220,245,255,.55)', fontSize: 12 }}>Nenhum módulo foi retornado pelo bridge.</p>}
            </div>

            <footer style={{ padding: '10px 20px', borderTop: '1px solid color-mix(in srgb, var(--accent) 18%, transparent)', color: 'rgba(220,245,255,.43)', fontSize: 9, lineHeight: 1.5 }}>
              MODO DE LEITURA · Nenhuma habilidade é ativada por este painel. Conexões e permissões serão configuradas em etapas próprias.
            </footer>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  )
}
