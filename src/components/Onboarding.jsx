import { useState } from 'react'
import { colorFor, orderGroups, useTopicColors, useTopicOrder } from '../topicColors.js'
import SortableList from './SortableList.jsx'
import { sourceLabel } from '../profile.js'

const CHANNELS = [['app', 'In the app'], ['text', 'Text'], ['email', 'Email'], ['call', 'Phone call']]

// First-run setup. Topics come from the patient's records (in a real system, the diagnosis
// codes on their orders). The patient puts them in order of importance, picks how news for each
// should reach them, and chooses how to be notified. Every choice can be undone.
export default function Onboarding({ data, settings, onFinish, onCancel, onReset }) {
  const [step, setStep] = useState(0)
  const [choices, setChoices] = useState(settings)
  const [channels, setChannels] = useState(() => new Set(['app']))
  const [colors] = useTopicColors()
  const [order, setOrder] = useTopicOrder()
  const groups = orderGroups(data.groups, order)

  const choose = (gid, mode) => setChoices(c => ({ ...c, [gid]: { ...c[gid], mode } }))
  const toggleChannel = id => setChannels(c => {
    const n = new Set(c)
    if (n.has(id) && n.size > 1) n.delete(id); else n.add(id)
    return n
  })
  const dot = g => <span className="topic-dot" style={{ background: colorFor(g, colors) }} aria-hidden="true" />

  const steps = [
    {
      title: `Hi ${data.patient.name}. What matters most to you?`,
      body: (
        <>
          {groups.length === 0 && <p className="muted">You haven’t added any topics yet. You can go on.</p>}
          {groups.length > 0 && <p className="muted">These topics come from {data.profileSource === 'manual' ? 'what you entered' : 'your records'}. Drag them into the order that matters to you. Your inbox will follow the same order.</p>}
          <SortableList label="Your topics" onReorder={setOrder}
            items={groups.map(g => ({ id: g.id, label: g.label, g }))}
            renderItem={({ g }) => (
              <div className="ob-topic flat" style={{ '--topic': colorFor(g, colors) }}>
                <strong>{dot(g)}{g.label}</strong>
                {g.careTeam.length > 0 && <span className="muted">{[g.careTeam[0].name, g.careTeam[0].role].filter(Boolean).join(' · ')}</span>}
              </div>
            )} />
        </>
      ),
    },
    {
      title: 'You control how news reaches you',
      body: (
        <>
          <p className="muted">Pick how news about each topic reaches you.</p>
          {groups.map(g => {
            const muted = choices[g.id].mode === 'quiet'
            return (
              <div key={g.id} className={'ob-topic' + (muted ? ' picked' : '')} style={{ '--topic': colorFor(g, colors) }}>
                <strong>{dot(g)}{g.label}</strong>
                <div className="chips">
                  {data.modes.map(m => (
                    <button key={m.id} aria-pressed={choices[g.id].mode === m.id}
                      className={`chip ${choices[g.id].mode === m.id ? 'on' : ''}`}
                      onClick={() => choose(g.id, m.id)}>
                      {m.short}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </>
      ),
    },
    {
      title: 'Your care team',
      body: (
        <>
          <div className="ob-topic">
            <span className="label">Your doctors · {sourceLabel(data.profileSource)}</span>
            {data.careManager.name && <div className="row-between doc-line"><strong>{data.careManager.name}</strong><span className="muted">Primary care · first contact</span></div>}
            {!data.careManager.name && !groups.some(g => g.careTeam.length) && <span className="muted">No doctors added yet.</span>}
            {groups.filter(g => g.careTeam[0]?.name).map(g => (
              <div key={g.id} className="row-between doc-line">
                <span>{dot(g)}{g.careTeam[0].name}</span><span className="muted">{g.label}</span>
              </div>
            ))}
          </div>
          <div className="ob-topic">
            <span className="label">Notify me by (choose any)</span>
            <div className="chips">
              {CHANNELS.map(([v, t]) => (
                <button key={v} aria-pressed={channels.has(v)} className={`chip ${channels.has(v) ? 'on' : ''}`}
                  onClick={() => toggleChannel(v)}>{t}</button>
              ))}
            </div>
            {(channels.has('text') || channels.has('call')) && (
              <div className="readonly-field"><span className="label">Phone · {sourceLabel(data.profileSource)}</span><span>{data.patient.phone || 'Not on file'}</span></div>
            )}
            {channels.has('email') && (
              <div className="readonly-field"><span className="label">Email · {sourceLabel(data.profileSource)}</span><span>{data.patient.email || 'Not on file'}</span></div>
            )}
          </div>
        </>
      ),
    },
  ]

  const last = step === steps.length - 1
  const s = steps[step]

  return (
    <div className="onboarding">
      <div className="ob-dots">{steps.map((_, i) => <span key={i} className={i <= step ? 'on' : ''} />)}</div>
      <h1 className="page-title">{s.title}</h1>
      {s.body}
      <div className="ob-nav">
        {step > 0 && <button className="ghost" onClick={() => setStep(step - 1)}>Back</button>}
        <button className="primary" onClick={() => (last ? onFinish(choices, [...channels]) : setStep(step + 1))}>
          {last ? 'Save' : 'Next'}
        </button>
      </div>
      {onCancel && <button className="link" onClick={onCancel}>Cancel, keep my current choices</button>}
      {onReset && !onCancel && step === 0 && <button className="link reset-link" onClick={onReset}>Reset demo</button>}
    </div>
  )
}
