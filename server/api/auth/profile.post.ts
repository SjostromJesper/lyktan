// Steget "Lite om dig": namn, mobil, födelseår och samtycke. Aktiverar kontot.
export default defineEventHandler(async (event) => {
  noStore(event)

  const member = await requireAccount(event)
  const body = await readBody<{ firstName?: string, lastName?: string, phone?: string, birthYear?: number | string, consent?: boolean, marketingOptIn?: boolean }>(event)

  const { firstName, lastName, phone, birthYear } = parseProfile(body)

  if (body?.consent !== true && !member.consent_at) {
    throw createError({ statusCode: 400, statusMessage: 'Du behöver godkänna villkoren för att skapa kontot.' })
  }

  const supabase = useSupabaseAdmin()
  await assertPhoneFree(supabase, phone, member.id)

  const { error } = await supabase
    .from('members')
    .update({
      first_name: firstName,
      last_name: lastName,
      phone,
      birth_year: birthYear,
      marketing_opt_in: body?.marketingOptIn === true,
      status: 'active',
      consent_at: member.consent_at ?? new Date().toISOString(),
      terms_version: member.consent_at ? undefined : XP_CONFIG.termsVersion
    })
    .eq('id', member.id)
    .eq('auth_user_id', member.auth_user_id)

  if (error) throw createError({ statusCode: 500, statusMessage: 'Kunde inte spara uppgifterna.' })

  return await accountSummary(await requireAccount(event))
})
