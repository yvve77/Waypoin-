import PracticeCallbacks from './PracticeCallbacks.jsx'
import { useState } from 'react'
import { colorFor, orderGroups, useTopicColors, useTopicOrder } from '../topicColors.js'

function PlanForm({ initial, onSave, onCancel }) {
  const [plan, setPlan] = useState(initial)
  const field = (name, value) => setPlan(p => ({ ...p, [name]: value }))
  function save(event) {
    event.preventDefault()
    if (!plan.who.trim() || !plan.why.trim()) return
    onSave({ ...plan, who: plan.who.trim(), why: plan.why.trim(), when: plan.when.trim() })
  }
  return (
    <form className="card handoff-form" onSubmit={save}>
      <h2>My follow-up plan</h2>
      <p className="muted">A personal note saved in this browser. You’ll need to contact the person yourself.</p>
      <label>Who I’ll contact
        <input required maxLength={100} value={plan.who} onChange={e => field('who', e.target.value)} />
      </label>
      <label>What I want to discuss
        <textarea required maxLength={500} value={plan.why} onChange={e => field('why', e.target.value)} />
      </label>
      <label>When I’ll follow up (optional)
        <input maxLength={100} value={plan.when} placeholder="e.g. Tuesday after my visit"
          onChange={e => field('when', e.target.value)} />
      </label>
      <div className="actions">
        <button className="primary">Save my plan</button>
        <button className="ghost" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function CareTeam({ data, state, draft, setDraft, update, onPlan, onOpen }) {
  const m = data.careManager
  const [colors] = useTopicColors()
  const [order] = useTopicOrder()
  const [feedback, setFeedback] = useState('')
  const [filter, setFilter] = useState('')
  const matches = state.questions.filter(q =>
    (q.text + ' ' + q.answer).toLowerCase().includes(filter.trim().toLowerCase()))
  if (draft) return (
    <PlanForm key={draft.id} initial={draft} onCancel={() => setDraft(null)}
      onSave={plan => { update({ type: 'save-plan', plan }); setFeedback('Plan saved.'); setDraft(null) }} />
  )
  return (
    <div>
      <h1 className="page-title">Your care team</h1>
      {m.name && <section className="card hero">
        <span className="eyebrow">Your first contact</span>
        <div className="person">
          <div className="avatar" aria-hidden="true">{m.name[0]}</div>
          <div><strong>{m.name}</strong><p className="sub">{m.role}</p></div>
        </div>
        {m.note && <p>{m.note}</p>}
        <div className="actions">
          {m.phone && <a className="light" href={`tel:${m.phone.replace(/[^\d+]/g, '')}`}>Call {m.phone}</a>}
          <button className="light" onClick={() => onPlan(null, m.name, '')}>Prepare a follow-up</button>
        </div>
      </section>}

      <p role="status" className="ok-text">{feedback}</p>
      {data.groups.length > 0 && <>
        <h2>Your care team by topic</h2>
        <p className="muted">{data.profileSource === 'manual' ? 'What you entered.' : 'From your records.'}</p>
      </>}
      {orderGroups(data.groups, order).map(g => (
        <section key={g.id} className="card topic-card team-topic" style={{ '--topic': colorFor(g, colors) }}>
          <strong><span className="topic-dot" aria-hidden="true" />{g.label}</strong>
          {g.careTeam.map(c => (
            <div key={c.name} className="row-between team-row"><span>{c.name}</span><span className="muted">{c.role}</span></div>
          ))}
        </section>
      ))}
      {state.plans.length > 0 && <h2>My follow-up plans</h2>}
      {state.plans.map(p => (
        <article key={p.id} className="card plan-entry">
          <div className="row-between"><strong>{p.who}</strong><span className={'tag ' + (p.done ? 'ok' : 'wait')}>{p.done ? 'Completed by me' : 'To do'}</span></div>
          <p>{p.why}</p><p className="muted">My next step · {p.when || 'Timing undecided'}</p>
          <div className="actions">
            <button className="ghost" onClick={() => setDraft(p)}>Edit plan</button>
            <button className="link" onClick={() => { update({ type: 'toggle-plan', id: p.id }); setFeedback('') }}>
              {p.done ? 'Reopen' : 'Mark completed'}
            </button>
          </div>
        </article>
      ))}
      {state.questions.length > 0 && (
        <details className="card">
          <summary>My visit questions ({state.questions.length})</summary>
          <label className="handoff-search">Find a question or answer
            <input type="search" value={filter} onChange={e => setFilter(e.target.value)} />
          </label>
          {matches.map(q => (
            <article key={q.id} className="question-entry">
              <strong>{q.text}</strong>
              {q.answer && <p>My notes · {q.answer}</p>}
              <button className="link" onClick={() => onOpen(q.itemId)}>
                Open {data.inbox.find(item => item.id === q.itemId).title}
              </button>
            </article>
          ))}
          {!matches.length && <p className="muted">No matching questions or answers.</p>}
        </details>
      )}
      <details className="fold">
        <summary>Ask for a callback</summary>
        <PracticeCallbacks data={data} callbacks={state.callbacks} update={update} />
      </details>
    </div>
  )
}
