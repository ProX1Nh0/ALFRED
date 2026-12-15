import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// The module uses explicit roots from environment at import time.
const temp = await mkdtemp(join(tmpdir(), 'alfred-skills-'))
process.env.JARVIS_WORKSPACE = temp
const workspace = await import('./workspace.mjs')

test('lists the workspace and reads an allowed text file', async () => {
  await writeFile(join(temp, 'hello.md'), '# Alfred')
  const roots = await workspace.listWorkspaceRoots()
  assert.ok(roots.some((root) => root.id === 'workspace'))
  const listing = await workspace.listWorkspaceEntries('workspace')
  assert.ok(listing.entries.some((entry) => entry.name === 'hello.md' && entry.readable))
  const file = await workspace.readWorkspaceFile('workspace', 'hello.md')
  assert.equal(file.content, '# Alfred')
})

test('blocks secrets, hidden folders, binaries and traversal', async () => {
  await writeFile(join(temp, '.env.local'), 'SECRET=never')
  await mkdir(join(temp, 'node_modules'), { recursive: true })
  await writeFile(join(temp, 'node_modules', 'hidden.js'), 'no')
  await writeFile(join(temp, 'image.png'), 'not text')
  const listing = await workspace.listWorkspaceEntries('workspace')
  assert.ok(!listing.entries.some((entry) => ['.env.local', 'node_modules', 'image.png'].includes(entry.name)))
  await assert.rejects(workspace.readWorkspaceFile('workspace', '.env.local'), { status: 403 })
  await assert.rejects(workspace.readWorkspaceFile('workspace', '../outside.txt'), { status: 403 })
  await assert.rejects(workspace.listWorkspaceEntries('unknown'), { status: 403 })
})

test('cleans temporary workspace', async () => {
  await rm(temp, { recursive: true, force: true })
})
