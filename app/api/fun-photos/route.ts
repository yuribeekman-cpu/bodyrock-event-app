import { NextRequest, NextResponse } from 'next/server'
import { getServerClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const db = getServerClient()

  const { data, error } = await db
    .from('fun_photos')
    .insert({
      // De client mag zelf een id meegeven: opnieuw versturen geeft dan geen dubbele foto.
      ...(body.id ? { id: body.id } : {}),
      team_id: body.team_id,
      photo_url: body.photo_url,
      // Alleen meesturen als het een extra foto bij een challenge is.
      ...(body.challenge_id ? { challenge_id: body.challenge_id } : {}),
    })
    .select()
    .single()

  // 23505 = deze foto stond er al (vorige poging kwam aan, het antwoord niet).
  if (error?.code === '23505' && body.id) {
    const { data: existing } = await db
      .from('fun_photos').select('*').eq('id', body.id).eq('team_id', body.team_id).single()
    if (existing) return NextResponse.json(existing)
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function GET(req: NextRequest) {
  const eventId = req.nextUrl.searchParams.get('event_id')
  const db = getServerClient()

  if (eventId) {
    const { data, error } = await db
      .from('fun_photos')
      .select('*, teams!inner(event_id, name)')
      .eq('teams.event_id', eventId)
      .order('submitted_at', { ascending: false })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data)
  }

  return NextResponse.json([])
}
