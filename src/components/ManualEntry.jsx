import { useRef, useState } from 'react'

// Manual path: the same details Epic would supply, typed in by the patient,
// including their own names for each condition and the doctor for it.
// Any number of conditions can be added; nothing is filled in for them.
const blank = id => ({ id: 'topic-' + id, label: '', name: '', role: '' })

export default function ManualEntry({ onSave, onBack }) {
  const next = useRef(2)
  const [form, setForm] = useState({ name: '', phone: '', email: '', primary: '', conditions: [blank(1)] })
  const field = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const condition = (id, k, v) => setForm(f => ({ ...f, conditions: f.conditions.map(c => (c.id === id ? { ...c, [k]: v } : c)) }))
  const add = () => setForm(f => ({ ...f, conditions: [...f.conditions, blank(next.current++)] }))
  const remove = id => setForm(f => ({ ...f, conditions: f.conditions.filter(c => c.id !== id) }))

  function save(event) {
    event.preventDefault()
    if (!form.name.trim()) return
    const { conditions, ...rest } = form
    onSave({
      source: 'manual', ...rest, name: form.name.trim(),
      doctors: Object.fromEntries(conditions.map(c => [c.id, { label: c.label, name: c.name, role: c.role }])),
    })
  }

  return (
    <form className="manual" onSubmit={save}>
      <button type="button" className="back" onClick={onBack}>‹ Back</button>
      <h1 className="page-title">Your information</h1>
      <p className="muted">The same details MyChart would give us. You can change them later.</p>

      <section className="card form-card">
        <label>Your name<input required value={form.name} onChange={e => field('name', e.target.value)} /></label>
        <label>Mobile phone<input type="tel" value={form.phone} onChange={e => field('phone', e.target.value)} /></label>
        <label>Email<input type="email" value={form.email} onChange={e => field('email', e.target.value)} /></label>
      </section>

      <h2>Your doctors</h2>
      <section className="card form-card">
        <label>Primary care doctor (your first contact)<input value={form.primary} onChange={e => field('primary', e.target.value)} /></label>
      </section>
      {form.conditions.map((c, i) => (
        <section key={c.id} className="card form-card">
          <div className="row-between">
            <label className="grow">Condition {i + 1}
              <input placeholder="e.g. Kidney care" value={c.label} onChange={e => condition(c.id, 'label', e.target.value)} />
            </label>
          </div>
          <div className="two-col">
            <label>Doctor<input value={c.name} onChange={e => condition(c.id, 'name', e.target.value)} /></label>
            <label>Specialty<input value={c.role} onChange={e => condition(c.id, 'role', e.target.value)} /></label>
          </div>
          {form.conditions.length > 1 && (
            <button type="button" className="link small" onClick={() => remove(c.id)}>Remove condition {i + 1}</button>
          )}
        </section>
      ))}
      <button type="button" className="ghost" onClick={add}>Add another condition</button>

      <button className="primary wide">Continue to setup</button>
    </form>
  )
}
