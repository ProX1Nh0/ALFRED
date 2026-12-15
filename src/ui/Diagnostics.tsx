import { useEffect, useState } from 'react'
import { useStore } from '../store'

type VoiceDiag = {
  running: boolean
  sessions: number
  heard: string
  heardAt: number
  lastError: string
  wakes: number
  mode: string
  dropped: string
  accepted: number
  restarts: number
  idleMs: number
}

type TtsDiag = {
  engine: string
  spoken: number
  started: number
  failures: number
  lastError: string
  nativeBroken: boolean
  rescued: number
  voice: string
  lastText: string
}

const ago = (t: number) => (t ? `${((Date.now() - t) / 1000).toFixed(1)}s atrás` : '—')

const modeLabels: Record<string, string> = {
  wake: 'ativação', command: 'comando', guard: 'interrupção', deaf: 'pausado',
}
const phaseLabels: Record<string, string> = {
  offline: 'desligado', boot: 'inicialização', dormant: 'em espera', waking: 'ativando',
  listening: 'ouvindo', thinking: 'processando', tooling: 'acessando sistemas', speaking: 'respondendo',
}
const engineLabels: Record<string, string> = {
  system: 'navegador', kokoro: 'Kokoro', elevenlabs: 'ElevenLabs',
}

function Row({ k, v, bad }: { k: string; v: string; bad?: boolean }) {
  return (
    <div className="diag-row">
      <span className="diag-k">{k}</span>
      <span className={bad ? 'diag-v diag-bad' : 'diag-v'}>{v}</span>
    </div>
  )
}

export function Diagnostics() {
  const [open, setOpen] = useState(false)
  const [, tick] = useState(0)
  const phase = useStore((s) => s.phase)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === 'd' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!open) return
    const id = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [open])

  if (!open) return null

  const w = window as unknown as Record<string, unknown>
  const v = (w.__voice ?? {}) as Partial<VoiceDiag>
  const t = (w.__tts ?? {}) as Partial<TtsDiag>
  const earsOk = Boolean(v.running) && (v.accepted ?? 0) > 0
  const mouthOk = (t.started ?? 0) > 0 || (t.rescued ?? 0) > 0
  const modeLabel = v.mode ? modeLabels[v.mode] ?? v.mode : '—'
  const phaseLabel = phaseLabels[phase] ?? phase
  const engineLabel = t.engine ? engineLabels[t.engine] ?? t.engine : 'Navegador'

  return (
    <div className="diag" aria-live="polite">
      <div className="diag-head">DIAGNÓSTICO · D para fechar</div>
      <div className="diag-verdict">
        <span className={earsOk ? 'diag-ok' : 'diag-bad'}>
          {earsOk ? '● ouvindo você' : '● não está ouvindo'}
        </span>
        <span className={mouthOk ? 'diag-ok' : 'diag-bad'}>
          {mouthOk ? '● falando' : '● sem áudio'}
        </span>
      </div>
      <div className="diag-sec">RECONHECIMENTO DE VOZ</div>
      <Row k="reconhecedor" v={v.running ? 'ativo' : 'PARADO'} bad={!v.running} />
      <Row k="sessões" v={String(v.sessions ?? 0)} />
      <Row k="sem atividade" v={`${((v.idleMs ?? 0) / 1000).toFixed(1)}s`} bad={(v.idleMs ?? 0) > 15000} />
      <Row k="reinícios forçados" v={String(v.restarts ?? 0)} bad={(v.restarts ?? 0) > 0} />
      <Row k="modo" v={`${modeLabel} (etapa ${phaseLabel})`} />
      <Row k="comandos aceitos" v={String(v.accepted ?? 0)} bad={(v.accepted ?? 0) === 0} />
      <Row k="ativações" v={String(v.wakes ?? 0)} />
      <Row k="último áudio" v={v.heard ? `"${v.heard}" ${ago(v.heardAt ?? 0)}` : '— nada ainda'} bad={!v.heard} />
      <Row k="último descarte" v={v.dropped || '—'} bad={Boolean(v.dropped)} />
      <Row k="erro" v={v.lastError || '—'} bad={Boolean(v.lastError)} />
      <div className="diag-sec">SÍNTESE DE VOZ · pressione T para testar</div>
      <Row k="mecanismo" v={engineLabel} />
      <Row k="voz" v={String(t.voice || '—')} />
      <Row k="enviado ao sistema" v={String(t.spoken ?? 0)} />
      <Row k="falas iniciadas" v={String(t.started ?? 0)} bad={(t.started ?? 0) === 0} />
      <Row k="falhas" v={String(t.failures ?? 0)} bad={(t.failures ?? 0) > 0} />
      <Row k="recuperações na nuvem" v={String(t.rescued ?? 0)} />
      <Row k="erro" v={t.lastError || '—'} bad={Boolean(t.lastError)} />
    </div>
  )
}
