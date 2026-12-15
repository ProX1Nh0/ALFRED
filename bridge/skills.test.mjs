import test from 'node:test'
import assert from 'node:assert/strict'
import { CONNECTION_TYPES, getSkill, listSkills, resolveSkillStatus, validateConnector } from './skills.mjs'

test('catalogue exposes stable skill ids and keeps every skill disabled by default', () => {
  const skills = listSkills()
  assert.ok(skills.length >= 10)
  assert.equal(new Set(skills.map((skill) => skill.id)).size, skills.length)
  assert.ok(skills.every((skill) => skill.enabled === false && skill.status === 'not-configured'))
})

test('camera and device-control skills declare explicit sensitive approvals', () => {
  assert.equal(getSkill('vision.camera').approval, 'per-session')
  assert.equal(getSkill('vision.hands').risk, 'sensitive-sensor')
  assert.equal(getSkill('device.apps').approval, 'per-action')
  assert.equal(getSkill('smart-home.control').risk, 'physical-world')
})

test('skill status requires explicit enablement, all prerequisites and a connection', () => {
  const skill = getSkill('vision.hands')
  assert.equal(resolveSkillStatus(skill, {}).status, 'disabled')
  assert.equal(resolveSkillStatus(skill, { enabled: true }).status, 'needs-setup')
  assert.equal(resolveSkillStatus(skill, { enabled: true, 'camera-permission': true, 'vision-model': true }).status, 'disconnected')
  assert.deepEqual(
    resolveSkillStatus(skill, { enabled: true, 'camera-permission': true, 'vision-model': true, connected: true }),
    { enabled: true, status: 'ready' },
  )
})

test('connector metadata accepts standard adapter types without accepting secrets or code', () => {
  assert.ok(CONNECTION_TYPES.includes('mcp'))
  assert.deepEqual(validateConnector({ id: 'home-assistant', type: 'mcp', label: 'Home Assistant' }), {
    ok: true,
    connector: { id: 'home-assistant', type: 'mcp', label: 'Home Assistant' },
  })
  assert.equal(validateConnector({ id: 'unsafe', type: 'rest', label: 'Unsafe', token: 'secret' }).ok, false)
  assert.equal(validateConnector({ id: 'bad type', type: 'custom', label: 'Nope' }).ok, false)
})
