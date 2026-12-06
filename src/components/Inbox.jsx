import { useState } from 'react'
import PracticeCallbacks from './PracticeCallbacks.jsx'
import { readImported } from '../epic/EpicSandbox.jsx'
import { itemMode, practiceItem } from '../demoState.js'
import { colorFor, orderGroups, useTopicColors, useTopicOrder } from '../topicColors.js'

// Home answers one question first: what needs me now? Everything else waits
// below. Sorting uses the item type and the patient's own choices, never report wording.
export default function Inbox({ data, state, update, onOpen, onPlan }) {
  const [colors] = useTopicColors()
  const [order] = useTopicOrder()
  // Items follow the topic order the patient set by dragging in onboarding or Settings
  const ranked = orderGroups(data.groups, order).map(g => g.id)
  // Muted topics disappear from Home entirely; choosing another option brings them back
  const inbox = data.inbox.map(item => practiceItem(state, item))
    .filter(item => itemMode(state, item) !== 'quiet')
    .sort((a, b) => ranked.indexOf(a.group) - ranked.indexOf(b.group))
  const hasOpenCallback = item => state.callbacks[item.id] && state.callbacks[item.id].stage !== 'completed'
  const needsYou = item => item.kind !== 'upcoming' && (
    item.kind === 'call' || hasOpenCallback(item) ||
    (item.kind === 'result' && !state.opened[item.id] && itemMode(state, item) !== 'quiet'))

  const needs = inbox.filter(needsYou)
  const upcoming = inbox.filter(item => item.kind === 'upcoming')
  const later = inbox.filter(item => item.kind !== 'upcoming' && !needsYou(item))
  const group = item => data.groups.find(g => g.id === item.group)
  const row = item => (
    <div key={item.id} className="topic" style={{ '--topic': colorFor(group(item), colors) }}>
      <p className="topic-line"><span className="topic-dot" aria-hidden="true" />{group(item).label}</p>
      <Item item={item} data={data} state={state} update={update} onOpen={() => onOpen(item.id)} onPlan={onPlan} />
    </div>
  )

  return (
    <div>
      <h1 className="page-title">
        {needs.length ? needs.length + (needs.length === 1 ? ' thing needs you' : ' things need you') : 'Nothing needs you now'}
      </h1>
      {needs.map(row)}

      {inbox.length === 0 && data.expectedCalls.length === 0 && (
        <p className="muted">Nothing here yet. Updates you receive will appear here.</p>
      )}
      {(data.expectedCalls.length > 0 || upcoming.length > 0) && <h2>Coming up</h2>}
      {data.expectedCalls.map(call => (
        <div key={call.who} className="card compact-card">
          <div className="row-between"><strong>Call from {call.who}</strong><span className="tag next">{call.when}</span></div>
          <p className="muted">{call.why}</p>
        </div>
      ))}
      {upcoming.map(row)}

      {readImported().length > 0 && (
        <details className="fold" open>
          <summary>Epic results ({readImported().length})</summary>
          {readImported().map(r => (
            <div key={r.id} className="card compact-card">
              <div className="row-between"><strong>{r.title}</strong><span className="muted">{(r.date || '').slice(0, 10)}</span></div>
              <span className="muted">{r.category}</span>
            </div>
          ))}
        </details>
      )}

      {later.length > 0 && (
        <details className="fold">
          <summary>Can wait ({later.length})</summary>
          {later.map(row)}
        </details>
      )}
    </div>
  )
}

function Item({ item, data, state, update, onOpen, onPlan }) {
  const [choosing, setChoosing] = useState(false)
  const mode = itemMode(state, item)
  const { careManager, modes } = data
  const override = state.itemModes[item.id]
  const change = choice => { update({ type: 'item-choice', id: item.id, mode: choice }); setChoosing(false) }
  const hasCallback = Boolean(state.callbacks[item.id])
  const offerCallback = item.kind === 'result' && mode === 'doctor' && !state.opened[item.id]
  const callback = (hasCallback || offerCallback) &&
    <PracticeCallbacks data={data} callbacks={state.callbacks} update={update} itemId={item.id} />
  const modeShort = modes.find(m => m.id === mode).short

  if (item.kind === 'upcoming') {
    return (
      <div className="card stack compact-card">
        <div className="row-between">
          <strong>{item.title}</strong>
          <span className="muted">{item.date.replace('Scheduled ', '')}</span>
        </div>
        <details>
          <summary className="muted">Options</summary>
        {choosing ? (
          <div className="chips" role="group" aria-label={'Choice for ' + item.title}>
            {modes.map(m => (
              <button key={m.id} aria-pressed={mode === m.id}
                className={'chip ' + (mode === m.id ? 'on' : '')} onClick={() => change(m.id)}>{m.short}</button>
            ))}
            {override && <button className="link" onClick={() => change(null)}>Use my usual</button>}
          </div>
        ) : (
          <button className="pill-choice" onClick={() => setChoosing(true)}>
            Result arrives: <b>{modeShort}</b> <span className="muted">Change</span>
          </button>
        )}
        {item.sampleResult && <button type="button" className="link small"
          onClick={() => update({ type: 'sample-arrival', id: item.id })}>Show result arriving</button>}
        </details>
        {callback}
      </div>
    )
  }

  if (item.kind === 'call') {
    return (
      <div className="card compact-card">
        <div className="row-between"><strong>{item.title}</strong><span className="muted">{item.date}</span></div>
        <p className="muted one-line">{item.reason}</p>
        <button className="ghost small" onClick={() => onPlan(item, careManager.name, item.reason)}>Plan a callback</button>
        {callback}
      </div>
    )
  }

  if (state.opened[item.id] || mode === 'show' || mode === 'quiet') {
    const openButton = (
      <button className={hasCallback ? 'callback-report-link' : 'card row compact-card'} onClick={onOpen}>
        <span><strong>{item.title}</strong><span className="muted report-source">{item.source} · {item.date}</span></span>
        <span className="chev" aria-hidden="true">›</span>
      </button>
    )
    return hasCallback ? <div className="card">{openButton}{callback}</div> : openButton
  }

  // Covered result: title, one status line, actions. Details live one tap away.
  const statusLine = {
    hold: 'Waiting until you open it',
    doctor: item.doctorCall ? 'Your care team calls · ' + item.doctorCall.split('·').pop().trim() : 'Your care team tells you first',
  }[mode]

  return (
    <div className="card sealed compact-card">
      <div className="row-between">
        <strong>{item.title}</strong>
        <span className="muted">{item.date}</span>
      </div>
      <span className="status-pill">🔒 {statusLine}</span>
      <div className="actions">
        <button className="ghost small" onClick={onOpen}>Open now</button>
      </div>
      {callback}
    </div>
  )
}
