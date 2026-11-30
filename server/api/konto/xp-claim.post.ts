import { claimXpCode } from '../../utils/xpCodes'

// Kunden hämtar XP med en QR-kod från ett event (sidan /xp/<kod>).
export default defineEventHandler(async (event) => {
  noStore(event)

  const member = await requireAccount(event)
  if (needsProfile(member)) throw createError({ statusCode: 403, statusMessage: 'Fyll i dina uppgifter på kontot först' })

  const body = await readBody<{ code?: string }>(event)
  const supabase = useSupabaseAdmin()

  let result
  try {
    result = await claimXpCode(supabase, member.id, String(body?.code ?? ''))
  } catch (err) {
    console.error('[konto] xp claim failed', (err as Error).message)
    throw createError({ statusCode: 500, statusMessage: 'Kunde inte hämta XP just nu. Försök igen.' })
  }

  if (result.status === 'unknown' || result.status === 'closed') return { status: result.status }

  const { data: skill } = await supabase.from('skills').select('name').eq('id', result.skillId).maybeSingle()

  return { status: result.status, title: result.title, xp: result.xp, skillName: ((skill as any)?.name ?? result.skillId) as string }
})
