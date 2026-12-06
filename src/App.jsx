import { useEffect, useRef, useState } from 'react'
import baseData from './data.json'
import ManualEntry from './components/ManualEntry.jsx'
import { clearProfile, epicProfile, readProfile, saveProfile, withProfile } from './profile.js'
import { clearImported } from './epic/EpicSandbox.jsx'
import Inbox from './components/Inbox.jsx'
import ItemDetail from './components/ItemDetail.jsx'
import CareTeam from './components/CareTeam.jsx'
import Settings from './components/Settings.jsx'
import Search from './search/Search.jsx'
import Calendar from './calendar/Calendar.jsx'
import Icon from './components/Icon.jsx'
import Onboarding from './components/Onboarding.jsx'
import Welcome from './components/Welcome.jsx'
import { resetTopicColors, resetTopicOrder } from './topicColors.js'
import EpicSandbox from './epic/EpicSandbox.jsx'
import { isEpicCallback } from './epic/sandbox.js'
import { DEMO_KEY, changeDemo, createDemoState, practiceItem, readDemo } from './demoState.js'
import './components/handoff.css'
import { PAGES, PREFS_KEY, preferences, readPreferences } from './preferences.js'

const data = baseData

function loadPrefs() {
  try { return readPreferences(window.localStorage) }
  catch { return preferences() }
}

function loadPractice(chart) {
  try {
    return { state: readDemo(chart, window.localStorage), warning: '' }
  } catch {
    return { state: createDemoState(chart), warning: 'Saved data could not be loaded.' }
  }
}

