import { NextRequest, NextResponse } from 'next/server'
import { getServerClient } from '@/lib/supabase'
import { isAdmin } from '@/lib/auth'
import { generateJoinCode } from '@/lib/utils'

export async function GET() {
  const db = getServerClient()
  const { data, error } = await db.from('events').select('*').order('date', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// Zet alle actieve events uit, op `exceptId` na. Geeft een foutmelding terug, of null.
async function deactivateOthers(db: ReturnType<typeof getServerClient>, exceptId?: string): Promise<string | null> {
  let query = db.from('events').update({ is_active: false }).eq('is_active', true)
  if (exceptId) query = query.neq('id', exceptId)
  const { error } = await query
  return error ? `Andere events uitzetten mislukt: ${error.message}` : null
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 })

  const body = await req.json()
  const db = getServerClient()

  if (body.is_active) {
    const offError = await deactivateOthers(db)
    if (offError) return NextResponse.json({ error: offError }, { status: 500 })
  }

  const event_code = generateJoinCode()
  const { data, error } = await db
    .from('events')
    .insert({ ...body, event_code })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// PATCH — event activeren of deactiveren. Er is maximaal één actief event.
export async function PATCH(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 })

  const { id, is_active } = await req.json()
  if (typeof id !== 'string' || typeof is_active !== 'boolean') {
    return NextResponse.json({ error: 'Missende velden' }, { status: 400 })
  }
  const db = getServerClient()

  // Eerst controleren of het event bestaat, zodat een fout id niet alles uitzet.
  const { data: target, error: findError } = await db.from('events').select('id').eq('id', id).maybeSingle()
  if (findError) return NextResponse.json({ error: findError.message }, { status: 500 })
  if (!target) return NextResponse.json({ error: 'Event niet gevonden' }, { status: 404 })

  if (is_active) {
    const offError = await deactivateOthers(db, id)
    if (offError) return NextResponse.json({ error: offError }, { status: 500 })
  }

  const { data, error } = await db.from('events').update({ is_active }).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
