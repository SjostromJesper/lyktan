// QR-koder för XP: personalen skapar dem i Portal 2.0 inför ett event (migration 0061). Koden gäller till
// expires_at (väljs när den skapas) och en gång per konto. Tar klienten som argument så att koden kan provas utanför Nuxt.
import type { SupabaseClient } from '@supabase/supabase-js'

export type XpCodeResult =
  | { status: 'awarded' | 'already', title: string, xp: number, skillId: string }
  | { status: 'closed' | 'unknown' }

export const claimXpCode = async (supabase: SupabaseClient, memberId: string, rawCode: string, now = new Date()): Promise<XpCodeResult> => {
  const code = String(rawCode ?? '').trim()
  if (!/^[A-Za-z0-9]{12,32}$/.test(code)) return { status: 'unknown' }

  const { data, error } = await supabase.from('xp_codes').select('id, title, skill_id, xp, active, expires_at').eq('code', code).maybeSingle()
  if (error) throw new Error(`xp code lookup failed: ${error.message}`)
  if (!data) return { status: 'unknown' }

  const c = data as any
  const result = { title: c.title as string, xp: Number(c.xp), skillId: c.skill_id as string }
  const eventRef = `qr:${c.id}`

  // Har kontot redan hämtat den är det inget fel, även om koden har gått ut sedan dess.
  const { data: mine, error: mineError } = await supabase.from('xp_events').select('id').eq('member_id', memberId).eq('source', 'event').eq('event_ref', eventRef).maybeSingle()
  if (mineError) throw new Error(`xp code lookup failed: ${mineError.message}`)
  if (mine) return { status: 'already', ...result }

  if (!c.active || now.getTime() >= new Date(c.expires_at).getTime()) return { status: 'closed' }

  // Det unika indexet xp_events_event_ref_key gör att samma konto aldrig får koden två gånger,
  // inte heller med två samtidiga skanningar.
  const { error: insertError } = await supabase.from('xp_events').insert({
    member_id: memberId, skill_id: c.skill_id, source: 'event', xp: c.xp, event_ref: eventRef, note: c.title, created_by: 'qr'
  })
  if (insertError) {
    if ((insertError as any).code === '23505') return { status: 'already', ...result }
    throw new Error(`xp code claim failed: ${insertError.message}`)
  }

  return { status: 'awarded', ...result }
}
