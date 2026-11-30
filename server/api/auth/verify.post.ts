// Steg 2: kontrollerar koden, kopplar användaren till en medlemsrad och startar sessionen.
export default defineEventHandler(async (event) => {
  noStore(event)

  const body = await readBody<{ email?: string, code?: string }>(event)
  const email = normalizeEmail(body?.email)
  const code = String(body?.code ?? '').replace(/\D/g, '')

  if (!email || code.length !== 6) {
    throw createError({ statusCode: 400, statusMessage: 'Skriv koden med 6 siffror.' })
  }

  // OBS: efter verifyOtp agerar just den klienten som den inloggade kunden (RLS gäller), inte som
  // servern. Datan läses och skrivs därför med en egen, ny service-role-klient.
  const authClient = useSupabaseAdmin()
  const { data, error } = await authClient.auth.verifyOtp({ email, token: code, type: 'email' })

  if (error || !data.user || String(data.user.email ?? '').toLowerCase() !== email) {
    throw createError({ statusCode: 401, statusMessage: 'Koden stämmer inte eller har gått ut. Be om en ny kod.' })
  }

  const member = await findOrLinkMember(useSupabaseAdmin(), data.user)

  const session = await accountSession(event)
  await session.update({ userId: data.user.id, memberId: member.id })

  // Vi använder inte Supabase-sessionen; stäng den så att inga öppna sessioner samlas hos dem.
  if (data.session?.access_token) {
    await authClient.auth.admin.signOut(data.session.access_token).catch(() => {})
  }

  return { ok: true, needsProfile: needsProfile(member) }
})