export default function App() {
  const [prefs, setPrefs] = useState(loadPrefs)
  const visible = prefs.pages.filter(page => page.on)
  const [tab, setTab] = useState(() => visible[0].id)
  const activeTab = visible.some(page => page.id === tab) ? tab : visible[0].id
  const [detail, setDetail] = useState(null)
  const [draft, setDraft] = useState(null)
  const [epicOpen, setEpicOpen] = useState(() => isEpicCallback(window.location.search))
  const [profile, setProfile] = useState(readProfile)
  const [manual, setManual] = useState(false)
  const view = withProfile(baseData, profile)
  const chart = useRef(view) // The sample chart, or only what the patient entered.
  chart.current = view
  // Whether the user started from the welcome screen (survives Epic's redirect in this tab)
  const [fromWelcome, setFromWelcome] = useState(() => {
    try { return window.sessionStorage.getItem('waypoint-epic-from') === 'welcome' } catch { return false }
  })
  const [welcomed, setWelcomed] = useState(() => {
    try { return window.sessionStorage.getItem('waypoint-welcomed') === 'yes' } catch { return false }
  })
  function markWelcomed() {
    try { window.sessionStorage.setItem('waypoint-welcomed', 'yes') } catch { /* this tab only */ }
    setWelcomed(true)
  }
  function connectFromWelcome() {
    try { window.sessionStorage.setItem('waypoint-epic-from', 'welcome') } catch { /* ignore */ }
    markWelcomed()
    setFromWelcome(true)
    setEpicOpen(true)
  }
  function saveManual(p) {
    // Start from an empty chart so nothing from the sample remains.
    const fresh = createDemoState(withProfile(baseData, p))
    try { window.localStorage.removeItem(DEMO_KEY) } catch { /* ignore */ }
    current.current = fresh
    setPractice({ state: fresh, warning: '' })
    saveProfile(p); setProfile(p); setManual(false); markWelcomed()
  }
  function epicConnected() {
    if (!profile || profile.source !== 'manual') { const p = epicProfile(baseData); saveProfile(p); setProfile(p) }
  }
  function backToLogin() {
    try { window.sessionStorage.removeItem('waypoint-welcomed'); window.sessionStorage.removeItem('waypoint-epic-from') } catch { /* ignore */ }
    setEpicOpen(false); setFromWelcome(false); setWelcomed(false)
  }
  function leaveEpic() {
    setEpicOpen(false)
    if (fromWelcome) {
      try { window.sessionStorage.removeItem('waypoint-epic-from') } catch { /* ignore */ }
      setFromWelcome(false)
    } else navigate('settings')
  }
  const [practice, setPractice] = useState(() => loadPractice(chart.current))
  const current = useRef(practice.state)
  const { state, warning } = practice
  const screen = useRef(null)
  const [onboarded, setOnboarded] = useState(() => {
    try { return window.localStorage.getItem('waypoint-onboarded') === 'yes' } catch { return false }
  })

  const [redoing, setRedoing] = useState(false)

  function finishOnboarding(choices) {
    setRedoing(false)
    for (const group of Object.keys(choices)) {
      if (choices[group].mode !== state.settings[group]?.mode) {
        update({ type: 'group-choice', group, patch: { mode: choices[group].mode } })
      }
    }
    try { window.localStorage.setItem('waypoint-onboarded', 'yes') } catch { /* stays for this tab */ }
    setOnboarded(true)
  }

  useEffect(() => {
    try { window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)) } catch { /* Use the in-memory choices. */ }
  }, [prefs])

  useEffect(() => {
    function sync(event) {
      if (event.key === PREFS_KEY || event.key === null) setPrefs(loadPrefs())
      if (event.key !== DEMO_KEY && event.key !== null) return
      const next = loadPractice(chart.current)
      current.current = next.state
      setPractice(next)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    if (screen.current) screen.current.scrollTop = 0
  }, [activeTab, detail, epicOpen, draft?.id])

  function update(action) {
    let base = current.current
    // Read the latest successful save before applying an edit from this tab.
    if (!warning) {
      try { base = readDemo(chart.current, window.localStorage) } catch { /* Keep the in-memory copy. */ }
    }
    const next = changeDemo(base, action, chart.current)
    let saveWarning = ''
    try {
      if (action.type === 'reset') window.localStorage.removeItem(DEMO_KEY)
      else window.localStorage.setItem(DEMO_KEY, JSON.stringify(next))
    } catch {
      saveWarning = 'Browser storage is unavailable. Changes last only in this tab.'
    }
    current.current = next
    setPractice({ state: next, warning: saveWarning })
  }

  function openItem(id) {
    update({ type: 'open', id })
    setDetail(id)
  }

  function preparePlan(item, who, why) {
    const id = item ? item.id + '-' + who : 'coordinator'
    setDraft(state.plans.find(p => p.id === id) || { id, who, why, when: '', done: false })
    if (visible.some(page => page.id === 'team')) setTab('team')
  }

  function navigate(nextTab) {
    setDraft(null)
    setDetail(null)
    setTab(nextTab)
  }

  function resetDemo() {
    update({ type: 'reset', fresh: createDemoState(baseData) })
    setPrefs(preferences())
    try { window.localStorage.removeItem('waypoint-onboarded') } catch { /* ignore */ }
    setOnboarded(false)
    try { window.sessionStorage.removeItem('waypoint-welcomed') } catch { /* ignore */ }
    setWelcomed(false)
    resetTopicColors()
    resetTopicOrder()
    clearProfile(); setProfile(null); clearImported(); setManual(false); setRedoing(false)
    try { window.sessionStorage.removeItem('waypoint-epic-from') } catch { /* ignore */ }
    setFromWelcome(false); setEpicOpen(false)
    navigate('inbox')
  }

  const selected = view.inbox.find(item => item.id === detail)
  return (
    <div className="stage">
      <div className={'phone theme-' + prefs.theme + ' text-' + prefs.textSize + ' density-' + prefs.density}>
        <header className="appbar">
          <span className="logo">Waypoin<span className="t">+</span></span>
          <span className="date">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
        </header>
        <main ref={screen} className="screen">
          {manual ? <ManualEntry data={view} onSave={saveManual} onBack={() => setManual(false)} /> : !welcomed && !epicOpen ? <Welcome epicAvailable={Boolean(import.meta.env.VITE_EPIC_CLIENT_ID)} onConnect={connectFromWelcome} onManual={() => setManual(true)} /> : (!onboarded || redoing) && !epicOpen ? <Onboarding data={view} settings={state.settings} onFinish={finishOnboarding} onCancel={redoing ? () => setRedoing(false) : null} onReset={resetDemo} /> : epicOpen ? <EpicSandbox autoStart={fromWelcome && !isEpicCallback(window.location.search)} onConnected={epicConnected} onDisconnect={backToLogin} closeLabel={fromWelcome ? (onboarded ? 'Continue' : 'Continue to setup') : 'Back to Settings'} onClose={leaveEpic} /> : (
            <>
              {warning && <p role="status" className="muted">{warning}</p>}
              {selected ? (
                <ItemDetail item={practiceItem(state, selected)} explain={state.settings[selected.group].explain}
                  questions={state.questions} update={update} onBack={() => setDetail(null)} />
              ) : (
                <>
                  {activeTab === 'inbox' && !draft && <Inbox data={view} state={state} update={update} onOpen={openItem} onPlan={preparePlan} />}
                  {(activeTab === 'team' || draft) && <CareTeam data={view} state={state} draft={draft} setDraft={setDraft}
                    update={update} onPlan={preparePlan} onOpen={openItem} />}
                  {activeTab === 'calendar' && !draft && <Calendar data={view} state={state} />}
                  {activeTab === 'search' && !draft && <Search data={view} settings={state.settings} opened={state.opened} />}
                  {activeTab === 'settings' && !draft && <Settings data={view} settings={state.settings} update={update}
                    prefs={prefs} setPrefs={setPrefs} onReset={resetDemo} onRedoSetup={() => setRedoing(true)} onEpic={() => setEpicOpen(true)} />}
                </>
              )}
            </>
          )}
        </main>
        {welcomed && onboarded && !redoing && !detail && !epicOpen && (
          <nav className="tabbar" aria-label="Main">
            {visible.map(({id}) => (
              <button key={id} className={activeTab === id ? 'on' : ''} aria-current={activeTab === id ? 'page' : undefined}
                onClick={() => navigate(id)}><Icon name={PAGES[id].icon} /><span>{PAGES[id].label}</span></button>
            ))}
          </nav>
        )}
      </div>
      <p className="disclaimer">DEMO</p>
    </div>
  )
}
