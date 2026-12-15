import { readdir, readFile, realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { extname, isAbsolute, join, relative, resolve } from 'node:path'

const BLOCKED_NAMES = new Set(['.env', '.env.local', '.env.production', '.npmrc', '.pypirc', 'id_rsa', 'id_ed25519'])
const BLOCKED_DIRS = new Set(['.git', 'node_modules', '.venv', 'venv', 'dist', 'build', '.next'])
const TEXT_EXTENSIONS = new Set(['.txt','.md','.mdx','.json','.js','.jsx','.mjs','.cjs','.ts','.tsx','.css','.scss','.html','.htm','.xml','.yml','.yaml','.toml','.ini','.py','.go','.rs','.java','.kt','.c','.h','.cpp','.hpp','.cs','.php','.rb','.sh','.ps1','.sql','.env.example'])
const MAX_READ_BYTES = 1024 * 1024

const configuredRoots = [
  { id: 'workspace', label: 'Espaço de trabalho do Alfred', path: resolve(process.env.JARVIS_WORKSPACE ?? join(homedir(), '.jarvis', 'workspace')) },
  ...(process.env.JARVIS_SKILLS_ROOTS ?? '').split(',').map((path, index) => path.trim() ? ({
    id: `folder-${index + 1}`,
    label: `Pasta autorizada ${index + 1}`,
    path: resolve(path.trim()),
  }) : null).filter(Boolean),
]

async function rootFor(id) {
  const root = configuredRoots.find((item) => item.id === id)
  if (!root) throw Object.assign(new Error('Pasta não autorizada.'), { status: 403 })
  const realRoot = await realpath(root.path)
  const info = await stat(realRoot)
  if (!info.isDirectory()) throw Object.assign(new Error('A raiz autorizada não é uma pasta.'), { status: 400 })
  return { ...root, realPath: realRoot }
}

async function safePath(root, requested = '') {
  if (typeof requested !== 'string' || requested.includes('\\0') || isAbsolute(requested)) {
    throw Object.assign(new Error('Caminho inválido.'), { status: 400 })
  }
  const candidate = resolve(root.realPath, requested || '.')
  const rel = relative(root.realPath, candidate)
  if (rel.startsWith('..') || isAbsolute(rel)) throw Object.assign(new Error('Acesso fora da pasta autorizada.'), { status: 403 })
  const real = await realpath(candidate)
  const realRel = relative(root.realPath, real)
  if (realRel.startsWith('..') || isAbsolute(realRel)) throw Object.assign(new Error('Atalho para fora da pasta autorizada bloqueado.'), { status: 403 })
  return real
}

export async function listWorkspaceRoots() {
  const roots = []
  for (const root of configuredRoots) {
    try {
      const resolved = await rootFor(root.id)
      roots.push({ id: root.id, label: root.label })
    } catch {
      // Missing optional roots are omitted rather than exposed as broken paths.
    }
  }
  return roots
}

export async function listWorkspaceEntries(rootId, path = '') {
  const root = await rootFor(rootId)
  const directory = await safePath(root, path)
  const info = await stat(directory)
  if (!info.isDirectory()) throw Object.assign(new Error('O caminho não é uma pasta.'), { status: 400 })
  const entries = await readdir(directory, { withFileTypes: true })
  const result = []
  for (const entry of entries.sort((a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name))) {
    if (entry.name.startsWith('.') || BLOCKED_NAMES.has(entry.name) || BLOCKED_DIRS.has(entry.name)) continue
    const childPath = [path.replace(/\\/g, '/').replace(/^\\/+|\\/+$/g, ''), entry.name].filter(Boolean).join('/')
    try {
      const child = await safePath(root, childPath)
      const childInfo = await stat(child)
      if (childInfo.isDirectory()) result.push({ name: entry.name, path: childPath, kind: 'directory' })
      else if (childInfo.isFile()) result.push({ name: entry.name, path: childPath, kind: 'file', size: childInfo.size, readable: TEXT_EXTENSIONS.has(extname(entry.name).toLowerCase()) && childInfo.size <= MAX_READ_BYTES })
    } catch {
      // Skip symlinks and entries that cannot be safely resolved.
    }
    if (result.length >= 500) break
  }
  return { root: rootId, path, entries: result }
}

export async function readWorkspaceFile(rootId, path) {
  const root = await rootFor(rootId)
  if (typeof path !== 'string' || !path || BLOCKED_NAMES.has(path.split(/[\\/]/).pop())) {
    throw Object.assign(new Error('Este arquivo não pode ser lido.'), { status: 403 })
  }
  const file = await safePath(root, path)
  const info = await stat(file)
  if (!info.isFile()) throw Object.assign(new Error('O caminho não é um arquivo.'), { status: 400 })
  if (info.size > MAX_READ_BYTES) throw Object.assign(new Error('Arquivo excede o limite de 1 MB.'), { status: 413 })
  if (!TEXT_EXTENSIONS.has(extname(file).toLowerCase())) throw Object.assign(new Error('Tipo de arquivo não permitido para leitura.'), { status: 415 })
  const content = await readFile(file, 'utf8')
  if (content.includes('\\u0000')) throw Object.assign(new Error('Arquivo binário não permitido.'), { status: 415 })
  return { root: rootId, path, size: info.size, content }
}
