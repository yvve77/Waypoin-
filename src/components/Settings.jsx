import SpeakerDemo from '../demo/SpeakerDemo.jsx'
import { useState } from 'react'
import { PAGES } from '../preferences.js'
import Icon from './Icon.jsx'
import { SWATCHES, colorFor, orderGroups, useTopicColors, useTopicOrder } from '../topicColors.js'
import SortableList from './SortableList.jsx'

// Settings: the patient shapes both how news reaches them and how the app itself looks.
export default function Settings({ data, settings, update, prefs, setPrefs, onReset, onEpic, onRedoSetup }) {
  const [colors, setColor] = useTopicColors()
  const [order, setOrder] = useTopicOrder()
  const groups = orderGroups(data.groups, order)
  const [resetting, setResetting] = useState(false)
  const change = (group, patch) => update({ type: 'group-choice', group, patch })
  const setPref = patch => setPrefs(p => ({ ...p, ...patch }))

  const togglePage = id => setPref({ pages: prefs.pages.map(p => (p.id === id ? { ...p, on: !p.on } : p)) })
  const move = (i, dir) => {
    const pages = [...prefs.pages]
    const j = i + dir
    if (j < 0 || j >= pages.length) return
    ;[pages[i], pages[j]] = [pages[j], pages[i]]
    setPref({ pages })
  }

  return (
    <div>
      <h1 className="page-title">Settings</h1>
      <h2>How news reaches me</h2>
      <p className="muted">Drag topics into the order that matters to you. Your inbox follows this order.</p>
      <SortableList label="Your topics" onReorder={setOrder}
        items={groups.map(g => ({ id: g.id, label: g.label, g }))}
        renderItem={({ g }) => (
          <section className="card topic-card" style={{ '--topic': colorFor(g, colors) }}>
            <strong><span className="topic-dot" aria-hidden="true" />{g.label}</strong>
            <div className="chips" role="group" aria-label={'Usual choice for ' + g.label}>
              {data.modes.map(m => (
                <button key={m.id} className={`chip ${settings[g.id].mode === m.id ? 'on' : ''}`}
                  aria-pressed={settings[g.id].mode === m.id} onClick={() => change(g.id, { mode: m.id })}>{m.short}</button>
              ))}
            </div>
            <details>
              <summary className="muted">More</summary>
              <div className="swatches" role="group" aria-label={'Color for ' + g.label}>
                {SWATCHES.map(c => (
                  <button key={c} className={'swatch ' + (colorFor(g, colors) === c ? 'on' : '')} style={{ background: c }}
                    aria-label={'Use this color'} aria-pressed={colorFor(g, colors) === c} onClick={() => setColor(g.id, c)} />
                ))}
              </div>
              <label className="toggle">
                <input type="checkbox" checked={settings[g.id].explain}
                  onChange={e => change(g.id, { explain: e.target.checked })} />
                Offer a plain-language example
              </label>
            </details>
          </section>
        )} />

      <details className="fold">
        <summary>Pages and appearance</summary>
      <h2>My pages</h2>
      <section className="card list">
        <p className="muted">Turn pages on or off, and put them in the order you like. The first one opens when you start the app.</p>
        {prefs.pages.map((p, i) => (
          <div key={p.id} className="page-row">
            <span className="page-name"><Icon name={PAGES[p.id].icon} size={20} />{PAGES[p.id].label}</span>
            <div className="page-ctrl">
              <button className="icon-btn" aria-label={'Move ' + PAGES[p.id].label + ' up'} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={18} /></button>
              <button className="icon-btn" aria-label={'Move ' + PAGES[p.id].label + ' down'} disabled={i === prefs.pages.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={18} /></button>
              {PAGES[p.id].locked
                ? <span className="icon-btn ghosted" title="Settings always stays on"><Icon name="lock" size={18} /></span>
                : <Switch label={PAGES[p.id].label} on={p.on} onChange={() => togglePage(p.id)} />}
            </div>
          </div>
        ))}
      </section>

      <h2>Look and feel</h2>
      <section className="card">
        <Picker label="Color" value={prefs.theme} onChange={v => setPref({ theme: v })}
          options={[['blue', 'Blue'], ['sage', 'Sage'], ['night', 'Night']]} />
        <Picker label="Text size" value={prefs.textSize} onChange={v => setPref({ textSize: v })}
          options={[['normal', 'Standard'], ['large', 'Larger']]} />
        <Picker label="Layout" value={prefs.density} onChange={v => setPref({ density: v })}
          options={[['cozy', 'Roomy'], ['compact', 'Compact']]} />
      </section>

      </details>

      <details className="fold">
        <summary>People, setup and data</summary>
      <h2>People</h2>
      {data.careManager.name && <section className="card">
        <p className="label">My first contact</p>
        <p>{[data.careManager.name, data.careManager.role].filter(Boolean).join(' · ')}</p>
      </section>}

      <section className="card">
        <strong>Epic results</strong>
        <p className="muted">Bring in your report list from Epic. Read-only.</p>
        <button className="ghost" onClick={onEpic}>Import from Epic</button>
      </section>

      <section className="card">
        <strong>Setup questions</strong>
        <p className="muted">Go through the first-day questions again. Your current choices are kept until you save.</p>
        <button className="ghost" onClick={onRedoSetup}>Redo setup</button>
      </section>

      <section className="card">
        <strong>Practice data on this device</strong>
        <p className="muted">Your practice choices, callbacks, plans and questions are saved in this browser.</p>
        {resetting ? <>
          <p>Clear these practice entries and restore the default pages and appearance?</p>
          <div className="actions">
            <button className="ghost" onClick={onReset}>Clear practice changes</button>
            <button className="link" onClick={() => setResetting(false)}>Cancel</button>
          </div>
        </> : <button className="link" onClick={() => setResetting(true)}>Reset demo</button>}
      </section>
      </details>

      <SpeakerDemo />
    </div>
  )
}

function Switch({ label, on, onChange }) {
  return (
    <button role="switch" aria-label={'Show ' + label} aria-checked={on} className={`switch ${on ? 'on' : ''}`} onClick={onChange}>
      <span />
    </button>
  )
}

function Picker({ label, value, onChange, options }) {
  return (
    <div className="picker">
      <span className="label">{label}</span>
      <div className="segmented" role="group" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} className={value === v ? 'on' : ''} aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  )
}
