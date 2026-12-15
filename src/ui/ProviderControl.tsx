import { useEffect, useState } from 'react'
import { BRIDGE_HTTP_URL } from '../config'
import { bridgeSelection, setBridgeSelection } from '../lib/bridge'
import { useStore } from '../store'

type ModelList = {
  configured?: boolean
  models?: Array<{ id: string; owned_by?: string }>
  error?: string
}

export function ProviderControl() {
  const phase = useStore((s) => s.phase)
  const [selection, setSelection] = useState(bridgeSelection)
  const [models, setModels] = useState<ModelList>({})
  const [loading, setLoading] = useState(true)
  const busy = phase === 'thinking' || phase === 'tooling' || phase === 'speaking'

  useEffect(() => {
    let live = true
    fetch(`${BRIDGE_HTTP_URL}/providers/freellmapi/models`, {
      signal: AbortSignal.timeout(9000),
    })
      .then((res) => res.json())
      .then((data: ModelList) => {
        if (!live) return
        setModels(data)
        const current = bridgeSelection()
        if (
          current.provider === 'freellmapi' &&
          !data.models?.some((model) => model.id === current.model)
        ) {
          const fallback = { provider: 'claude' as const, model: '' }
          setSelection(fallback)
          setBridgeSelection(fallback)
        }
      })
      .catch(() => {
        if (live) setModels({ error: 'Bridge indisponível' })
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => { live = false }
  }, [])

  const value = selection.provider === 'claude'
    ? 'claude'
    : `freellmapi:${selection.model}`

  const change = (next: string) => {
    const updated = next === 'claude'
      ? { provider: 'claude' as const, model: '' }
      : { provider: 'freellmapi' as const, model: next.slice('freellmapi:'.length) }
    setSelection(updated)
    setBridgeSelection(updated)
  }

  return (
    <div
      className="provider-control"
      title={models.error || 'Escolha o modelo de inteligência do Alfred'}
      style={{
        position: 'absolute',
        right: 92,
        bottom: 35,
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        pointerEvents: 'auto',
        opacity: busy ? 0.35 : 0.82,
        zIndex: 12,
      }}
    >
      <span style={{ fontSize: 8, letterSpacing: '0.22em' }}>IA</span>
      <select
        aria-label="Modelo de inteligência do Alfred"
        value={value}
        disabled={busy || loading}
        onChange={(event) => change(event.target.value)}
        style={{
          maxWidth: 'min(32vw, 250px)',
          color: 'var(--accent)',
          background: 'rgba(1, 6, 12, 0.88)',
          border: '1px solid color-mix(in srgb, var(--accent) 55%, transparent)',
          borderRadius: 2,
          padding: '5px 8px',
          font: '9px "JetBrains Mono", monospace',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          outline: 'none',
          cursor: busy || loading ? 'wait' : 'pointer',
        }}
      >
        <option value="claude">CLAUDE CODE · FERRAMENTAS</option>
        {models.models?.map((model) => (
          <option key={model.id} value={`freellmapi:${model.id}`}>
            {model.id}
          </option>
        ))}
        {!models.configured && (
          <option value="freellmapi:" disabled>
            FREELLMAPI · CONFIGURE O .ENV.LOCAL
          </option>
        )}
        {models.configured && !models.models?.length && (
          <option value="freellmapi:" disabled>
            FREELLMAPI · {models.error || 'NENHUM MODELO DISPONÍVEL'}
          </option>
        )}
      </select>
    </div>
  )
}
