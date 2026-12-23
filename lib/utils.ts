// Generate a 6-char alphanumeric code
export function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

// time = tijd is de score · reps = aantal invullen · done = gedaan (foto telt, tijd is informatief)
export type ScoreType = 'time' | 'reps' | 'done'

// Format score for display
export function formatScore(score: { minutes?: number | null; seconds?: number | null; reps?: number | null }, scoreType: ScoreType): string {
  const time = `${score.minutes ?? 0}:${String(score.seconds ?? 0).padStart(2, '0')}`
  if (scoreType === 'time') return time
  if (scoreType === 'done') {
    // Zonder druk op start is er geen tijd opgeslagen.
    return score.minutes == null && score.seconds == null ? 'Gedaan' : `Gedaan · ${time}`
  }
  return `${score.reps ?? 0} reps`
}

// App URL for event QR code
export function getEventUrl(eventCode: string): string {
  const base = process.env.NEXT_PUBLIC_APP_URL || 'https://bodyrock-event-app.vercel.app'
  return `${base}/event/${eventCode}`
}

// Roteer challenge volgorde op basis van start_challenge_number
// bv. 10 challenges, start = 3 -> [3,4,5,6,7,8,9,10,1,2]
export function getRotatedOrder<T extends { number: number }>(challenges: T[], startNumber: number): T[] {
  const sorted = [...challenges].sort((a, b) => a.number - b.number)
  const startIdx = sorted.findIndex(c => c.number === startNumber)
  if (startIdx === -1) return sorted
  return [...sorted.slice(startIdx), ...sorted.slice(0, startIdx)]
}

// Format seconden naar mm:ss voor live timer
export function formatTimer(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

// UUID in de browser. crypto.randomUUID ontbreekt op iPhones van vóór iOS 15.4.
export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
