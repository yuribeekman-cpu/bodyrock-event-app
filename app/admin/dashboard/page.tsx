'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import QRCode from 'react-qr-code'
import { getEventUrl } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { CHALLENGE_SETS, ChallengeSet, ChallengeSetKey } from '@/lib/challengeSets'
import Logo from '@/components/Logo'

type Event = { id: string; name: string; edition: string; date: string; is_active: boolean; event_code: string }
type Team = { id: string; name: string; join_code: string; captain_name: string; scores?: any[] }
type Challenge = { id: string; number: number; title: string; score_type: string }

export default function AdminDashboard() {
  const router = useRouter()
  const [events, setEvents] = useState<Event[]>([])
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [teams, setTeams] = useState<Team[]>([])
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [tab, setTab] = useState<'events' | 'qr' | 'teams' | 'scores'>('events')
  const [loading, setLoading] = useState(false)
  const [showNewForm, setShowNewForm] = useState(false)
  const [newEvent, setNewEvent] = useState({ name: 'Body Rock Familie Fun', edition: 'Zomer 2026', date: '', location: 'De Balijhoeve, Zoetermeer' })
  // Bewust geen voorkeuze: de trainer moet zelf een set kiezen.
  const [newSet, setNewSet] = useState<ChallengeSetKey | ''>('')
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const appUrl = typeof window !== 'undefined' ? window.location.origin : ''

  useEffect(() => { loadEvents() }, [])

  async function loadEvents() {
    const res = await fetch('/api/admin/events')
    if (res.status === 401) { router.push('/admin'); return }
    const data = await res.json()
    setEvents(data)
    const active = data.find((e: Event) => e.is_active)
    if (active && !selectedEvent) {
      selectEvent(active, data)
    }
  }

  async function selectEvent(event: Event, allEvents?: Event[]) {
    setSelectedEvent(event)
    setTab('qr')
    const res = await fetch(`/api/teams?event_id=${event.id}`)
    setTeams(await res.json())
    const { data } = await supabase.from('challenges').select('*').eq('event_id', event.id).order('number')
    setChallenges(data || [])
  }

  async function toggleActive(event: Event) {
    setTogglingId(event.id)
    try {
      const res = await fetch('/api/admin/events', {
        method: 'PATCH',
        body: JSON.stringify({ id: event.id, is_active: !event.is_active }),
        headers: { 'Content-Type': 'application/json' },
      })
      if (res.status === 401) { router.push('/admin'); return }
      const updated = await res.json().catch(() => null)
      if (!res.ok || !updated?.id) {
        throw new Error(updated?.error || `Wijzigen mislukt (HTTP ${res.status}).`)
      }
      applyEvent(updated)
    } catch (err) {
      alert(`⚠️ ${(err as Error).message}`)
      loadEvents()
    } finally {
      setTogglingId(null)
    }
  }

  // Er is maximaal één actief event: is dit event actief, dan staan alle andere uit.
  function applyEvent(updated: Event) {
    const sync = (e: Event) =>
      e.id === updated.id ? updated : updated.is_active ? { ...e, is_active: false } : e
    setEvents(prev => prev.map(sync))
    setSelectedEvent(prev => prev && sync(prev))
  }

  async function createEvent() {
    if (!newSet) return
    const set: ChallengeSet = CHALLENGE_SETS[newSet]
    const expectedSteps = set.steps?.items.length ?? 0
    setLoading(true)
    try {
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        body: JSON.stringify({ ...newEvent, is_active: set.startActive }),
        headers: { 'Content-Type': 'application/json' },
      })
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(`Event aanmaken mislukt: ${body?.error || `HTTP ${res.status}`}`)
      }
      const event = await res.json()

      // Challenges wegschrijven — fout niet opslikken maar opgooien.
      const { data: insertedChallenges, error: chErr } = await supabase
        .from('challenges')
        .insert(set.challenges.map((c, i) => ({ ...c, event_id: event.id, sort_order: i })))
        .select()
      if (chErr) throw new Error(`Challenges toevoegen mislukt: ${chErr.message}`)

      if (set.steps) {
        const { challengeNumber, items } = set.steps
        const parent = insertedChallenges?.find((c: any) => c.number === challengeNumber)
        if (!parent) throw new Error(`Challenge ${challengeNumber} ontbreekt na het toevoegen.`)
        const { error: stepErr } = await supabase.from('challenge_steps')
          .insert(items.map(s => ({ ...s, challenge_id: parent.id })))
        if (stepErr) throw new Error(`Sub-opdrachten toevoegen mislukt: ${stepErr.message}`)
      }

      // Verifieer uit de DB (niet uit de array in het geheugen): tel terug wat er echt staat.
      const { count: chCount, error: cntErr } = await supabase
        .from('challenges').select('id', { count: 'exact', head: true }).eq('event_id', event.id)
      if (cntErr) throw new Error(`Verificatie van challenges mislukt: ${cntErr.message}`)
      const { count: stepCount } = await supabase
        .from('challenge_steps').select('id, challenges!inner(event_id)', { count: 'exact', head: true })
        .eq('challenges.event_id', event.id)

      if (chCount !== set.challenges.length || stepCount !== expectedSteps) {
        // Beter geen event dan een leeg event: zet 'm meteen inactief.
        await supabase.from('events').update({ is_active: false }).eq('id', event.id)
        throw new Error(
          `Verificatie faalde: ${chCount} challenges + ${stepCount} sub-opdrachten in de DB, ` +
          `verwacht ${set.challenges.length} + ${expectedSteps}. Het event is op INACTIEF gezet — niet gebruiken. ` +
          `Probeer opnieuw of check de database.`
        )
      }

      // Alles klopt — nu pas de UI-state bijwerken.
      setEvents(prev => [event, ...prev])
      applyEvent(event)
      setSelectedEvent(event)
      setChallenges(insertedChallenges || [])
      setTeams([])
      setShowNewForm(false)
      setNewSet('')
      setTab('qr')
    } catch (err) {
      // Blokkerende foutmelding — geen stille fout.
      alert(`⚠️ ${(err as Error).message}`)
      loadEvents()
    } finally {
      setLoading(false)
    }
  }

  const eventQrUrl = selectedEvent ? getEventUrl(selectedEvent.event_code) : ''
  const tabLabels = { events: '📅 Events', qr: '📱 QR-code', teams: '👥 Teams', scores: '🏆 Scores' }

  return (
    <main className="min-h-screen p-4 pb-24">
      <div className="flex items-center justify-between mb-6 mt-2">
        <Logo />
        {selectedEvent && (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full text-white" style={{background: selectedEvent.is_active ? 'var(--br-red)' : 'rgba(0,0,0,0.3)'}}>
            {selectedEvent.edition}
          </span>
        )}
      </div>

      <h1 className="text-xl font-bold mb-4">Admin 💪🏼</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {(['events', 'qr', 'teams', 'scores'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors"
            style={tab === t ? { background: 'var(--br-red)', color: 'white' } : { background: 'rgba(0,0,0,0.07)', color: 'var(--br-muted)' }}>
            {tabLabels[t]}
          </button>
        ))}
      </div>

      {/* Events tab — overzicht van alle events */}
      {tab === 'events' && (
        <div className="flex flex-col gap-4">
          {events.map(event => (
            <div key={event.id} className="card" style={selectedEvent?.id === event.id ? { borderLeft: '3px solid var(--br-red)' } : {}}>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-bold">{event.name}</div>
                  <div className="text-sm" style={{color: 'var(--br-muted)'}}>{event.edition} · {event.date}</div>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${event.is_active ? 'bg-green-500' : 'bg-gray-300'}`} />
                  <span className="text-xs" style={{color: 'var(--br-muted)'}}>{event.is_active ? 'actief' : 'inactief'}</span>
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <button onClick={() => selectEvent(event)} className="btn-primary text-sm py-1.5 px-3">
                  Beheren →
                </button>
                <button onClick={() => toggleActive(event)} disabled={togglingId !== null} className="btn-secondary text-sm py-1.5 px-3">
                  {event.is_active ? 'Deactiveren' : 'Activeren'}
                </button>
              </div>
            </div>
          ))}

          {/* Nieuw event aanmaken */}
          {!showNewForm ? (
            <button onClick={() => setShowNewForm(true)} className="btn-secondary text-sm py-3">
              + Nieuw event aanmaken
            </button>
          ) : (
            <div className="card">
              <h2 className="font-semibold mb-4">Nieuw event</h2>
              <div className="flex flex-col gap-3">
                <input className="input" placeholder="Event naam" value={newEvent.name} onChange={e => setNewEvent(p => ({ ...p, name: e.target.value }))} />
                <input className="input" placeholder="Editie (bijv. Zomer 2026 — Groep B)" value={newEvent.edition} onChange={e => setNewEvent(p => ({ ...p, edition: e.target.value }))} />
                <input className="input" type="date" value={newEvent.date} onChange={e => setNewEvent(p => ({ ...p, date: e.target.value }))} />
                <input className="input" placeholder="Locatie" value={newEvent.location} onChange={e => setNewEvent(p => ({ ...p, location: e.target.value }))} />
                <select className="input" aria-label="Challenge-set" value={newSet} onChange={e => setNewSet(e.target.value as ChallengeSetKey | '')} required>
                  <option value="" disabled>Kies een set…</option>
                  {Object.entries(CHALLENGE_SETS).map(([key, set]) => (
                    <option key={key} value={key}>{set.label}</option>
                  ))}
                </select>
                {newSet && !CHALLENGE_SETS[newSet].startActive && (
                  <p className="text-xs" style={{color: 'var(--br-muted)'}}>Dit event start inactief. Zet het aan met de knop &quot;Activeren&quot;.</p>
                )}
                <div className="flex gap-2">
                  <button className="btn-primary flex-1" onClick={createEvent} disabled={loading || !newEvent.date || !newSet}>
                    {loading ? 'Aanmaken...' : 'Aanmaken'}
                  </button>
                  <button className="btn-secondary px-4" onClick={() => setShowNewForm(false)}>Annuleer</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* QR tab */}
      {tab === 'qr' && (
        <div className="flex flex-col gap-4">
          {!selectedEvent ? (
            <div className="card text-center py-10" style={{color: 'var(--br-muted)'}}>Selecteer eerst een event</div>
          ) : (
            <>
              <div className="card flex flex-col items-center gap-4 py-8">
                <div className="text-center mb-2">
                  <div className="font-bold text-lg">{selectedEvent.name}</div>
                  <div className="text-sm" style={{color: 'var(--br-muted)'}}>{selectedEvent.edition}</div>
                  {!selectedEvent.is_active && (
                    <div className="text-xs mt-1 px-2 py-0.5 rounded-full inline-block" style={{background: 'rgba(0,0,0,0.08)', color: 'var(--br-muted)'}}>inactief</div>
                  )}
                </div>
                <div className="bg-white p-4 rounded-2xl border" style={{borderColor: 'rgba(0,0,0,0.1)'}}>
                  <QRCode value={eventQrUrl} size={200} />
                </div>
                <div className="font-mono font-bold text-2xl tracking-widest" style={{color: 'var(--br-red)'}}>{selectedEvent.event_code}</div>
                <div className="rounded-xl px-4 py-2 w-full text-center" style={{background: 'rgba(0,0,0,0.04)'}}>
                  <span className="text-xs break-all" style={{color: 'var(--br-muted)'}}>{eventQrUrl}</span>
                </div>
              </div>
              <div className="card">
                <div className="text-sm mb-1" style={{color: 'var(--br-muted)'}}>Aangemelde teams</div>
                <div className="text-3xl font-bold" style={{color: 'var(--br-red)'}}>{teams.length}</div>
                <button onClick={() => selectedEvent && selectEvent(selectedEvent)} className="text-xs mt-2 hover:underline" style={{color: 'var(--br-muted)'}}>Vernieuwen ↻</button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Teams tab */}
      {tab === 'teams' && (
        <div className="flex flex-col gap-3">
          {teams.length === 0 ? (
            <div className="card text-center py-10" style={{color: 'var(--br-muted)'}}>Nog geen teams aangemeld.</div>
          ) : (
            teams.map(team => (
              <div key={team.id} className="card flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{team.name}</div>
                  <div className="text-sm" style={{color: 'var(--br-muted)'}}>Captain: {team.captain_name || '—'}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold" style={{color: 'var(--br-red)'}}>{team.scores?.filter((s: any) => s.photo_url).length || 0}</div>
                  <div className="text-xs" style={{color: 'var(--br-muted)'}}>challenges</div>
                </div>
              </div>
            ))
          )}
          {teams.length > 0 && (
            <button onClick={() => selectedEvent && selectEvent(selectedEvent)} className="btn-secondary text-sm">Vernieuwen ↻</button>
          )}
        </div>
      )}

      {/* Scores tab */}
      {tab === 'scores' && (
        <div className="flex flex-col gap-3">
          <p className="text-sm mb-1" style={{color: 'var(--br-muted)'}}>Scores per team — controleer of het realistisch is.</p>
          {[...teams].sort((a, b) => (b.scores?.filter((s: any) => s.photo_url).length || 0) - (a.scores?.filter((s: any) => s.photo_url).length || 0)).map(team => (
            <div key={team.id} className="card">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold">{team.name}</span>
                <span className="font-bold text-sm" style={{color: 'var(--br-red)'}}>{team.scores?.filter((s: any) => s.photo_url).length || 0}/{challenges.length}</span>
              </div>
              {(team.scores || []).filter((s: any) => s.photo_url).map((s: any) => (
                <div key={s.id} className="flex items-center gap-3 py-1.5 text-sm" style={{borderTop: '1px solid rgba(0,0,0,0.06)'}}>
                  <span className="w-4 shrink-0" style={{color: 'var(--br-muted)'}}>{s.challenges?.number}</span>
                  <span className="flex-1 truncate">{s.challenges?.title}</span>
                  <span>📷</span>
                </div>
              ))}
            </div>
          ))}
          {teams.length === 0 && <div className="card text-center py-10" style={{color: 'var(--br-muted)'}}>Nog geen scores</div>}
        </div>
      )}
    </main>
  )
}
