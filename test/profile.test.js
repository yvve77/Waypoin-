import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createDemoState, readDemo } from '../src/demoState.js'
import { epicProfile, withProfile } from '../src/profile.js'

const base = JSON.parse(readFileSync(new URL('../src/data.json', import.meta.url)))
const slots = { doctors: Object.fromEntries(base.groups.map(g => [g.id, { label: '', name: '', role: '' }])) }

test('a manual profile with little typed shows none of the sample chart', () => {
  const view = withProfile(base, { source: 'manual', name: 'Sam', phone: '', email: '', primary: '', ...slots })
  assert.equal(view.patient.name, 'Sam')
  assert.deepEqual(view.groups, [])
  assert.deepEqual(view.inbox, [])
  assert.deepEqual(view.expectedCalls, [])
  assert.equal(view.careManager.name, '')
  assert.equal(view.careManager.phone, '')
  assert.deepEqual(view.settings, {})
  const text = JSON.stringify(view)
  for (const sample of ['Camila', 'Rivera', 'Patel', 'Shah', 'Lin', 'Brooks', 'Kidney', 'Spine', 'Thyroid', 'Crash', '555-01', 'example.com'])
    assert.ok(!text.includes(sample), sample + ' leaked')
})

test('only the topics and doctors the patient entered appear, with no suggested choice', () => {
  const doctors = { ...slots.doctors, spine: { label: 'My back', name: 'Dr. Ames', role: '' }, injury: { label: '', name: '', role: 'Dermatology' } }
  const view = withProfile(base, { source: 'manual', name: 'Sam', primary: 'Dr. Cole', phone: '1', email: 'a@b.c', doctors })
  assert.deepEqual(view.groups.map(g => [g.id, g.label]), [['spine', 'My back'], ['injury', 'Dermatology']])
  assert.deepEqual(view.groups[0].careTeam, [{ name: 'Dr. Ames', role: '' }])
  assert.equal(view.careManager.name, 'Dr. Cole')
  assert.equal(view.patient.phone, '1')
  assert.deepEqual(view.settings.spine, { mode: null, explain: false })
  assert.ok(!JSON.stringify(view).includes('Dr. Shah'))
})

test('a fresh manual chart starts without a saved notification choice and survives reload', () => {
  const view = withProfile(base, { source: 'manual', name: 'Sam', ...slots, doctors: { ...slots.doctors, thyroid: { label: 'Thyroid', name: '', role: '' } } })
  const state = createDemoState(view)
  assert.equal(state.settings.thyroid.mode, null)
  const reloaded = readDemo(view, { getItem: () => JSON.stringify(state) })
  assert.equal(reloaded.settings.thyroid.mode, null)
  assert.deepEqual(Object.keys(reloaded.settings), ['thyroid'])
})

test('the Epic test patient still shows the sample chart', () => {
  const view = withProfile(base, epicProfile(base))
  assert.equal(view.groups.length, base.groups.length)
  assert.equal(view.inbox.length, base.inbox.length)
  assert.equal(view.careManager.name, base.careManager.name)
})

test('any number of conditions can be entered, each with its own id and a color', () => {
  const doctors = Object.fromEntries(Array.from({ length: 7 }, (_, i) => ['topic-' + (i + 1), { label: 'Condition ' + (i + 1), name: i % 2 ? '' : 'Dr. ' + i, role: '' }]))
  const view = withProfile(base, { source: 'manual', name: 'Sam', primary: '', doctors })
  assert.equal(view.groups.length, 7)
  assert.equal(new Set(view.groups.map(g => g.id)).size, 7)
  assert.ok(view.groups.every(g => /^#/.test(g.color)))
  assert.deepEqual(Object.keys(view.settings), view.groups.map(g => g.id))
  assert.ok(view.settings['topic-7'].mode === null)
})
