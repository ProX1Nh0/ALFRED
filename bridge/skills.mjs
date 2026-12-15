/**
 * Alfred Skills Engine — declarative capability registry.
 *
 * A skill describes a capability; it does not execute arbitrary code.
 * Execution is delegated to a reviewed adapter (MCP, REST/OpenAPI, OAuth,
 * browser, or the optional local companion). Secrets never belong here.
 */

export const CONNECTION_TYPES = Object.freeze([
  'mcp',
  'rest',
  'openapi',
  'oauth2',
  'webhook',
  'browser',
  'device-companion',
])

const SKILLS = [
  { id: 'image.create', name: 'Criação de imagens', category: 'creation', connection: ['mcp', 'rest', 'openapi'], risk: 'external-generation', approval: 'per-request', needs: ['image-provider'] },
  { id: 'files.read', name: 'Leitura de arquivos', category: 'files', connection: ['device-companion'], risk: 'private-data', approval: 'per-folder', needs: ['file-permission'] },
  { id: 'code.inspect', name: 'Análise de código', category: 'development', connection: ['device-companion', 'mcp'], risk: 'private-data', approval: 'per-folder', needs: ['file-permission'] },
  { id: 'web.navigate', name: 'Navegação na internet', category: 'web', connection: ['browser', 'mcp'], risk: 'external-read', approval: 'per-session', needs: ['browser-adapter'] },
  { id: 'device.apps', name: 'Abrir aplicativos', category: 'device', connection: ['device-companion'], risk: 'device-control', approval: 'per-action', needs: ['paired-device'] },
  { id: 'vision.camera', name: 'Visão pela câmera', category: 'vision', connection: ['browser', 'device-companion'], risk: 'sensitive-sensor', approval: 'per-session', needs: ['camera-permission'] },
  { id: 'vision.hands', name: 'Reconhecimento de mãos e gestos', category: 'vision', connection: ['browser', 'device-companion'], risk: 'sensitive-sensor', approval: 'per-session', needs: ['camera-permission', 'vision-model'] },
  { id: 'vision.objects', name: 'Reconhecimento de objetos', category: 'vision', connection: ['browser', 'device-companion', 'mcp'], risk: 'sensitive-sensor', approval: 'per-session', needs: ['camera-permission', 'vision-model'] },
  { id: 'smart-home.control', name: 'Casa inteligente', category: 'connected-services', connection: ['mcp', 'rest', 'openapi', 'oauth2'], risk: 'physical-world', approval: 'per-action', needs: ['provider-connector', 'user-consent'] },
  { id: 'cloud.storage', name: 'Armazenamento em nuvem', category: 'connected-services', connection: ['mcp', 'rest', 'openapi', 'oauth2'], risk: 'private-data', approval: 'per-action', needs: ['provider-connector', 'user-consent'] },
  { id: 'calendar.manage', name: 'Calendário', category: 'connected-services', connection: ['mcp', 'rest', 'openapi', 'oauth2'], risk: 'external-write', approval: 'per-action', needs: ['provider-connector', 'user-consent'] },
]

const clone = (value) => structuredClone(value)

/** Immutable public catalogue. No credentials, endpoints or executable code. */
export function listSkills() {
  return clone(SKILLS).map((skill) => ({
    ...skill,
    enabled: false,
    status: 'not-configured',
  }))
}

export function getSkill(id) {
  const skill = SKILLS.find((item) => item.id === id)
  return skill ? clone(skill) : null
}

/**
 * Resolve display status from server-side facts supplied by trusted adapters.
 * This deliberately does not infer that a skill works merely because a
 * connector name exists in a config file.
 */
export function resolveSkillStatus(skill, facts = {}) {
  if (!skill) return { enabled: false, status: 'unknown-skill' }
  const enabled = facts.enabled === true
  if (!enabled) return { enabled: false, status: 'disabled' }
  const missing = skill.needs.filter((need) => facts[need] !== true)
  if (missing.length) return { enabled: false, status: 'needs-setup', missing }
  if (facts.connected !== true) return { enabled: false, status: 'disconnected' }
  return { enabled: true, status: 'ready' }
}

/** Validate a connector declaration without accepting executable payloads. */
export function validateConnector(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Connector must be an object.' }
  }
  const { id, type, label } = input
  if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9._-]{1,63}$/.test(id)) {
    return { ok: false, error: 'Invalid connector id.' }
  }
  if (!CONNECTION_TYPES.includes(type)) {
    return { ok: false, error: 'Unsupported connection type.' }
  }
  if (typeof label !== 'string' || !label.trim() || label.length > 80) {
    return { ok: false, error: 'Invalid connector label.' }
  }
  // Endpoint URLs, credentials, headers, commands and arbitrary code are
  // intentionally excluded. They belong in a trusted adapter/config vault.
  const forbidden = ['url', 'token', 'secret', 'apiKey', 'headers', 'command', 'code']
  if (forbidden.some((key) => Object.hasOwn(input, key))) {
    return { ok: false, error: 'Secrets and executable configuration are not accepted in connector metadata.' }
  }
  return { ok: true, connector: { id, type, label: label.trim() } }
}
