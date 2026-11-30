// Mina uppgifter + samtycke. E-posten är inloggningen och ändras inte här.
export default defineEventHandler(async (event) => {
  noStore(event)

  const member = await requireAccount(event)
  const body = await readBody<Record<string, unknown>>(event)
  const update: Record<string, unknown> = {}

  if ('firstName' in body || 'lastName' in body || 'phone' in body || 'birthYear' in body) {
    const p = parseProfile({
      firstName: body.firstName ?? member.first_name,
      lastName: body.lastName ?? member.last_name,
      phone: body.phone ?? member.phone,
      birthYear: body.birthYear ?? member.birth_year
    })
    await assertPhoneFree(useSupabaseAdmin(), p.phone, member.id)
    Object.assign(update, { first_name: p.firstName, last_name: p.lastName, phone: p.phone, birth_year: p.birthYear })
  }

  if ('marketingOptIn' in body) update.marketing_opt_in = body.marketingOptIn === true

  if (!Object.keys(update).length) throw createError({ statusCode: 400, statusMessage: 'Inget att ändra.' })

  const { error } = await useSupabaseAdmin().from('members').update(update).eq('id', member.id).eq('auth_user_id', member.auth_user_id)
  if (error) throw createError({ statusCode: 500, statusMessage: 'Kunde inte spara ändringarna.' })

  return { ok: true }
})
