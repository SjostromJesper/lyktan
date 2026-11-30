// Avsluta konto = anonymisera. Personuppgifter och XP-historik raderas; själva raden (och
// medlemskapets förnyelsehistorik) behålls anonymt för bokföringen.
export default defineEventHandler(async (event) => {
  noStore(event)

  const member = await requireAccount(event)
  const body = await readBody<{ confirm?: string }>(event)

  if (String(body?.confirm ?? '').trim().toUpperCase() !== 'RADERA') {
    throw createError({ statusCode: 400, statusMessage: 'Skriv RADERA för att bekräfta.' })
  }

  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date())

  // Ett betalt medlemskap hänger på kontaktuppgifterna. Det avslutas av personalen, inte härifrån.
  if (member.expiry_date && member.expiry_date >= today) {
    throw createError({ statusCode: 409, statusMessage: 'Du har ett aktivt medlemskap. Kontakta butiken så avslutar vi det tillsammans med kontot.' })
  }

  const supabase = useSupabaseAdmin()
  const email = member.email

  // 1) Bokningar som hör till kontot: ta bort namn och kontaktuppgifter men behåll själva bokningen.
  const anonymousBooking = { customer_name: 'Raderat konto', customer_email: null, customer_phone: null }
  await supabase.from('bookings').update(anonymousBooking).eq('member_id', member.id)
  if (email) await supabase.from('bookings').update(anonymousBooking).eq('customer_email', email)

  // 2) XP-historiken hör till personen och raderas.
  const { error: xpError } = await supabase.from('xp_events').delete().eq('member_id', member.id)
  if (xpError) throw createError({ statusCode: 500, statusMessage: 'Kunde inte avsluta kontot.' })

  // 3) Raden anonymiseras. Ny QR-token så att gamla kort inte längre går att visa.
  const { error } = await supabase.from('members').update({
    first_name: 'Raderat', last_name: 'konto', email: null, phone: null, birth_year: null, age: null,
    marketing_opt_in: false, consent_at: null, terms_version: null, status: 'active', auth_user_id: null,
    qr_token: crypto.randomUUID()
  }).eq('id', member.id)
  if (error) throw createError({ statusCode: 500, statusMessage: 'Kunde inte avsluta kontot.' })

  // 4) Inloggningen i Supabase tas bort, men aldrig om samma e-post är personal (då är det även deras adminlogin).
  if (email && member.auth_user_id) {
    const { data: staff } = await supabase.from('staff').select('id').eq('email', email).limit(1)
    if (!staff?.length) await supabase.auth.admin.deleteUser(member.auth_user_id).catch(() => {})
  }

  const session = await accountSession(event)
  await session.clear()

  return { ok: true }
})
